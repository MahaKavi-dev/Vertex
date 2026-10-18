import { describe, expect, it } from "vitest";
import { isSceneDocument, validateSceneDocument } from "../validation/sceneValidator";
import type { SceneDocument, SceneObject } from "../types/scene";

const object: SceneObject = {
  id: "ball_1",
  type: "ball",
  position: [0, 2, 0],
  rotation: [0, 0, 0],
  size: [0.5, 0.5, 0.5],
  mass: 1,
  isStatic: false,
  friction: 0.5,
  restitution: 0.8,
  initialVelocity: [1, 0, 0],
  color: "#3366ff",
};
const validScene: SceneDocument = { version: 1, gravity: 9.81, objects: [object] };

describe("sandbox scene format", () => {
  it("accepts the exact version 1 scene shape, including an empty scene", () => {
    expect(validateSceneDocument(validScene)).toEqual({ valid: true, errors: [] });
    expect(isSceneDocument({ version: 1, gravity: 0, objects: [] })).toBe(true);
  });

  it.each([
    ["unsupported versions", { ...validScene, version: 2 }],
    ["malformed position tuples", { ...validScene, objects: [{ ...object, position: [0, 1] }] }],
    ["malformed size tuples", { ...validScene, objects: [{ ...object, size: [1, 0, 1] }] }],
    ["non-finite values", { ...validScene, objects: [{ ...object, initialVelocity: [0, Number.NaN, 0] }] }],
    ["unsupported object types", { ...validScene, objects: [{ ...object, type: "sphere" }] }],
    ["invalid IDs", { ...validScene, objects: [{ ...object, id: "bad id" }] }],
    ["duplicate IDs", { ...validScene, objects: [object, object] }],
    ["invalid colors", { ...validScene, objects: [{ ...object, color: "blue" }] }],
    ["missing required fields", { ...validScene, objects: [{ id: "ball_1" }] }],
    ["unrelated fields", { ...validScene, extra: true }],
    ["invalid friction", { ...validScene, objects: [{ ...object, friction: 2.1 }] }],
    ["invalid restitution", { ...validScene, objects: [{ ...object, restitution: -0.1 }] }],
    ["invalid mass", { ...validScene, objects: [{ ...object, mass: 0 }] }],
    ["invalid gravity", { ...validScene, gravity: 51 }],
    ["non-array objects", { ...validScene, objects: object }],
  ])("rejects %s", (_label, value) => {
    expect(validateSceneDocument(value).valid).toBe(false);
    expect(isSceneDocument(value)).toBe(false);
  });

  it("enforces the 50 object limit", () => {
    expect(validateSceneDocument({ ...validScene, objects: Array.from({ length: 50 }, (_, i) => ({ ...object, id: `ball_${i}` })) }).valid).toBe(true);
    expect(validateSceneDocument({ ...validScene, objects: Array.from({ length: 51 }, (_, i) => ({ ...object, id: `ball_${i}` })) }).valid).toBe(false);
  });
});
