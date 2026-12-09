import {
  ProjectileMotionScenario,
  PROJECTILE_OBJECT_ID,
} from "../../physics";
import type { ExperimentScenario } from "../../physics/scenarios/ExperimentScenario";
import { PRIMARY_OBJECT_ID } from "../../physics/scenarios/genericPhysicsScenario";
import { createExperimentScenario } from "../../physics/scenarios/scenarioRegistry";
import { INCLINE_BLOCK_ID } from "../../physics/scenarios/forceAndInclineScenarios";
import type { PhysicsObjectState, Vector3 } from "../../physics/types";
import type { ProjectileMotionConfig } from "../../modules/physics/types/experiment";
import {
  convertPhysicsStateToSnapshot,
  createTimeSeriesFromPhysicsStates,
} from "../../modules/physics/calculations/physicsAdapter";
import {
  extractMeasurementsFromSimulation,
  extractGenericMeasurementsFromSimulation,
} from "../../modules/physics/calculations/simulationAnalysis";
import type { SimulationMeasurement } from "../../modules/physics/types/timeSeries";
import { useUIStore } from "../../stores/uiStore";

const MAX_ADVANCE_CHUNK_SECONDS = 0.1;
const MAX_FALLBACK_STEPS_PER_FRAME = 10_000;
const UI_SNAPSHOT_INTERVAL = 0.05;
const MAX_UI_SNAPSHOTS = 1200;

interface FrameTimeAccumulator {
  elapsed: number;
}

let currentProjectileState: PhysicsObjectState | null = null;
let projectileTrajectorySamples: Vector3[] = [];

export function getProjectileState(): PhysicsObjectState | null {
  return currentProjectileState;
}

export function getProjectileTrajectorySamples(): Vector3[] {
  return projectileTrajectorySamples;
}

function setProjectileState(state: PhysicsObjectState | null): void {
  currentProjectileState = state;
}

function setSimulationTime(state: PhysicsObjectState | null): void {
  useUIStore.getState().setSimulationTime(state?.simulationTime ?? 0);
}

function recordTrajectorySample(state: PhysicsObjectState | null): void {
  if (!state) return;

  projectileTrajectorySamples.push({
    x: state.position.x,
    y: state.position.y,
    z: state.position.z,
  });

  if (projectileTrajectorySamples.length > 6000) {
    projectileTrajectorySamples.splice(0, projectileTrajectorySamples.length - 6000);
  }
}

function advanceScenarioByFrameTime(
  scenario: ExperimentScenario,
  dtSeconds: number,
  accumulator: FrameTimeAccumulator,
  advanceOneStep: () => void,
  publish: () => void,
): void {
  if (!Number.isFinite(dtSeconds) || dtSeconds < 0) {
    throw new Error("Frame delta must be a finite, non-negative number.");
  }
  if (dtSeconds === 0 || scenario.lifecycle !== "RUNNING") return;

  if (scenario.advance) {
    let remaining = dtSeconds;
    while (remaining > 1e-10 && scenario.lifecycle === "RUNNING") {
      const step = Math.min(remaining, MAX_ADVANCE_CHUNK_SECONDS);
      scenario.advance(step);
      publish();
      remaining -= step;
    }
    return;
  }

  accumulator.elapsed += dtSeconds;
  let steps = 0;
  while (accumulator.elapsed > 1e-10 && scenario.lifecycle === "RUNNING") {
    if (steps >= MAX_FALLBACK_STEPS_PER_FRAME) {
      throw new Error("Frame delta exceeded the safe fixed-step processing limit.");
    }
    const timeBeforeStep = scenario.getState().simulationTime;
    advanceOneStep();
    const elapsedStep = scenario.getState().simulationTime - timeBeforeStep;
    if (elapsedStep <= 0) {
      if (scenario.lifecycle === "RUNNING") {
        throw new Error("Scenario step did not advance simulation time.");
      }
      break;
    }
    accumulator.elapsed -= elapsedStep;
    steps += 1;
  }
}

