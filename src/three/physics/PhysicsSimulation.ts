import {
  ProjectileMotionScenario,
  PROJECTILE_OBJECT_ID,
} from "../../physics";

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

let currentProjectileState: PhysicsObjectState | null = null;

let projectileTrajectorySamples: Vector3[] = [];

export function getProjectileState(): PhysicsObjectState | null {
  return currentProjectileState;
}

export function getProjectileTrajectorySamples(): Vector3[] {
  return projectileTrajectorySamples;
}

function setProjectileState(
  state: PhysicsObjectState | null
): void {
  currentProjectileState = state;
}

function setSimulationTime(
  state: PhysicsObjectState | null
): void {
  useUIStore.getState().setSimulationTime(state?.simulationTime ?? 0);
}



function recordTrajectorySample(
  state: PhysicsObjectState | null
): void {
  if (!state) return;

  projectileTrajectorySamples.push({
    x: state.position.x,
    y: state.position.y,
    z: state.position.z,
  });

  // Prevent an abandoned/long-running simulation from retaining an
  // unbounded trajectory array.
  if (projectileTrajectorySamples.length > 6000) {
    projectileTrajectorySamples.splice(0, projectileTrajectorySamples.length - 6000);
  }
}

export function createProjectileSimulation(
  config: ProjectileMotionConfig
) {
  const scenario =
    new ProjectileMotionScenario(config);

  const physics = scenario.physics;

  let currentState: PhysicsObjectState | null =
    null;

  const projectileStates: PhysicsObjectState[] =
    [];

  let lastUISnapshotTime = -1;
  const UI_SNAPSHOT_INTERVAL = 0.05; // ~20Hz sampling rate for React/Zustand UI

  return {
    physics,

    initialize: async () => {
      lastUISnapshotTime = -1;
      projectileTrajectorySamples = [];
      projectileStates.length = 0;

      await scenario.initialize();

      currentState =
        physics.getObjectState(
          PROJECTILE_OBJECT_ID
        ) ?? null;

      useUIStore
        .getState()
        .setSimulationMeasurements([]);

      setProjectileState(currentState);

      if (currentState) {
        projectileStates.push(currentState);
        lastUISnapshotTime = -1;

        const snapshot =
          convertPhysicsStateToSnapshot(
            currentState,
            { colliderRadius: 0.18 }
          );

        useUIStore.setState({
          simulationTime: currentState.simulationTime,
          simulationSnapshots: [snapshot],
        });

        recordTrajectorySample(currentState);
      } else {
        useUIStore.setState({
          simulationTime: 0,
          simulationSnapshots: [],
        });
      }
    },

    update: () => {
      scenario.step(1);

      currentState =
        physics.getObjectState(
          PROJECTILE_OBJECT_ID
        ) ?? null;

      setProjectileState(currentState);

      if (currentState) {
        // Full resolution (60Hz) recorded for M3 analysis and trajectory samples
        projectileStates.push(currentState);
        recordTrajectorySample(currentState);

        const isCompleted = scenario.lifecycle === "COMPLETED";
        const timeSinceLastUI =
          lastUISnapshotTime < 0
            ? UI_SNAPSHOT_INTERVAL
            : currentState.simulationTime - lastUISnapshotTime;

        // Sampled UI update (~20Hz) or final completion step
        if (isCompleted || timeSinceLastUI >= UI_SNAPSHOT_INTERVAL) {
          lastUISnapshotTime = currentState.simulationTime;

          const snapshot =
            convertPhysicsStateToSnapshot(
              currentState,
              { colliderRadius: 0.18 }
            );

          useUIStore.setState((state) => ({
            simulationTime: currentState!.simulationTime,
            simulationSnapshots: [
              ...state.simulationSnapshots,
              snapshot,
            ],
          }));
        }
      }

      /*
       * M3 analysis is performed once the actual
       * M2 simulation has completed using full-resolution states.
       */
      if (
        scenario.lifecycle === "COMPLETED" &&
        projectileStates.length > 0
      ) {
        const timeSeries =
          createTimeSeriesFromPhysicsStates(
            projectileStates,
            { colliderRadius: 0.18 },
            scenario.drainEvents()
          );

        if (timeSeries) {
          const measurements: SimulationMeasurement[] =
            extractMeasurementsFromSimulation(
              timeSeries,
              config.initialHeight
            );

          useUIStore
            .getState()
            .setSimulationMeasurements(
              measurements
            );
        }
      }

      return currentState;
    },

    getState: () => currentState,

    run: () => {
      if (
        scenario.lifecycle === "READY"
      ) {
        scenario.start();
      } else if (
        scenario.lifecycle === "PAUSED"
      ) {
        scenario.resume();
      }
    },

    pause: () => {
      if (
        scenario.lifecycle === "RUNNING"
      ) {
        scenario.pause();
      }
    },

    getLifecycle: () =>
      scenario.lifecycle,

    clearState: () => {
      currentState = null;

      projectileTrajectorySamples = [];
      projectileStates.length = 0;

      setProjectileState(null);
      useUIStore.getState().setSimulationTime(0);

      useUIStore
        .getState()
        .setSimulationSnapshots([]);

      useUIStore
        .getState()
        .setSimulationMeasurements([]);
    },
  };
}

