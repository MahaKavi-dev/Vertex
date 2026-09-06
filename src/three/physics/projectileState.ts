import type { PhysicsObjectState } from "../../physics/types";

let projectileState: PhysicsObjectState | null = null;

export function setProjectileState(
  state: PhysicsObjectState | null
) {
  projectileState = state;
}

export function getProjectileState() {
  return projectileState;
}