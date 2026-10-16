import type { GenericMeasurementResult } from "./genericExperiment";

/**
 * **M3 Projectile Motion Configuration - V1 Frozen Contract**
 *
 * Defines the ideal projectile motion input parameters.
 * All fields are required and must pass strict validation.
 *
 * **Physical Meaning:**
 * - mass: Object mass (kg) — used for scaling, not in ideal trajectory
 * - initialVelocity: Launch speed (m/s)
 * - launchAngle: Launch direction (0-90 degrees)
 * - gravity: Gravitational acceleration (m/s²), typically 9.81
 * - initialHeight: Starting height above ground (meters)
 * - airResistance: Air drag coefficient (currently must be 0 for V1)
 */
export interface ProjectileMotionConfig {
  mass: number;
  initialVelocity: number;
  launchAngle: number;
  gravity: number;
  initialHeight: number;
  airResistance: number;
}

/**
 * **Validated Experiment**
 *
 * A clean, validated copy of ProjectileMotionConfig with metadata.
 * Includes experiment type and version for schema versioning.
 * Safe to pass to M2 simulation or M4 storage.
 */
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

/**
 * Standard measurement types for ideal projectile motion.
 * These four quantities uniquely characterize a projectile trajectory.
 */
export type ProjectileMeasurementId =
  | "maximum_height"
  | "maximum_range"
  | "flight_time"
  | "maximum_velocity";

/**
 * Raw numeric measurements (no labels/units).
 * Intermediate calculation result before storage.
 */
export interface ProjectileMotionMeasurements {
  maximum_height: number;
  maximum_range: number;
  flight_time: number;
  maximum_velocity: number;
}

/**
 * Measurement record with label and unit for M4 storage.
 * Combines numeric value with metadata for Supabase persistence.
 */
export interface MeasurementResult {
  id: ProjectileMeasurementId;
  label: string;
  value: number;
  unit: string;
}

/**
 * Experiment completion status.
 * Currently only "completed" is supported.
 * Future versions may add "running", "paused", "error" states.
 */
export type ExperimentStatus = "completed";

/**
 * **Final Result - M3/M4 Contract**
 *
 * Complete, validated, storage-ready experiment result.
 * Ready for M4 (Supabase) persistence.
 *
 * **Frozen Fields:**
 * - experiment: Always "projectile_motion" (experiment type)
 * - version: Always "1.0" (configuration version)
 * - status: Always "completed" (experiment execution status)
 * - calculationModel: Always "ideal_projectile_no_air_resistance" (physics model)
 * - configuration: The validated input configuration
 * - measurements: Exactly four standard measurements with values
 *
 * **M2-M3-M4 Workflow:**
 * 1. M1 gathers user input (form)
 * 2. M3 validates and creates ProjectileMotionExperiment
 * 3. M2 receives experiment and runs simulation
 * 4. M3 computes ideal results (ground truth)
 * 5. M3/M4 compares M2 simulation vs M3 analytical results
 * 6. M4 stores final ExperimentResult in Supabase
 */
export interface ProjectileMotionResultContract {
  /** Allows the frozen result object to cross the M4 JSON persistence boundary. */
  [key: string]: unknown;
  experiment: "projectile_motion";
  version: "1.0";
  status: ExperimentStatus;
  calculationModel: "ideal_projectile_no_air_resistance";
  configuration: ProjectileMotionConfig;
  measurements: readonly MeasurementResult[];
}

export type RequiredM3ExperimentId =
  | "horizontal_projectile"
  | "angled_projectile"
  | "vertical_throw"
  | "elevated_projectile"
  | "falling_object"
  | "constant_force"
  | "different_masses"
  | "opposing_forces"
  | "frictionless_incline"
  | "incline_with_friction"
  | "critical_angle";

export interface AnalyticalExperimentResult {
  [key: string]: unknown;
  experiment: RequiredM3ExperimentId;
  version: "1.0";
  status: ExperimentStatus;
  calculationModel: string;
  configuration: Readonly<Record<string, number | boolean>>;
  measurements: readonly GenericMeasurementResult[];
}

/** Shared persistence shape; the projectile-motion V1 payload remains unchanged. */
export type ExperimentResult = ProjectileMotionResultContract | AnalyticalExperimentResult;

/**
 * Validation error field identifier.
 * Either a specific config field name or "$" for root-level errors.
 */
export type ValidationField = keyof ProjectileMotionConfig | "$";

/**
 * Single validation error.
 * field: Which field failed (or "$" for whole-object errors)
 * message: Human-readable error description
 */
export interface ValidationError {
  field: ValidationField;
  message: string;
}

/**
 * Validation result with all errors found.
 * valid: true only if errors array is empty.
 * Comprehensive validation reports all failures, not just the first.
 */
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

/**
 * Measurement definition (label and unit info).
 * Paired with numeric values to form complete MeasurementResult.
 */
export interface MeasurementDefinition {
  id: ProjectileMeasurementId;
  label: string;
  unit: string;
}
