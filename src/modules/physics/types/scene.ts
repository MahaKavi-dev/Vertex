export type SceneObjectType = "ball" | "box" | "ramp" | "platform" | "wall";

export interface SceneObject {
  id: string;
  type: SceneObjectType;
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number, number];
  mass: number;
  isStatic: boolean;
  friction: number;
  restitution: number;
  initialVelocity: [number, number, number];
  color: string;
}

export interface SceneDocument {
  version: 1;
  gravity: number;
  objects: SceneObject[];
}
