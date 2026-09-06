import { VertexPhysics } from "../../physics";
import type { PhysicsObjectState } from "../../physics/types";

export const PROJECTILE_ID = "projectile";

let currentProjectileState: PhysicsObjectState | null = null;

export function getProjectileState(): PhysicsObjectState | null {
  return currentProjectileState;
}

function setProjectileState(
  state: PhysicsObjectState | null
) {
  currentProjectileState = state;
}

export function createProjectileSimulation(
  velocity: number,
  angle: number,
  height: number,
  gravity: number
) {
  const physics = new VertexPhysics();

  const radians = (angle * Math.PI) / 180;

  const velocityX = velocity * Math.cos(radians);
  const velocityY = velocity * Math.sin(radians);

  let currentState: PhysicsObjectState | null = null;

  return {
    physics,

    initialize: async () => {
      await physics.initialize({
        gravity: {
          x: 0,
          y: -gravity,
          z: 0,
        },
        fixedTimeStep: 1 / 60,
      });

      physics.createRigidBody({
        objectId: PROJECTILE_ID,
        type: "dynamic",
        position: {
          x: 0,
          y: height,
          z: 0,
        },
        velocity: {
          x: velocityX,
          y: velocityY,
          z: 0,
        },
      });

      physics.createCollider({
        objectId: PROJECTILE_ID,
        bodyId: PROJECTILE_ID,
        shape: "ball",
        dimensions: 0.18,
        restitution: 0,
        friction: 0,
      });

      physics.start();

      currentState =
        physics.getObjectState(PROJECTILE_ID) ?? null;

      setProjectileState(currentState);
    },

    update: () => {
      physics.step(1);

      currentState =
        physics.getObjectState(PROJECTILE_ID) ?? null;

      setProjectileState(currentState);

      return currentState;
    },

    getState: () => currentState,

    clearState: () => {
      currentState = null;
      setProjectileState(null);
    },
  };
}