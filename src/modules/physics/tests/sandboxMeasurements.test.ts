import { describe, expect, it } from "vitest";
import { extractSandboxMeasurements } from "../calculations/sandboxMeasurements";
import type { SceneDocument } from "../types/scene";
import type { PhysicsSnapshot } from "../../../physics/types";

const scene: SceneDocument = {
  version: 1,
  gravity: 9.81,
  objects: [
    {
      id: "ball",
      type: "ball",
      position: [0, 1, 0],
      rotation: [0, 0, 0],
      size: [1, 1, 1],
      mass: 2,
      isStatic: false,
      friction: 0.5,
      restitution: 0.8,
      initialVelocity: [0, 0, 0],
      color: "#ffffff",
    },
    {
      id: "wall",
      type: "wall",
      position: [2, 1, 0],
      rotation: [0, 0, 0],
      size: [1, 1, 1],
      mass: 100,
      isStatic: true,
      friction: 0.5,
      restitution: 0,
      initialVelocity: [0, 0, 0],
      color: "#000000",
    },
  ],
};

const snapshot: PhysicsSnapshot = {
  lifecycle: "RUNNING",
  simulationTime: 1,
  objects: [
    {
      objectId: "ball",
      position: { x: 0, y: 1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      velocity: { x: 3, y: 4, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: -9.81, z: 0 },
      force: { x: 0, y: 0, z: 0 },
      simulationTime: 1,
      lifecycle: "RUNNING",
      lifecycleStatus: "RUNNING",
      isLanded: false,
      isCompleted: false,
    },
    {
      objectId: "wall",
      position: { x: 2, y: 1, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      velocity: { x: 99, y: 99, z: 99 },
      angularVelocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
      force: { x: 0, y: 0, z: 0 },
      simulationTime: 1,
      lifecycle: "RUNNING",
      lifecycleStatus: "RUNNING",
      isLanded: false,
      isCompleted: false,
    },
  ],
};

describe("sandbox live measurements", () => {
  it("reports each object speed and dynamic kinetic energy in SI units", () => {
    const result = extractSandboxMeasurements(scene, snapshot);
    expect(result.objectSpeeds).toEqual([
      { id: "ball", speed: 5, unit: "m/s" },
      { id: "wall", speed: Math.sqrt(99 ** 2 * 3), unit: "m/s" },
    ]);
    expect(result.totalKineticEnergy).toEqual({
      id: "total_kinetic_energy",
      label: "Total Kinetic Energy",
      value: 25,
      unit: "J",
    });
  });

  it("returns zero total energy when there are no dynamic objects", () => {
    const staticScene = { ...scene, objects: [scene.objects[1]] };
    expect(extractSandboxMeasurements(staticScene, snapshot).totalKineticEnergy.value).toBe(0);
  });

  it("uses zero speed when a scene object is missing from the snapshot", () => {
    const result = extractSandboxMeasurements(scene, { ...snapshot, objects: [] });
    expect(result.totalKineticEnergy.value).toBe(0);
    expect(result.objectSpeeds.every(({ speed }) => speed === 0)).toBe(true);
  });
});
