import { experimentSpecs } from "../../modules/physics/experimentSpecs";
import type { ExperimentType } from "../../modules/physics/types/genericExperiment";

export function getExperimentSpecForUI(experimentId: ExperimentType) {
  if (experimentId === "projectile_motion") return experimentSpecs.angled_projectile;
  if (experimentId === "inclined_plane") return experimentSpecs.frictionless_incline;
  return experimentSpecs[experimentId];
}
