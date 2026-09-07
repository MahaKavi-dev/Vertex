export interface ProjectileMotionConfig {
  mass: number;
  initialVelocity: number;
  launchAngle: number;
  gravity: number;
  initialHeight: number;
  airResistance: number;
}

export interface ProjectileMotionExperiment {
  experiment: "projectile_motion";
  version: "1.0";
  mass: number;
  initialVelocity: number;
  launchAngle: number;
  gravity: number;
  initialHeight: number;
  airResistance: number;
}

export type ProjectileMeasurementId =
  | "maximum_height"
  | "maximum_range"
  | "flight_time"
  | "maximum_velocity";

export interface ProjectileMotionMeasurements {
  maximum_height: number;
  maximum_range: number;
  flight_time: number;
  maximum_velocity: number;
}

export interface MeasurementResult {
  id: ProjectileMeasurementId;
  label: string;
  value: number;
  unit: string;
}

export type ExperimentStatus = "completed";

export interface ExperimentResult {
  experiment: "projectile_motion";
  version: "1.0";
  status: ExperimentStatus;
  calculationModel: "ideal_projectile_no_air_resistance";
  configuration: ProjectileMotionConfig;
  measurements: readonly MeasurementResult[];
}

export type ValidationField = keyof ProjectileMotionConfig | "$";

export interface ValidationError {
  field: ValidationField;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export interface MeasurementDefinition {
  id: ProjectileMeasurementId;
  label: string;
  unit: string;
}
