import type { ValidationError, ValidationResult } from "../types/experiment";
import { getSchemaForExperiment, hasExperimentConfigSchema } from "../../experiments/experimentConfigSchemas";

const isFiniteNumber = (val: unknown): val is number =>
  typeof val === "number" && Number.isFinite(val);

export function validateGenericExperimentConfig(
  experimentId: string,
  config: unknown,
): ValidationResult {
  const errors: ValidationError[] = [];

  if (typeof config !== "object" || config === null) {
    return {
      valid: false,
      errors: [
        {
          field: "$",
          message: "Configuration must be an object.",
        },
      ],
    };
  }

  if (!hasExperimentConfigSchema(experimentId)) {
    return {
      valid: false,
      errors: [{ field: "$", message: `Unsupported experiment configuration: ${experimentId}.` }],
    };
  }

  const schema = getSchemaForExperiment(experimentId);
  const candidate = config as Record<string, unknown>;

  for (const fieldDef of schema.fields) {
    const val = candidate[fieldDef.name];

    if (fieldDef.type === "number") {
      if (!isFiniteNumber(val)) {
        errors.push({
          field: fieldDef.name as never,
          message: `${fieldDef.label} must be a finite number.`,
        });
        continue;
      }

      if (fieldDef.min !== undefined && val < fieldDef.min) {
        errors.push({
          field: fieldDef.name as never,
          message: `${fieldDef.label} must be at least ${fieldDef.min}.`,
        });
      }

      if (fieldDef.max !== undefined && val > fieldDef.max) {
        errors.push({
          field: fieldDef.name as never,
          message: `${fieldDef.label} must be at most ${fieldDef.max}.`,
        });
      }
    } else if (fieldDef.type === "boolean") {
      if (typeof val !== "boolean") {
        errors.push({
          field: fieldDef.name as never,
          message: `${fieldDef.label} must be a boolean value.`,
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
