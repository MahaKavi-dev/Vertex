import type {
  ProjectileMotionConfig,
  ProjectileMotionExperiment,
  ExperimentResult,
  MeasurementResult,
  ValidationField,
  ValidationError,
  ValidationResult,
} from "../types/experiment";
import { projectileMotionMeasurements } from "../measurements/measurementDefinitions";

/**
 * M3 Validation Module
 *
 * Enforces the ideal projectile motion contract:
 * - Validates all configuration fields for type, range, and finiteness
 * - Rejects nonzero air resistance (V1 model constraint)
 * - Requires exact, complete measurement sets for results
 *
 * **Validation Rules:**
 * - mass: must be > 0 (positive)
 * - initialVelocity: must be ≥ 0 (non-negative)
 * - launchAngle: must be in [0, 90] degrees (inclusive)
 * - gravity: must be > 0 (positive, e.g., 9.81 m/s²)
 * - initialHeight: must be ≥ 0 (non-negative)
 * - airResistance: must be 0 (enforced for V1 model; future versions may allow drag)
 *
 * **Integration:**
 * - M1 (UI): Calls validation before enabling Run button
 * - M2 (Physics): Receives validated configuration for simulation
 * - M4 (Backend): Stores validated results
 */

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/**
 * Validate a projectile configuration against the ideal projectile motion contract.
 * Returns all validation errors found, not just the first one (comprehensive validation).
 *
 * @param config - Unvalidated input
 * @returns ValidationResult with errors array (empty if valid)
 */
export const validateProjectileMotionConfig = (
  config: unknown,
): ValidationResult => {
  const errors: ValidationError[] = [];

  if (typeof config !== "object" || config === null) {
    return {
      valid: false,
      errors: [
        {
          field: "$",
          message: "Configuration must be an object containing projectile fields.",
        },
      ],
    };
  }

  const candidate = config as Partial<Record<keyof ProjectileMotionConfig, unknown>>;

  if (!isFiniteNumber(candidate.mass) || candidate.mass <= 0) {
    errors.push({ field: "mass", message: "Mass must be greater than 0." });
  }
  if (!isFiniteNumber(candidate.initialVelocity) || candidate.initialVelocity < 0) {
    errors.push({
      field: "initialVelocity",
      message: "Initial velocity must be greater than or equal to 0.",
    });
  }
  if (!isFiniteNumber(candidate.launchAngle) || candidate.launchAngle < 0) {
    errors.push({
      field: "launchAngle",
      message: "Launch angle must be greater than or equal to 0.",
    });
  } else if (candidate.launchAngle > 90) {
    errors.push({
      field: "launchAngle",
      message: "Launch angle must be less than or equal to 90.",
    });
  }
  if (!isFiniteNumber(candidate.gravity) || candidate.gravity <= 0) {
    errors.push({ field: "gravity", message: "Gravity must be greater than 0." });
  }
  if (!isFiniteNumber(candidate.initialHeight) || candidate.initialHeight < 0) {
    errors.push({
      field: "initialHeight",
      message: "Initial height must be greater than or equal to 0.",
    });
  }
  if (!isFiniteNumber(candidate.airResistance) || candidate.airResistance < 0) {
    errors.push({
      field: "airResistance",
      message: "Air resistance must be greater than or equal to 0.",
    });
  }

  return { valid: errors.length === 0, errors };
};

/**
 * Type guard: check if unknown value is a valid ProjectileMotionConfig.
 * Useful for conditional logic in calculations.
 *
 * @param config - Unvalidated input
 * @returns true if config is valid, false otherwise
 */
export const isProjectileMotionConfig = (
  config: unknown,
): config is ProjectileMotionConfig => validateProjectileMotionConfig(config).valid;

/**
 * Result of creating an experiment from a configuration.
 * Contains the validated experiment or validation errors.
 */
export interface ProjectileMotionExperimentResult {
  valid: boolean;
  errors: ValidationError[];
  experiment?: ProjectileMotionExperiment;
}

