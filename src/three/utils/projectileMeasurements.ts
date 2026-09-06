import type { ProjectileMotionConfig } from "../../modules/physics/types/experiment";

export interface ProjectileMeasurements {
  maximumHeight: number;
  range: number;
  flightTime: number;
  maximumVelocity: number;
}

export function getProjectileMeasurements(
  config: ProjectileMotionConfig
): ProjectileMeasurements {
  const angle =
    (config.launchAngle * Math.PI) / 180;

  const velocity = config.initialVelocity;
  const gravity = config.gravity;

  const verticalVelocity =
    velocity * Math.sin(angle);

  const maximumHeight =
    config.initialHeight +
    (verticalVelocity * verticalVelocity) /
      (2 * gravity);

  const flightTime =
    (
      verticalVelocity +
      Math.sqrt(
        verticalVelocity * verticalVelocity +
          2 *
            gravity *
            config.initialHeight
      )
    ) / gravity;

  const range =
    velocity *
    Math.cos(angle) *
    flightTime;

  return {
    maximumHeight,
    range,
    flightTime,
    maximumVelocity: velocity,
  };
}