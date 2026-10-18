import type { ExperimentDefinition } from "./registryTypes";
import type { ExperimentCategory } from "./registryTypes";
import type { ExperimentType } from "../physics/types/genericExperiment";
import { KINEMATICS_EXPERIMENTS } from "./Kinematics";
import { DYNAMICS_EXPERIMENTS } from "./Dynamics";
import { INCLINED_PLANE_EXPERIMENTS } from "./InclinedPlane";
import { WORK_ENERGY_EXPERIMENTS } from "./WorkEnergy";
import { COLLISIONS_EXPERIMENTS } from "./Collisions";
import { CIRCULAR_ROTATIONAL_EXPERIMENTS } from "./CircularRotational";
import { OSCILLATIONS_WAVES_EXPERIMENTS } from "./OscillationsWaves";

export * from "./registryTypes";

export const EXPERIMENT_REGISTRY: readonly ExperimentDefinition[] = [
  ...KINEMATICS_EXPERIMENTS,
  ...DYNAMICS_EXPERIMENTS,
  ...INCLINED_PLANE_EXPERIMENTS,
  ...WORK_ENERGY_EXPERIMENTS,
  ...COLLISIONS_EXPERIMENTS,
  ...CIRCULAR_ROTATIONAL_EXPERIMENTS,
  ...OSCILLATIONS_WAVES_EXPERIMENTS,
];

export function getExperimentDefinition(
  id: string,
): ExperimentDefinition | undefined {
  return EXPERIMENT_REGISTRY.find(
    (experiment) =>
      experiment.id === id ||
      (id === "projectile_motion" && experiment.id === "horizontal_projectile")
  );
}

export function getExperimentsByCategory(
  category: ExperimentCategory,
): ExperimentDefinition[] {
  return EXPERIMENT_REGISTRY.filter(
    (experiment) => experiment.category === category,
  ).sort((a, b) => a.order - b.order);
}

export const EXPERIMENT_CATEGORIES = [
  {
    id: "kinematics",
    name: "Kinematics & Projectile Motion",
    count: 4,
  },
  {
    id: "dynamics",
    name: "Newtonian Dynamics",
    count: 4,
  },
  {
    id: "inclined_plane",
    name: "Inclined Plane",
    count: 3,
  },
  {
    id: "work_energy_power",
    name: "Work, Energy & Power",
    count: 3,
  },
  {
    id: "momentum_collisions",
    name: "Momentum & Collisions",
    count: 3,
  },
  {
    id: "circular_rotational",
    name: "Circular & Rotational",
    count: 4,
  },
  {
    id: "oscillations_waves",
    name: "Oscillations & Waves",
    count: 4,
  },
] as const;

export type ExperimentId = ExperimentType | string;