export function createProjectileSimulation(config: ProjectileMotionConfig) {
  const scenario = new ProjectileMotionScenario(config);
  const physics = scenario.physics;
  let currentState: PhysicsObjectState | null = null;
  const projectileStates: PhysicsObjectState[] = [];
  const frameTimeAccumulator: FrameTimeAccumulator = { elapsed: 0 };
  let lastUISnapshotTime = -1;
  let measurementsCaptured = false;

  const publish = () => {
    currentState = physics.getObjectState(PROJECTILE_OBJECT_ID) ?? null;
    setProjectileState(currentState);

    if (currentState) {
      projectileStates.push(currentState);
      recordTrajectorySample(currentState);

      const timeSinceLastUI = lastUISnapshotTime < 0
        ? UI_SNAPSHOT_INTERVAL
        : currentState.simulationTime - lastUISnapshotTime;
      if (scenario.lifecycle === "COMPLETED" || timeSinceLastUI >= UI_SNAPSHOT_INTERVAL) {
        lastUISnapshotTime = currentState.simulationTime;
        const snapshot = convertPhysicsStateToSnapshot(currentState, { colliderRadius: 0.18 });
        useUIStore.setState((state) => ({
          simulationTime: currentState!.simulationTime,
          simulationSnapshots: [...state.simulationSnapshots, snapshot],
        }));
      }
    }

    if (scenario.lifecycle === "COMPLETED" && projectileStates.length > 0 && !measurementsCaptured) {
      measurementsCaptured = true;
      const timeSeries = createTimeSeriesFromPhysicsStates(
        projectileStates,
        { colliderRadius: 0.18 },
        scenario.drainEvents(),
      );
      if (timeSeries) {
        const measurements: SimulationMeasurement[] = extractMeasurementsFromSimulation(
          timeSeries,
          config.initialHeight,
        );
        useUIStore.getState().setSimulationMeasurements(measurements);
      }
    }
    return currentState;
  };

  const advanceOneStep = () => {
    scenario.step(1);
    publish();
  };

  return {
    physics,

    initialize: async () => {
      lastUISnapshotTime = -1;
      measurementsCaptured = false;
      frameTimeAccumulator.elapsed = 0;
      projectileTrajectorySamples = [];
      projectileStates.length = 0;
      await scenario.initialize();

      currentState = physics.getObjectState(PROJECTILE_OBJECT_ID) ?? null;
      useUIStore.getState().setSimulationMeasurements([]);
      setProjectileState(currentState);

      if (currentState) {
        projectileStates.push(currentState);
        const snapshot = convertPhysicsStateToSnapshot(currentState, { colliderRadius: 0.18 });
        useUIStore.setState({
          simulationTime: currentState.simulationTime,
          simulationSnapshots: [snapshot],
        });
        recordTrajectorySample(currentState);
      } else {
        useUIStore.setState({ simulationTime: 0, simulationSnapshots: [] });
      }
    },

    update: advanceOneStep,
    advance: (dtSeconds: number) =>
      advanceScenarioByFrameTime(scenario, dtSeconds, frameTimeAccumulator, advanceOneStep, publish),
    getState: () => currentState,
    run: () => {
      if (scenario.lifecycle === "READY") scenario.start();
      else if (scenario.lifecycle === "PAUSED") scenario.resume();
    },
    pause: () => {
      if (scenario.lifecycle === "RUNNING") scenario.pause();
    },
    getLifecycle: () => scenario.lifecycle,
    clearState: () => {
      currentState = null;
      projectileTrajectorySamples = [];
      projectileStates.length = 0;
      frameTimeAccumulator.elapsed = 0;
      setProjectileState(null);
      useUIStore.getState().setSimulationTime(0);
      useUIStore.getState().setSimulationSnapshots([]);
      useUIStore.getState().setSimulationMeasurements([]);
    },
  };
}

