import type { ExperimentDefinition, ExperimentCategory } from './experimentRegistry.types';
import type { ExperimentType } from '../physics/types/genericExperiment';
export * from './experimentRegistry.types';
import { kinematicsExperiments } from './definitions/kinematics';
import { dynamicsExperiments } from './definitions/dynamics';
import { inclined_planeExperiments } from './definitions/inclined_plane';
import { work_energy_powerExperiments } from './definitions/work_energy_power';
import { momentum_collisionsExperiments } from './definitions/momentum_collisions';
import { circular_rotationalExperiments } from './definitions/circular_rotational';
import { oscillations_wavesExperiments } from './definitions/oscillations_waves';

export const EXPERIMENT_REGISTRY: readonly ExperimentDefinition[] = [
  ...kinematicsExperiments,
  ...dynamicsExperiments,
  ...inclined_planeExperiments,
  ...work_energy_powerExperiments,
  ...momentum_collisionsExperiments,
  ...circular_rotationalExperiments,
  ...oscillations_wavesExperiments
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
