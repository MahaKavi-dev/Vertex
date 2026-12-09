import type { SceneDocumentV2 } from "./types/scene";

export interface AiSceneExample { sentence: string; scene: SceneDocumentV2; }

const ball = (id: string, position: [number, number, number], velocity: [number, number, number] = [0, 0, 0]) => ({ id, type: "ball" as const, position, rotation: [0, 0, 0] as [number, number, number], size: [1, 1, 1] as [number, number, number], mass: 1, isStatic: false, friction: 0.5, restitution: 0.5, initialVelocity: velocity, color: "#3366ff" });
const scene = (objects: SceneDocumentV2["objects"]): SceneDocumentV2 => ({ version: 2, gravity: 9.81, objects, joints: [] });
const launch = (speed: number, angle: number): [number, number, number] => { const radians = angle * Math.PI / 180; return [speed * Math.cos(radians), speed * Math.sin(radians), 0]; };

export const aiSceneExamples: readonly AiSceneExample[] = [
  { sentence: "Drop a ball from 15 m.", scene: scene([ball("ball-1", [0, 15, 0])]) },
  { sentence: "Throw a ball at 20 m/s and 70 degrees.", scene: scene([ball("ball-1", [0, 1, 0], launch(20, 70))]) },
  { sentence: "Place a stationary ball at 2 m.", scene: scene([ball("ball-1", [0, 2, 0])]) },
  { sentence: "Launch a ball horizontally at 10 m/s.", scene: scene([ball("ball-1", [0, 1, 0], launch(10, 0))]) },
  { sentence: "Throw a ball upward at 12 m/s.", scene: scene([ball("ball-1", [0, 1, 0], launch(12, 90))]) },
  { sentence: "Put two balls on the ground.", scene: scene([ball("ball-1", [-1, 1, 0]), ball("ball-2", [1, 1, 0])]) },
  { sentence: "Place a ball moving at 5 m/s at 45 degrees.", scene: scene([ball("ball-1", [0, 1, 0], launch(5, 45))]) },
  { sentence: "Drop a ball from 5 m.", scene: scene([ball("ball-1", [0, 5, 0])]) },
  { sentence: "Throw a ball at 8 m/s and 30 degrees.", scene: scene([ball("ball-1", [0, 1, 0], launch(8, 30))]) },
  { sentence: "Create a ball at 10 m with zero velocity.", scene: scene([ball("ball-1", [0, 10, 0])]) },
];

export function calculateLaunchVelocity(speed: number, angleDegrees: number): [number, number, number] {
  return launch(speed, angleDegrees);
}