export function createGenericSimulation(
  experimentId: string,
  config: Record<string, unknown>,
) {
  const scenario = createExperimentScenario(experimentId, config);
  const physics = scenario.physics;
  const frameTimeAccumulator: FrameTimeAccumulator = { elapsed: 0 };
  let currentState: PhysicsObjectState | null = null;
  const objectStates: PhysicsObjectState[] = [];
  let lastUISnapshotTime = -1;
  let measurementsCaptured = false;

  const getActiveObjectState = (): PhysicsObjectState | null => (
    physics.getObjectState(INCLINE_BLOCK_ID) ??
    physics.getObjectState(PRIMARY_OBJECT_ID) ??
    scenario.getState().objects.find((object) =>
      object.objectId === INCLINE_BLOCK_ID || object.objectId === PRIMARY_OBJECT_ID
    ) ??
    null
  );

  const publish = () => {
    currentState = getActiveObjectState();
    setProjectileState(currentState);

    if (currentState) {
      objectStates.push(currentState);
      if (objectStates.length > 12_000) {
        objectStates.splice(0, objectStates.length - 12_000);
      }

      const timeSinceLastUI = lastUISnapshotTime < 0
        ? UI_SNAPSHOT_INTERVAL
        : currentState.simulationTime - lastUISnapshotTime;
      if (scenario.lifecycle === "COMPLETED" || timeSinceLastUI >= UI_SNAPSHOT_INTERVAL) {
        lastUISnapshotTime = currentState.simulationTime;
        const snapshot = convertPhysicsStateToSnapshot(currentState, { colliderRadius: 0.18 });
        useUIStore.setState((state) => {
          const nextSnapshots = [...state.simulationSnapshots, snapshot];
          return {
            simulationTime: currentState!.simulationTime,
            simulationSnapshots: nextSnapshots.length > MAX_UI_SNAPSHOTS
              ? nextSnapshots.slice(-MAX_UI_SNAPSHOTS)
              : nextSnapshots,
          };
        });
      }
      recordTrajectorySample(currentState);
    }

    if (scenario.lifecycle === "COMPLETED" && objectStates.length > 0 && !measurementsCaptured) {
      measurementsCaptured = true;
      const timeSeries = createTimeSeriesFromPhysicsStates(
        objectStates,
        { colliderRadius: 0.18 },
        scenario.drainEvents(),
      );
      if (timeSeries) {
        const measurements = extractGenericMeasurementsFromSimulation(experimentId, timeSeries, config);
        useUIStore.getState().setSimulationMeasurements(measurements as SimulationMeasurement[]);
      }
    }
    return currentState;
  };

  const advanceOneStep = () => {
    scenario.step(1);
    publish();
  };

  return {
    physics,

    initialize: async () => {
      projectileTrajectorySamples = [];
      objectStates.length = 0;
      lastUISnapshotTime = -1;
      measurementsCaptured = false;
      frameTimeAccumulator.elapsed = 0;
      await scenario.initialize();

      currentState = getActiveObjectState();
      useUIStore.getState().setSimulationMeasurements([]);
      setProjectileState(currentState);
      if (currentState) {
        objectStates.push(currentState);
        const snapshot = convertPhysicsStateToSnapshot(currentState, { colliderRadius: 0.18 });
        useUIStore.getState().setSimulationSnapshots([snapshot]);
        recordTrajectorySample(currentState);
      } else {
        useUIStore.getState().setSimulationSnapshots([]);
      }
    },

    update: advanceOneStep,
    advance: (dtSeconds: number) =>
      advanceScenarioByFrameTime(scenario, dtSeconds, frameTimeAccumulator, advanceOneStep, publish),
    getState: () => currentState,
    getWaveSamples: () => scenario.getWaveSamples?.() ?? [],
    run: () => {
      if (scenario.lifecycle === "READY") scenario.start();
      else if (scenario.lifecycle === "PAUSED") scenario.resume();
    },
    pause: () => {
      if (scenario.lifecycle === "RUNNING") scenario.pause();
    },
    getLifecycle: () => scenario.lifecycle,
    clearState: () => {
      currentState = null;
      projectileTrajectorySamples = [];
      objectStates.length = 0;
      lastUISnapshotTime = -1;
      measurementsCaptured = false;
      frameTimeAccumulator.elapsed = 0;
      setProjectileState(null);
      setSimulationTime(null);
      useUIStore.getState().setSimulationSnapshots([]);
      useUIStore.getState().setSimulationMeasurements([]);
    },
  };
}
