import type { ProjectileMotionMeasurements } from "./experiment";

/**
 * **Comparison Between Analytical and Simulation Results**
 *
 * Measures how well the M2 simulation matches the M3 ideal analytical model.
 * Used for validation and quality assessment.
 *
 * **Differences:**
 * - Absolute difference: |analytical - simulation|
 * - Relative difference: |analytical - simulation| / analytical × 100%
 *
 * **Tolerance:**
 * - Acceptable threshold for pass/fail determination
 * - Set based on physics simulation accuracy expectations
 */
export interface MeasurementComparison {
  /** Measurement ID (e.g., "maximum_height") */
  measurementId: "maximum_height" | "maximum_range" | "flight_time" | "maximum_velocity";

  /** Analytical result (ground truth from M3 calculations) */
  analyticalValue: number;

  /** Simulation result (from M2 snapshots) */
  simulationValue: number;

  /** Absolute difference: |analytical - simulation| */
  absoluteDifference: number;

  /** Relative difference as percentage: |diff| / analytical × 100% */
  relativeDifference: number;

  /** Acceptable threshold for comparison (e.g., 5%) */
  tolerance: number;

  /** True if relativeDifference ≤ tolerance */
  pass: boolean;

  /** Optional: Reason for failure if pass=false */
  reason?: string;
}

/**
 * **Complete Comparison Report**
 *
 * Contains comparisons for all four measurements and summary statistics.
 * Used by M3/M4 for result validation and M1 for displaying accuracy.
 */
export interface ComparisonReport {
  /** Individual measurement comparisons */
  measurements: MeasurementComparison[];

  /** Timestamp of comparison */
  comparedAt: string; // ISO 8601

  /** Configuration used for analytical calculation */
  configuration: {
    mass: number;
    initialVelocity: number;
    launchAngle: number;
    gravity: number;
    initialHeight: number;
    airResistance: number;
  };

  /** Summary: number of measurements passing */
  passCount: number;

  /** Summary: number of measurements failing */
  failCount: number;

  /** Overall result: all measurements pass */
  overallPass: boolean;

  /** Average relative difference across all measurements */
  averageRelativeDifference: number;

  /** Maximum relative difference across all measurements */
  maxRelativeDifference: number;

  /** Optional: Notes or warnings about the comparison */
  notes?: string;
}

/**
 * **Reproducibility Metadata**
 *
 * Captures information needed to reproduce an experiment result.
 * Used for audit trail and re-running analysis on same configuration.
 */
export interface ExperimentMetadata {
  /** Upstream run ID, included only when M1/M2 supplies one. */
  runId?: string;

  /** Upstream run timestamp, included only when supplied. */
  timestamp?: string;

  /** Configuration that was used */
  configuration: {
    mass: number;
    initialVelocity: number;
    launchAngle: number;
    gravity: number;
    initialHeight: number;
    airResistance: number;
  };

  /** Information about the simulation run */
  simulationInfo: {
    /** Total simulation time in seconds */
    duration: number;

    /** Number of snapshots captured */
    snapshotCount: number;

    /** Fixed time step used by physics engine in seconds */
    fixedTimeStep?: number;
  };

  /** Analytical measurements (M3 ground truth) */
  analyticalMeasurements: ProjectileMotionMeasurements;

  /** Comparison results */
  comparison?: ComparisonReport;

  /** Optional: Notes about the run */
  notes?: string;
}
