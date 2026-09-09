import {
  ProjectileMotionScenario,
  PROJECTILE_OBJECT_ID,
} from "../../physics";

import type { PhysicsObjectState, Vector3 } from "../../physics/types";

import type { ProjectileMotionConfig } from "../../modules/physics/types/experiment";

import {
  convertPhysicsStateToSnapshot,
  createTimeSeriesFromPhysicsStates,
} from "../../modules/physics/calculations/physicsAdapter";

import { extractMeasurementsFromSimulation } from "../../modules/physics/calculations/simulationAnalysis";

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
            config.initialHeight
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
            config.initialHeight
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
       *
       * The current M3 API accepts:
       *   states
       *   initialHeight
       *
       * Event support is not part of the currently
       * checked-out adapter API, so we don't invent
       * an argument here.
       */
      if (
        scenario.lifecycle === "COMPLETED" &&
        projectileStates.length > 0
      ) {
        const timeSeries =
          createTimeSeriesFromPhysicsStates(
            projectileStates,
            config.initialHeight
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