export function createGenericSimulation(
  experimentId: string,
  config: Record<string, unknown>
) {
  const scenario = createExperimentScenario(experimentId, config);
  const physics = scenario.physics;

  const getActiveObjectState = (): PhysicsObjectState | null => {
    return (
      physics.getObjectState(INCLINE_BLOCK_ID) ??
      physics.getObjectState(PRIMARY_OBJECT_ID) ??
      null
    );
  };

  let currentState: PhysicsObjectState | null = null;
  const objectStates: PhysicsObjectState[] = [];
  // Physics runs at 60 Hz, but React/Zustand consumers do not need a state
  // update on every physics tick. Sampling prevents the lab UI from doing
  // progressively more work as the simulation history grows.
  let lastUISnapshotTime = -1;
  const UI_SNAPSHOT_INTERVAL = 0.05; // ~20 Hz
  const MAX_UI_SNAPSHOTS = 1200; // bounded UI history (~60 seconds)

  return {
    physics,

    initialize: async () => {
      projectileTrajectorySamples = [];
      objectStates.length = 0;
      lastUISnapshotTime = -1;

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

    update: () => {
      scenario.step(1);

      currentState = getActiveObjectState();

      setProjectileState(currentState);

      if (currentState) {
        objectStates.push(currentState);
        // Keep analysis history bounded so a scenario that runs longer than
        // expected cannot grow memory indefinitely.
        if (objectStates.length > 12000) {
          objectStates.splice(0, objectStates.length - 12000);
        }

        // Keep full-resolution physics data for M3 analysis, but publish the
        // render/telemetry history at ~20 Hz. Appending a Zustand snapshot at
        // every 60 Hz frame caused all graph/trajectory subscribers to rerender
        // continuously and eventually made the browser unresponsive.
        const isCompleted = scenario.lifecycle === "COMPLETED";
        const timeSinceLastUI =
          lastUISnapshotTime < 0
            ? UI_SNAPSHOT_INTERVAL
            : currentState.simulationTime - lastUISnapshotTime;

        if (isCompleted || timeSinceLastUI >= UI_SNAPSHOT_INTERVAL) {
          lastUISnapshotTime = currentState.simulationTime;
          const snapshot = convertPhysicsStateToSnapshot(currentState, { colliderRadius: 0.18 });

          useUIStore.setState((state) => {
            const nextSnapshots = [...state.simulationSnapshots, snapshot];
            return {
              simulationTime: currentState!.simulationTime,
              simulationSnapshots:
                nextSnapshots.length > MAX_UI_SNAPSHOTS
                  ? nextSnapshots.slice(-MAX_UI_SNAPSHOTS)
                  : nextSnapshots,
            };
          });
        }

        recordTrajectorySample(currentState);
      }

      if (scenario.lifecycle === "COMPLETED" && objectStates.length > 0) {
        const timeSeries = createTimeSeriesFromPhysicsStates(
          objectStates,
          { colliderRadius: 0.18 },
          scenario.drainEvents()
        );

        if (timeSeries) {
          const measurements = extractGenericMeasurementsFromSimulation(
            experimentId,
            timeSeries,
            config
          );

          useUIStore.getState().setSimulationMeasurements(measurements as SimulationMeasurement[]);
        }
      }

      return currentState;
    },

    getState: () => currentState,

    run: () => {
      if (scenario.lifecycle === "READY") {
        scenario.start();
      } else if (scenario.lifecycle === "PAUSED") {
        scenario.resume();
      }
    },

    pause: () => {
      if (scenario.lifecycle === "RUNNING") {
        scenario.pause();
      }
    },

    getLifecycle: () => scenario.lifecycle,

    clearState: () => {
      currentState = null;
      projectileTrajectorySamples = [];
      objectStates.length = 0;
      lastUISnapshotTime = -1;

      setProjectileState(null);
      setSimulationTime(null);

      useUIStore.getState().setSimulationSnapshots([]);
      useUIStore.getState().setSimulationMeasurements([]);
    },
  };
}