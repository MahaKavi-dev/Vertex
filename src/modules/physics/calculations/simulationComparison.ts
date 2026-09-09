import type {
  MeasurementComparison,
  ComparisonReport,
} from "../types/comparison";
import type { ProjectileMotionConfig, ProjectileMotionMeasurements } from "../types/experiment";
import type { SimulationMeasurement } from "../types/timeSeries";

/**
 * M3 Simulation Comparison Module
 *
 * Compares M3 analytical results (ground truth) with M2 simulation results.
 * Measures how well the simulation matches ideal physics.
 *
 * **Tolerance Selection:**
 * - Physics simulations typically have 1-10% error depending on:
 *   - Simulation timestep (finer = more accurate)
 *   - Collision detection accuracy
 *   - Floating-point precision
 * - We use 5% default as reasonable for Rapier physics engine
 *   with typical timestep (1/60 second)
 * - Can be adjusted per experiment if needed
 */

/**
 * Default tolerance for simulation vs analytical comparison.
 * Physics simulation typically achieves 1-10% accuracy.
 * 5% is a reasonable threshold for Rapier with standard timestep.
 */
export const DEFAULT_COMPARISON_TOLERANCE = 0.05; // 5%

/**
 * Compare a single measurement.
 * Calculates absolute and relative differences.
 *
 * @param measurementId - Which measurement to compare
 * @param analyticalValue - Ground truth value from M3
 * @param simulationValue - Measured value from M2 simulation
 * @param tolerance - Acceptable relative difference (e.g., 0.05 for 5%)
 * @returns Comparison result with pass/fail status
 */
export const compareMeasurement = (
  measurementId: "maximum_height" | "maximum_range" | "flight_time" | "maximum_velocity",
  analyticalValue: number,
  simulationValue: number,
  tolerance: number = DEFAULT_COMPARISON_TOLERANCE,
): MeasurementComparison => {
  if (!Number.isFinite(analyticalValue) || !Number.isFinite(simulationValue)) {
    return {
      measurementId,
      analyticalValue,
      simulationValue,
      absoluteDifference: NaN,
      relativeDifference: NaN,
      tolerance,
      pass: false,
      reason: "Invalid measurement values (NaN or Infinity)",
    };
  }

  const absoluteDifference = Math.abs(analyticalValue - simulationValue);
  const relativeDifference = analyticalValue !== 0
    ? Math.abs(analyticalValue - simulationValue) / Math.abs(analyticalValue)
    : (analyticalValue === simulationValue ? 0 : 1);

  const pass = relativeDifference <= tolerance;

  return {
    measurementId,
    analyticalValue,
    simulationValue,
    absoluteDifference,
    relativeDifference: relativeDifference * 100, // Convert to percentage
    tolerance: tolerance * 100,
    pass,
    reason: pass ? undefined : `${(relativeDifference * 100).toFixed(2)}% difference exceeds ${(tolerance * 100).toFixed(1)}% tolerance`,
  };
};

/**
 * Generate complete comparison report between analytical and simulation results.
 *
 * @param config - Configuration used for both analytical and simulation
 * @param analyticalMeasurements - M3 analytical ground truth
 * @param simulationMeasurements - M2 simulation measurements
 * @param tolerance - Acceptable relative difference (default 5%)
 * @returns Complete comparison report with summary
 */
export const generateComparisonReport = (
  config: ProjectileMotionConfig,
  analyticalMeasurements: ProjectileMotionMeasurements,
  simulationMeasurements: SimulationMeasurement[],
  tolerance: number = DEFAULT_COMPARISON_TOLERANCE,
): ComparisonReport => {
  // Map simulation measurements by ID for easy lookup
  const simByID = new Map(simulationMeasurements.map((m) => [m.id, m]));

  // Compare each measurement
  const measurements: MeasurementComparison[] = [
    compareMeasurement(
      "maximum_height",
      analyticalMeasurements.maximum_height,
      simByID.get("maximum_height")?.value ?? 0,
      tolerance,
    ),
    compareMeasurement(
      "maximum_range",
      analyticalMeasurements.maximum_range,
      simByID.get("maximum_range")?.value ?? 0,
      tolerance,
    ),
    compareMeasurement(
      "flight_time",
      analyticalMeasurements.flight_time,
      simByID.get("flight_time")?.value ?? 0,
      tolerance,
    ),
    compareMeasurement(
      "maximum_velocity",
      analyticalMeasurements.maximum_velocity,
      simByID.get("maximum_velocity")?.value ?? 0,
      tolerance,
    ),
  ];

  const passCount = measurements.filter((m) => m.pass).length;
  const failCount = measurements.filter((m) => !m.pass).length;
  const overallPass = failCount === 0;

  // Calculate summary statistics
  const relativeDifferences = measurements
    .filter((m) => Number.isFinite(m.relativeDifference))
    .map((m) => m.relativeDifference);

  const averageRelativeDifference =
    relativeDifferences.length > 0 ? relativeDifferences.reduce((a, b) => a + b) / relativeDifferences.length : 0;

  const maxRelativeDifference = relativeDifferences.length > 0 ? Math.max(...relativeDifferences) : 0;

  return {
    measurements,
    comparedAt: new Date().toISOString(),
    configuration: config,
    passCount,
    failCount,
    overallPass,
    averageRelativeDifference,
    maxRelativeDifference,
    notes: overallPass
      ? `All measurements within ${(tolerance * 100).toFixed(1)}% tolerance`
      : `${failCount} measurement(s) exceeded tolerance`,
  };
};

/**
 * Quick comparison: check if simulation matches analytical within tolerance.
 * Returns true if all measurements pass.
 *
 * @param config - Configuration used for both analytical and simulation
 * @param analyticalMeasurements - M3 analytical ground truth
 * @param simulationMeasurements - M2 simulation measurements
 * @param tolerance - Acceptable relative difference (default 5%)
 * @returns true if overall pass, false if any measurement fails
 */
export const simulationMatchesAnalytical = (
  config: ProjectileMotionConfig,
  analyticalMeasurements: ProjectileMotionMeasurements,
  simulationMeasurements: SimulationMeasurement[],
  tolerance: number = DEFAULT_COMPARISON_TOLERANCE,
): boolean => {
  const report = generateComparisonReport(config, analyticalMeasurements, simulationMeasurements, tolerance);
  return report.overallPass;
};
