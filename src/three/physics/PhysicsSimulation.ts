import {
  ProjectileMotionScenario,
  PROJECTILE_OBJECT_ID,
} from "../../physics";

import { GenericPhysicsScenario, PRIMARY_OBJECT_ID } from "../../physics/scenarios/genericPhysicsScenario";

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
  useUIStore
    .getState()
    .setSimulationTime(
      state?.simulationTime ?? 0
    );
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

  return {
    physics,

    initialize: async () => {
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
      setSimulationTime(currentState);

      if (currentState) {
        projectileStates.push(currentState);

        const snapshot =
          convertPhysicsStateToSnapshot(
            currentState,
            { colliderRadius: 0.18 }
          );

        useUIStore
          .getState()
          .setSimulationSnapshots([
            snapshot,
          ]);

        recordTrajectorySample(currentState);
      } else {
        useUIStore
          .getState()
          .setSimulationSnapshots([]);
      }
    },

    update: () => {
      scenario.step(1);

      currentState =
        physics.getObjectState(
          PROJECTILE_OBJECT_ID
        ) ?? null;

      setProjectileState(currentState);
      setSimulationTime(currentState);

      if (currentState) {
        projectileStates.push(currentState);

        const snapshot =
          convertPhysicsStateToSnapshot(
            currentState,
            { colliderRadius: 0.18 }
          );

        useUIStore.setState((state) => ({
          simulationSnapshots: [
            ...state.simulationSnapshots,
            snapshot,
          ],
        }));

        recordTrajectorySample(currentState);
      }

      /*
       * M3 analysis is performed once the actual
       * M2 simulation has completed.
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
      setSimulationTime(null);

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
  const scenario = new GenericPhysicsScenario(experimentId, config);
  const physics = scenario.physics;

  let currentState: PhysicsObjectState | null = null;
  const objectStates: PhysicsObjectState[] = [];

  return {
    physics,

    initialize: async () => {
      projectileTrajectorySamples = [];
      objectStates.length = 0;

      await scenario.initialize();

      currentState = physics.getObjectState(PRIMARY_OBJECT_ID) ?? null;

      useUIStore.getState().setSimulationMeasurements([]);
      setProjectileState(currentState);
      setSimulationTime(currentState);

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

      currentState = physics.getObjectState(PRIMARY_OBJECT_ID) ?? null;

      setProjectileState(currentState);
      setSimulationTime(currentState);

      if (currentState) {
        objectStates.push(currentState);
        const snapshot = convertPhysicsStateToSnapshot(currentState, { colliderRadius: 0.18 });

        useUIStore.setState((state) => ({
          simulationSnapshots: [...state.simulationSnapshots, snapshot],
        }));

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

      setProjectileState(null);
      setSimulationTime(null);

      useUIStore.getState().setSimulationSnapshots([]);
      useUIStore.getState().setSimulationMeasurements([]);
    },
  };
}