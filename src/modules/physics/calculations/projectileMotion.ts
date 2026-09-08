import type {
  ExperimentResult,
  ProjectileMotionConfig,
  ProjectileMotionMeasurements,
} from "../types/experiment";
import { projectileMotionMeasurements } from "../measurements/measurementDefinitions";
import { isProjectileMotionConfig } from "../validation/experimentValidator";

/**
 * M3 Projectile Motion Calculation Module
 *
 * **Model:** Ideal projectile motion (constant gravity, zero air resistance)
 *
 * **Assumptions:**
 * - Constant gravitational acceleration (e.g., 9.81 m/s² on Earth)
 * - Zero air resistance (no drag, no lift)
 * - Launch from a 2D plane (no wind or 3D effects)
 * - Launch angle: 0° to 90° (inclusive)
 * - No spin or Magnus effects
 * - SI units: meters, seconds, m/s, m/s²
 *
 * **Validity Constraints:**
 * - mass > 0
 * - initialVelocity ≥ 0
 * - launchAngle ∈ [0°, 90°]
 * - gravity > 0
 * - initialHeight ≥ 0
 * - airResistance = 0 (enforced by result factory)
 *
 * **Integration:**
 * - M2 (Physics Engine): Provides simulation state snapshots from Rapier
 * - M3 (This module): Computes ideal analytical results for comparison/validation
 * - M4 (Backend): Stores ExperimentResult JSON in Supabase
 */

const degreesToRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/**
 * Calculate total flight time until projectile lands.
 * Uses quadratic equation for vertical motion: h(t) = h₀ + v₀sin(θ)t - ½gt²
 * Solves for t when h(t) = 0
 *
 * @param config - Validated projectile configuration
 * @returns Flight time in seconds (always ≥ 0)
 */
export const calculateFlightTime = (config: ProjectileMotionConfig): number => {
  const verticalVelocity = config.initialVelocity * Math.sin(degreesToRadians(config.launchAngle));
  return (verticalVelocity + Math.sqrt(verticalVelocity ** 2 + 2 * config.gravity * config.initialHeight)) / config.gravity;
};

/**
 * Calculate maximum height reached above the launch point.
 * Peak occurs when vertical velocity = 0
 * Formula: h_max = h₀ + (v₀sin(θ))² / (2g)
 *
 * @param config - Validated projectile configuration
 * @returns Maximum height in meters (always ≥ initialHeight)
 */
export const calculateMaximumHeight = (config: ProjectileMotionConfig): number => {
  const verticalVelocity = config.initialVelocity * Math.sin(degreesToRadians(config.launchAngle));
  return config.initialHeight + verticalVelocity ** 2 / (2 * config.gravity);
};

/**
 * Calculate horizontal distance traveled until landing.
 * Formula: x = (v₀cos(θ)) × t_flight
 *
 * @param config - Validated projectile configuration
 * @returns Horizontal range in meters (always ≥ 0)
 */
export const calculateHorizontalRange = (config: ProjectileMotionConfig): number => {
  const horizontalVelocity = config.initialVelocity * Math.cos(degreesToRadians(config.launchAngle));
  return horizontalVelocity * calculateFlightTime(config);
};

/**
 * Calculate the maximum speed during flight.
 * In ideal projectile motion with zero air resistance, speed is maximum at either:
 * - Launch (if launched from height and descending)
 * - Impact (if launched from ground or falling from height)
 * Formula: v_impact = √[(v₀cos(θ))² + (v₀sin(θ))² + 2g·h₀]
 *
 * @param config - Validated projectile configuration
 * @returns Maximum velocity magnitude in m/s (always ≥ initialVelocity)
 */
export const calculateMaximumVelocity = (config: ProjectileMotionConfig): number => {
  const angle = degreesToRadians(config.launchAngle);
  const verticalVelocity = config.initialVelocity * Math.sin(angle);
  const horizontalVelocity = config.initialVelocity * Math.cos(angle);
  const impactVelocity = Math.sqrt(
    horizontalVelocity ** 2 + verticalVelocity ** 2 + 2 * config.gravity * config.initialHeight,
  );
  return Math.max(config.initialVelocity, impactVelocity);
};

/**
 * Compute all four standard projectile measurements.
 * Used for quick numeric calculations without validation.
 *
 * @param config - Validated projectile configuration
 * @returns Object with all four measurements
 */
export const calculateProjectileMeasurements = (
  config: ProjectileMotionConfig,
): ProjectileMotionMeasurements => ({
  maximum_height: calculateMaximumHeight(config),
  maximum_range: calculateHorizontalRange(config),
  flight_time: calculateFlightTime(config),
  maximum_velocity: calculateMaximumVelocity(config),
});

/**
 * Compute measurement results with labels and units for M4 storage.
 * Maps numeric values to MeasurementResult schema for Supabase persistence.
 *
 * @param config - Validated projectile configuration
 * @returns Array of measurement records ready for ExperimentResult
 */
export const calculateMeasurementResults = (
  config: ProjectileMotionConfig,
) => projectileMotionMeasurements.map((definition) => ({
  ...definition,
  value: calculateProjectileMeasurements(config)[definition.id],
}));

/**
 * Build a complete, validated ExperimentResult for M4 storage.
 * Returns undefined if configuration is invalid or uses nonzero air resistance.
 *
 * **M2-M3 Contract:**
 * - M2 provides Rapier simulation snapshots (position, velocity, time)
 * - M3 computes ideal analytical results from the configuration
 * - Results are compared for validation and stored as ground truth
 *
 * @param experiment - Experiment configuration to compute
 * @returns Complete ExperimentResult or undefined if invalid
 */
export const calculateProjectileResult = (
  experiment: ExperimentResult["configuration"] & {
    experiment?: "projectile_motion";
    version?: "1.0";
  },
): ExperimentResult | undefined => {
  if (!isProjectileMotionConfig(experiment) || experiment.airResistance !== 0) return undefined;

  return {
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
    measurements: calculateMeasurementResults(experiment),
  };
};

/**
 * Safe entry point: validate config and compute measurements, or return undefined.
 * Used for quick lookups without throwing errors.
 *
 * @param config - Unvalidated configuration
 * @returns Measurements if valid, undefined otherwise
 */
export const calculateMeasurementsForConfig = (
  config: unknown,
): ProjectileMotionMeasurements | undefined =>
  isProjectileMotionConfig(config)
    ? calculateProjectileMeasurements(config)
    : undefined;