import { describe, expect, it } from "vitest";
import { aiSceneExamples, calculateLaunchVelocity } from "../aiSceneSpec";
import { sanitizeScene } from "../validation/sceneSanitizer";
import { validateSceneDocumentV2 } from "../validation/sceneV2Validator";
import { extractSandboxMeasurements } from "../calculations/sandboxMeasurements";
import type { SceneDocumentV2 } from "../types/scene";

const object = { id: "ball", type: "ball" as const, position: [0, 2, 0] as [number, number, number], rotation: [0, 0, 0] as [number, number, number], size: [1, 1, 1] as [number, number, number], mass: 2, isStatic: false, friction: 0.5, restitution: 0.5, initialVelocity: [3, 4, 0] as [number, number, number], color: "#ffffff" };
const scene: SceneDocumentV2 = { version: 2, gravity: 10, objects: [object], joints: [] };

describe("Week 3 M3 additions", () => {
  it("validates v2 joints and world anchors", () => {
    expect(validateSceneDocumentV2({ ...scene, joints: [{ id: "j", type: "spring", objectA: "ball", objectB: null, anchorA: [0, 0, 0], anchorB: [0, 0, 0], restLength: 1, stiffness: 10, damping: 1 }] })).toBe(true);
    expect(validateSceneDocumentV2({ ...scene, joints: [{ id: "j", type: "rope", objectA: "missing", objectB: null, anchorA: [0, 0, 0], anchorB: [0, 0, 0], restLength: 1, stiffness: 0, damping: 0 }] })).toBe(false);
  });
  it("sanitizes unknown fields and rejects malformed values", () => {
    const result = sanitizeScene({ ...scene, extra: true, objects: [{ ...object, extra: true }] });
    expect(result).toHaveProperty("scene");
    expect("extra" in ((result as { scene: SceneDocumentV2 }).scene as object)).toBe(false);
    expect(sanitizeScene({ version: 3, objects: [] })).toHaveProperty("error");
  });
  it("contains ten AI examples and computes launch components", () => {
    expect(aiSceneExamples).toHaveLength(10);
    expect(aiSceneExamples[0].scene.objects[0].position[1]).toBe(15);
    const [x, y] = calculateLaunchVelocity(10, 70);
    expect(x).toBeCloseTo(10 * Math.cos(70 * Math.PI / 180));
    expect(y).toBeCloseTo(10 * Math.sin(70 * Math.PI / 180));
  });
  it("reports position and per-object energies with SI units", () => {
    const result = extractSandboxMeasurements(scene, { lifecycle: "READY", simulationTime: 0, objects: [{ objectId: "ball", position: { x: 0, y: 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, velocity: { x: 3, y: 4, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 }, acceleration: { x: 0, y: 0, z: 0 }, force: { x: 0, y: 0, z: 0 }, simulationTime: 0, lifecycle: "READY", lifecycleStatus: "READY", isLanded: false, isCompleted: false }] });
    expect(result.objects[0].position.unit).toBe("m");
    expect(result.objects[0].kineticEnergy.value).toBeCloseTo(25);
    expect(result.objects[0].potentialEnergy.value).toBeCloseTo(40);
  });
});
