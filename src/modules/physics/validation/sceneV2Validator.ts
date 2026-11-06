import type { SceneDocument, SceneDocumentV2, SceneJoint } from "../types/scene";
import { validateSceneDocument } from "./sceneValidator";

const vector = (value: unknown): value is [number, number, number] =>
  Array.isArray(value) && value.length === 3 && value.every((n) => typeof n === "number" && Number.isFinite(n));

export function validateSceneDocumentV2(value: unknown): value is SceneDocumentV2 {
  if (!value || typeof value !== "object") return false;
  const scene = value as Partial<SceneDocumentV2>;
  if (scene.version !== 2 || !validateSceneDocument({ ...scene, version: 1 })) return false;
  if (!Array.isArray(scene.joints) || scene.joints.length > 50) return false;
  const objects = new Set(scene.objects!.map((object) => object.id));
  const ids = new Set<string>();
  return scene.joints.every((candidate): candidate is SceneJoint => {
    if (!candidate || typeof candidate !== "object") return false;
    const joint = candidate as SceneJoint;
    if (typeof joint.id !== "string" || !joint.id || ids.has(joint.id)) return false;
    ids.add(joint.id);
    if (!["spring", "rope", "hinge"].includes(joint.type)) return false;
    if (typeof joint.objectA !== "string" || !objects.has(joint.objectA)) return false;
    if (joint.objectB !== null && (typeof joint.objectB !== "string" || !objects.has(joint.objectB))) return false;
    return vector(joint.anchorA) && vector(joint.anchorB)
      && Number.isFinite(joint.restLength) && joint.restLength > 0 && joint.restLength <= 1000
      && Number.isFinite(joint.stiffness) && joint.stiffness >= 0 && joint.stiffness <= 1_000_000
      && Number.isFinite(joint.damping) && joint.damping >= 0 && joint.damping <= 1_000_000;
  });
}

export function validateScene(value: unknown): value is SceneDocument | SceneDocumentV2 {
  return validateSceneDocument(value) || validateSceneDocumentV2(value);
}
