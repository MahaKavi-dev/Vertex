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