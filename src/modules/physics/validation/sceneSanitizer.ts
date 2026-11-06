import type { SceneDocument, SceneDocumentV2, SceneObject, SceneJoint } from "../types/scene";
import { validateScene, validateSceneDocumentV2 } from "./sceneV2Validator";
import { validateSceneDocument } from "./sceneValidator";

export type SanitizedSceneResult = { scene: SceneDocument | SceneDocumentV2 } | { error: string };

const finite = (value: unknown, fallback: number) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
const vector = (value: unknown): [number, number, number] | null => Array.isArray(value) && value.length === 3 && value.every((n) => typeof n === "number" && Number.isFinite(n)) ? value as [number, number, number] : null;

export function sanitizeScene(input: unknown): SanitizedSceneResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { error: "Scene must be an object." };
  const raw = input as Record<string, unknown>;
  if (raw.version !== 1 && raw.version !== 2) return { error: "Unsupported scene version." };
  if (!Array.isArray(raw.objects) || raw.objects.length > 50) return { error: "Scene must contain at most 50 objects." };
  const objects: SceneObject[] = raw.objects.map((item) => {
    const o = item as Record<string, unknown>;
    return { id: o.id, type: o.type, position: vector(o.position), rotation: vector(o.rotation), size: vector(o.size), mass: finite(o.mass, 1), isStatic: o.isStatic, friction: finite(o.friction, 0), restitution: finite(o.restitution, 0), initialVelocity: vector(o.initialVelocity), color: o.color } as unknown as SceneObject;
  });
  const base = { version: raw.version, gravity: finite(raw.gravity, 9.81), objects };
  if (raw.version === 1) {
    const scene = { ...base, version: 1 as const };
    return validateSceneDocument(scene) ? { scene } : { error: "Invalid scene object or numeric range." };
  }
  if (!Array.isArray(raw.joints) || raw.joints.length > 50) return { error: "Scene must contain at most 50 joints." };
  const joints: SceneJoint[] = raw.joints.map((item) => { const j = item as Record<string, unknown>; return { id: j.id, type: j.type, objectA: j.objectA, objectB: j.objectB, anchorA: vector(j.anchorA), anchorB: vector(j.anchorB), restLength: finite(j.restLength, 1), stiffness: finite(j.stiffness, 0), damping: finite(j.damping, 0) } as unknown as SceneJoint; });
  const scene = { ...base, version: 2 as const, joints };
  return validateSceneDocumentV2(scene) && validateScene(scene) ? { scene } : { error: "Invalid scene object, joint, or numeric range." };
}
