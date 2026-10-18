import Ajv from "ajv";
import sceneSchema from "../schemas/scene.schema.json";
import type { SceneDocument } from "../types/scene";

const validateWithSchema = new Ajv({ allErrors: true }).compile(sceneSchema);

export interface SceneValidationResult {
  valid: boolean;
  errors: string[];
}

/** Validates a complete, version 1 sandbox scene before runtime use or storage. */
export function validateSceneDocument(value: unknown): SceneValidationResult {
  if (!validateWithSchema(value)) {
    return {
      valid: false,
      errors: (validateWithSchema.errors ?? []).map(({ instancePath, message }) =>
        `${instancePath || "$"} ${message ?? "is invalid"}`),
    };
  }

  const scene = value as unknown as SceneDocument;
  const ids = scene.objects.map(({ id }) => id);
  if (new Set(ids).size !== ids.length) {
    return { valid: false, errors: ["Scene object IDs must be unique."] };
  }

  return { valid: true, errors: [] };
}

export function isSceneDocument(value: unknown): value is SceneDocument {
  return validateSceneDocument(value).valid;
}
