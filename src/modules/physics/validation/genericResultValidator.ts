import Ajv from "ajv";
import experimentResultSchema from "../schemas/experimentResult.schema.json";
import { calculateAnalyticalResults } from "../calculations/analyticalEngine";
import {
  getSchemaForExperiment,
  hasExperimentConfigSchema,
} from "../../experiments/experimentConfigSchemas";
import type {
  AnalyticalExperimentResult,
  ExperimentResult,
  RequiredM3ExperimentId,
} from "../types/experiment";
import { validateGenericExperimentConfig } from "./genericValidator";

const calculationModels: Record<RequiredM3ExperimentId, string> = {
  horizontal_projectile: "ideal_projectile_no_air_resistance",
  angled_projectile: "ideal_projectile_no_air_resistance",
  vertical_throw: "ideal_projectile_no_air_resistance",
  elevated_projectile: "ideal_projectile_no_air_resistance",
  falling_object: "ideal_free_fall",
  constant_force: "constant_net_force",
  different_masses: "ideal_free_fall_mass_comparison",
  opposing_forces: "constant_opposing_forces",
  frictionless_incline: "frictionless_incline",
  incline_with_friction: "kinetic_friction_incline",
  critical_angle: "ideal_static_friction_threshold",
};

const requiredExperimentIds = new Set(Object.keys(calculationModels));
const validateJsonResult = new Ajv({ allErrors: true }).compile(experimentResultSchema);

export interface ExperimentResultValidationError {
  field: string;
  message: string;
}

export interface GenericExperimentResultFactoryResult {
  valid: boolean;
  errors: ExperimentResultValidationError[];
  result?: AnalyticalExperimentResult;
}

const approximatelyEqual = (actual: number, expected: number): boolean =>
  Math.abs(actual - expected) <= Math.max(1e-12, Math.abs(expected) * 1e-12);

/** Validates the shared JSON envelope, experiment-specific config, and measurement set. */
export function validateExperimentResult(value: unknown): value is ExperimentResult {
  if (!validateJsonResult(value) || typeof value !== "object" || value === null) return false;

  const result = value as Record<string, unknown>;
  const experimentId = result.experiment;
  if (typeof experimentId !== "string" || !hasExperimentConfigSchema(experimentId)) return false;

  const validation = validateGenericExperimentConfig(experimentId, result.configuration);
  if (!validation.valid) return false;

  const expected = calculateAnalyticalResults(
    experimentId,
    result.configuration as Record<string, unknown>,
  );
  if (!Array.isArray(result.measurements) || result.measurements.length !== expected.length) return false;

  const measurements = result.measurements as Record<string, unknown>[];
  if (new Set(measurements.map((measurement) => measurement.id)).size !== measurements.length) return false;

  return expected.every((definition) => {
    const measurement = measurements.find((candidate) => candidate.id === definition.id);
    return measurement !== undefined
      && measurement.label === definition.label
      && measurement.unit === definition.unit
      && typeof measurement.value === "number"
      && Number.isFinite(measurement.value)
      && approximatelyEqual(measurement.value, definition.value);
  });
}

/** Builds analytical ground-truth results; simulation measurements remain separate for comparison. */
export function createGenericExperimentResult(
  experimentId: string,
  config: unknown,
): GenericExperimentResultFactoryResult {
  if (!requiredExperimentIds.has(experimentId)) {
    return {
      valid: false,
      errors: [{ field: "experiment", message: `Unsupported M3 experiment: ${experimentId}.` }],
    };
  }

  const validation = validateGenericExperimentConfig(experimentId, config);
  if (!validation.valid || typeof config !== "object" || config === null || Array.isArray(config)) {
    return {
      valid: false,
      errors: validation.errors.map(({ field, message }) => ({ field: String(field), message })),
    };
  }

  const schema = getSchemaForExperiment(experimentId);
  const configuration = Object.fromEntries(
    schema.fields.map((field) => [field.name, (config as Record<string, number | boolean>)[field.name]]),
  );
  const measurements = calculateAnalyticalResults(experimentId, configuration);
  if (measurements.length === 0 || measurements.some(({ value }) => !Number.isFinite(value))) {
    return {
      valid: false,
      errors: [{ field: "measurements", message: "Analytical measurements must be complete and finite." }],
    };
  }

  const result: AnalyticalExperimentResult = {
    experiment: experimentId as RequiredM3ExperimentId,
    version: "1.0",
    status: "completed",
    calculationModel: calculationModels[experimentId as RequiredM3ExperimentId],
    configuration,
    measurements: measurements.map(({ id, label, value, unit }) => ({ id, label, value, unit })),
  };

  if (!validateExperimentResult(result)) {
    return {
      valid: false,
      errors: [{ field: "$", message: "The generated result does not satisfy the ExperimentResult contract." }],
    };
  }

  return { valid: true, errors: [], result };
}
