import type { ProjectileMotionConfig } from "../../modules/physics/types/experiment";

export type DemoPoint = [number, number, number];

export function getDemoTrajectory(
  config: ProjectileMotionConfig
): DemoPoint[] {
  const points: DemoPoint[] = [];

  const angle =
    (config.launchAngle * Math.PI) / 180;

  const velocity = config.initialVelocity;
  const gravity = config.gravity;
  const initialHeight = config.initialHeight;

  const scale = 0.08;

  if (gravity <= 0 || velocity < 0) {
    return points;
  }

  const verticalVelocity =
    velocity * Math.sin(angle);

  // Positive time at which the projectile reaches ground.
  const discriminant =
    verticalVelocity * verticalVelocity +
    2 * gravity * initialHeight;

  const flightTime =
    (
      verticalVelocity +
      Math.sqrt(Math.max(0, discriminant))
    ) / gravity;

  if (!Number.isFinite(flightTime) || flightTime <= 0) {
    return points;
  }

  // Generate the complete trajectory from launch
  // until the projectile reaches the ground.
  const sampleCount = 120;

  for (let i = 0; i <= sampleCount; i++) {
    const t =
      (flightTime * i) / sampleCount;

    const x =
      velocity *
      Math.cos(angle) *
      t *
      scale;

    const y =
      initialHeight +
      verticalVelocity * t -
      0.5 * gravity * t * t;

    const visualY =
      0.3 + Math.max(0, y) * scale;

    points.push([
      x,
      visualY,
      0,
    ]);
  }

  return points;
}