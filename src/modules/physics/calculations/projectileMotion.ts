import type {
  ProjectileMotionConfig,
  ProjectileMotionMeasurements,
} from "../types/experiment";
import { isProjectileMotionConfig } from "../validation/experimentValidator";

const degreesToRadians = (degrees: number): number => (degrees * Math.PI) / 180;

export const calculateFlightTime = (config: ProjectileMotionConfig): number => {
  const verticalVelocity = config.initialVelocity * Math.sin(degreesToRadians(config.launchAngle));
  return (verticalVelocity + Math.sqrt(verticalVelocity ** 2 + 2 * config.gravity * config.initialHeight)) / config.gravity;
};

export const calculateMaximumHeight = (config: ProjectileMotionConfig): number => {
  const verticalVelocity = config.initialVelocity * Math.sin(degreesToRadians(config.launchAngle));
  return config.initialHeight + verticalVelocity ** 2 / (2 * config.gravity);
};

export const calculateHorizontalRange = (config: ProjectileMotionConfig): number => {
  const horizontalVelocity = config.initialVelocity * Math.cos(degreesToRadians(config.launchAngle));
  return horizontalVelocity * calculateFlightTime(config);
};

export const calculateMaximumVelocity = (config: ProjectileMotionConfig): number => {
  const angle = degreesToRadians(config.launchAngle);
  const verticalVelocity = config.initialVelocity * Math.sin(angle);
  const horizontalVelocity = config.initialVelocity * Math.cos(angle);
  const impactVelocity = Math.sqrt(
    horizontalVelocity ** 2 + verticalVelocity ** 2 + 2 * config.gravity * config.initialHeight,
  );
  return Math.max(config.initialVelocity, impactVelocity);
};

export const calculateProjectileMeasurements = (
  config: ProjectileMotionConfig,
): ProjectileMotionMeasurements => ({
  maximum_height: calculateMaximumHeight(config),
  maximum_range: calculateHorizontalRange(config),
  flight_time: calculateFlightTime(config),
  maximum_velocity: calculateMaximumVelocity(config),
});

export const calculateMeasurementsForConfig = (
  config: unknown,
): ProjectileMotionMeasurements | undefined =>
  isProjectileMotionConfig(config)
    ? calculateProjectileMeasurements(config)
    : undefined;