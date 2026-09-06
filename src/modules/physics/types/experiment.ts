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

export interface ValidationError {
  field: keyof ProjectileMotionConfig;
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
