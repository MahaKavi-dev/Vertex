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

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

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

export const isProjectileMotionConfig = (
  config: unknown,
): config is ProjectileMotionConfig => validateProjectileMotionConfig(config).valid;

export interface ProjectileMotionExperimentResult {
  valid: boolean;
  errors: ValidationError[];
  experiment?: ProjectileMotionExperiment;
}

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

export interface ExperimentResultFactoryResult {
  valid: boolean;
  errors: ValidationError[];
  result?: ExperimentResult;
}

const createValidationError = (field: ValidationField, message: string): ValidationError => ({
  field,
  message,
});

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
