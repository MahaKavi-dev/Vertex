import { ProjectileMotionScenario, PROJECTILE_OBJECT_ID } from "../../physics";
import type { PhysicsObjectState } from "../../physics/types";
import { useUIStore } from "../../stores/uiStore";

let currentProjectileState: PhysicsObjectState | null = null;

export function getProjectileState(): PhysicsObjectState | null {
  return currentProjectileState;
}

function setProjectileState(state: PhysicsObjectState | null): void {
  currentProjectileState = state;
}

function setSimulationTime(state: PhysicsObjectState | null): void {
  useUIStore.getState().setSimulationTime(state?.simulationTime ?? 0);
}

export function createProjectileSimulation(
  velocity: number,
  angle: number,
  height: number,
  gravity: number
) {
  const scenario = new ProjectileMotionScenario({
    mass: 1, initialVelocity: velocity, launchAngle: angle, gravity,
    initialHeight: height, airResistance: 0,
  });
  const physics = scenario.physics;

  let currentState: PhysicsObjectState | null = null;

  return {
    physics,

    initialize: async () => {
      await scenario.initialize();

      currentState =
        physics.getObjectState(PROJECTILE_OBJECT_ID) ?? null;

      setProjectileState(currentState);
      setSimulationTime(currentState);
    },

    update: () => {
      scenario.step(1);

      currentState =
        physics.getObjectState(PROJECTILE_OBJECT_ID) ?? null;

      setProjectileState(currentState);
      setSimulationTime(currentState);

      return currentState;
    },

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
      setProjectileState(null);
      setSimulationTime(null);
    },
  };
}
