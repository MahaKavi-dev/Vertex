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

export type JointType = "spring" | "rope" | "hinge";

export interface SceneJoint {
  id: string;
  type: JointType;
  objectA: string;
  objectB: string | null;
  anchorA: [number, number, number];
  anchorB: [number, number, number];
  restLength: number;
  stiffness: number;
  damping: number;
}

export interface SceneDocumentV2 {
  version: 2;
  gravity: number;
  objects: SceneObject[];
  joints: SceneJoint[];
}

export function upgradeSceneToV2(scene: SceneDocument): SceneDocumentV2 {
  return { ...scene, version: 2, joints: [] };
}
