import type { ExperimentType } from "../physics/types/genericExperiment";
import type { ProjectileMotionConfig } from "../physics/types/experiment";

export type ExperimentConfig = ProjectileMotionConfig;

export function isSupportedExperiment(
  experiment: ExperimentType,
): experiment is "projectile_motion" {
  return experiment === "projectile_motion";
}

export function getDefaultExperimentConfig(
  experiment: ExperimentType,
): ExperimentConfig | null {
  if (experiment === "projectile_motion") {
    return {
      mass: 2,
      initialVelocity: 20,
      launchAngle: 45,
      gravity: 9.81,
      initialHeight: 0,
      airResistance: 0,
    };
  }

  return null;
}