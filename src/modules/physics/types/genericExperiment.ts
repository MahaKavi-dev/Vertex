/**
 * **Generic Experiment Architecture (Day 5 Stretch Task)**
 *
 * Defines reusable contracts for any physics experiment.
 * Supports Projectile Motion, Inclined Plane, and future experiments
 * without duplicating measurement/validation logic.
 *
 * Generic Design:
 * Experiment Type → Configuration → Simulation Data → Measurements → Result
 */

import type { ProjectileMotionConfig } from "./experiment";
import type { ExperimentMetadata } from "./comparison";

/**
 * A measured value from experiment or simulation.
 * Generic format usable by any experiment type.
 *
 * Can include metadata about when/where measurement was obtained.
 */
export interface GenericMeasurementResult<TId extends string = string> {
  id: TId;
  label: string;
  value: number;
  unit: string;
  /** Optional: When this measurement occurred (seconds) */
  occurredAt?: number;
  /** Optional: Which snapshot/index provided this value */
  snapshotIndex?: number;
}

/**
 * Experiment Lifecycle Status (Generic)
 *
 * Expanded version of ExperimentStatus for generic experiments.
 * ProjectileMotion uses "completed" only, but generic experiments may have other states.
 */
export type GenericExperimentStatus = "completed" | "pending" | "running" | "error";

/**
 * Experiment Type Registry
 *
 * Defines what experiment types are available.
 * Extensible for future experiments.
 */
export type ExperimentType =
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
  | "critical_angle"
  | "work_done"
  | "potential_to_kinetic"
  | "spring_potential"
  | "elastic_collision"
  | "inelastic_collision"
  | "ball_vs_wall"
  | "uniform_circular_motion"
  | "rotational_motion"
  | "torque_and_balance"
  | "lever_experiment"
  | "spring_mass_oscillator"
  | "simple_pendulum"
  | "damped_oscillation"
  | "wave_motion"
  // Legacy/Alias identifiers
  | "projectile_motion"
  | "inclined_plane";

/**
 * **Generic Experiment Contract**
 *
 * Defines the structure any experiment must follow:
 * - Type identifier
 * - Version for schema evolution
 * - Configuration (experiment-specific)
 * - Measurements (extracted or calculated)
 * - Metadata (reproducibility, timing, etc.)
 *
 * **Design Pattern:**
 * ```
 * interface ConcreteExperimentResult extends GenericExperimentResult<
 *   "projectile_motion",
 *   ProjectileMotionConfig,
 *   ProjectileMeasurementId
 * > { ... }
 * ```
 */
export interface GenericExperimentResult<
  TExperimentType extends ExperimentType = ExperimentType,
  TConfig = Record<string, unknown>,
  TMeasurementId extends string = string,
> {
  /** Experiment type identifier */
  experiment: TExperimentType;

  /** Schema version for future compatibility */
  version: string;

  /** Completion status */
  status: GenericExperimentStatus;

  /** The configuration that was used */
  configuration: TConfig;

  /** All measurements extracted or calculated */
  measurements: GenericMeasurementResult<TMeasurementId>[];

  /** Optional: Model/method used for calculations */
  calculationModel?: string;

  /** Optional: Reproducibility metadata */
  metadata?: ExperimentMetadata;

  /** Optional: Comparison with analytical model */
  comparison?: ComparisonData;
}

/**
 * Comparison Data (Optional)
 *
 * If an experiment compares simulation with analytical results,
 * store the comparison data here.
 *
 * Allows M4 to store and M1 to display accuracy metrics.
 */
export interface ComparisonData {
  /** Model used for comparison (e.g., "ideal_projectile_no_air_resistance") */
  model: string;

  /** Tolerance threshold used (e.g., 0.05 for 5%) */
  tolerance: number;

  /** Per-measurement comparison results */
  measurements: {
    id: string;
    analyticalValue: number;
    simulationValue: number;
    absoluteDifference: number;
    relativeDifference: number;
    pass: boolean;
  }[];

  /** Overall pass/fail */
  overallPass: boolean;

  /** Summary statistics */
  summaryStats?: {
    averageDifference: number;
    maxDifference: number;
    passCount: number;
    failCount: number;
  };
}

/**
 * **Experiment Type Definitions**
 *
 * Concrete implementations for each supported experiment type.
 * New experiments should follow this pattern.
 */

/**
 * Projectile Motion Experiment (implemented, currently frozen)
 * @see projectileMotion.ts for full implementation
 */
export type ProjectileMotionResult = GenericExperimentResult<
  "projectile_motion",
  ProjectileMotionConfig,
  "maximum_height" | "maximum_range" | "flight_time" | "maximum_velocity"
>;

/**
 * Inclined Plane Experiment (interface only, for future implementation)
 *
 * Placeholder for future inclined plane physics experiment.
 * Would measure: acceleration, final velocity, time to bottom, distance traveled.
 */
export type InclinedPlaneResult = GenericExperimentResult<
  "inclined_plane",
  InclinedPlaneConfig,
  "acceleration" | "final_velocity" | "time_to_bottom" | "distance_traveled"
>;

/**
 * Inclined Plane Configuration (Placeholder)
 *
 * For future implementation. Would include:
 * - Mass of object
 * - Angle of incline (degrees)
 * - Length of incline (meters)
 * - Coefficient of friction
 * - Gravity
 */
export interface InclinedPlaneConfig {
  mass: number;
  angle: number;
  length: number;
  friction: number;
  gravity: number;
}