/**
 * Create a clean experiment object from untrusted input.
 * Strips unknown fields and validates all projectile parameters.
 * Used by M1 form submission and M2 simulation initialization.
 *
 * @param config - Unvalidated user input (may have extra fields)
 * @returns Experiment with clean fields or validation errors
 */
export const createProjectileMotionExperiment = (
  config: unknown,
): ProjectileMotionExperimentResult => {
  const validation = validateProjectileMotionConfig(config);
  if (!validation.valid || typeof config !== "object" || config === null) {
    return validation;
  }

  const candidate = config as Partial<Record<keyof ProjectileMotionConfig, unknown>>;
  const experiment: ProjectileMotionExperiment = {
    experiment: "projectile_motion",
    version: "1.0",
    mass: candidate.mass as number,
    initialVelocity: candidate.initialVelocity as number,
    launchAngle: candidate.launchAngle as number,
    gravity: candidate.gravity as number,
    initialHeight: candidate.initialHeight as number,
    airResistance: candidate.airResistance as number,
  };

  return { valid: true, errors: [], experiment };
};

/**
 * Result of creating an experiment result (final storage object).
 * Contains the complete ExperimentResult or validation errors.
 */
export interface ExperimentResultFactoryResult {
  valid: boolean;
  errors: ValidationError[];
  result?: ExperimentResult;
}

const createValidationError = (field: ValidationField, message: string): ValidationError => ({
  field,
  message,
});

/**
 * Check if measurements are complete and valid for result storage.
 * Requires exactly four measurements with matching labels, units, and finite values.
 * Used by M4 to ensure database consistency.
 *
 * @param measurements - Array of measurement results to validate
 * @returns true if complete and valid, false otherwise
 */
const hasCompleteMeasurements = (measurements: readonly MeasurementResult[]): boolean => {
  if (measurements.length !== projectileMotionMeasurements.length) return false;
  if (new Set(measurements.map((measurement) => measurement.id)).size !== measurements.length) return false;

  return projectileMotionMeasurements.every((definition) => {
    const measurement = measurements.find((candidate) => candidate.id === definition.id);
    return measurement?.label === definition.label
      && measurement.unit === definition.unit
      && typeof measurement.value === "number"
      && Number.isFinite(measurement.value);
  });
};

/**
 * Create a storage-ready ExperimentResult from a validated experiment.
 * Enforces the V1 model constraint (airResistance must be 0).
 * Validates that measurement set is complete and finite.
 * Used by M2 after simulation completes to create final result for M4.
 *
 * **Contract Enforcement:**
 * - Input must be a valid ProjectileMotionExperiment
 * - airResistance must be exactly 0 (no drag allowed in V1)
 * - Measurements must be exactly the four defined standard measurements
 * - All measurement values must be finite numbers
 *
 * @param experiment - Validated experiment configuration
 * @param measurements - Calculated measurement results
 * @returns Complete result for M4 storage or validation errors
 */
export const createProjectileMotionResult = (
  experiment: ProjectileMotionExperiment,
  measurements: readonly MeasurementResult[],
): ExperimentResultFactoryResult => {
  const validation = validateProjectileMotionConfig(experiment);
  if (!validation.valid) return validation;
  if (experiment.airResistance !== 0) {
    return {
      valid: false,
      errors: [
        createValidationError(
          "airResistance",
          "The ideal projectile calculation requires zero air resistance.",
        ),
      ],
    };
  }
  if (!hasCompleteMeasurements(measurements)) {
    return {
      valid: false,
      errors: [
        createValidationError(
          "$",
          "Experiment results must contain one finite value for every defined measurement.",
        ),
      ],
    };
  }

  return {
    valid: true,
    errors: [],
    result: {
      experiment: "projectile_motion",
      version: "1.0",
      status: "completed",
      calculationModel: "ideal_projectile_no_air_resistance",
      configuration: {
        mass: experiment.mass,
        initialVelocity: experiment.initialVelocity,
        launchAngle: experiment.launchAngle,
        gravity: experiment.gravity,
        initialHeight: experiment.initialHeight,
        airResistance: experiment.airResistance,
      },
      measurements,
    },
  };
};
