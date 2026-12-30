import type { ExperimentScenario } from '../ExperimentScenario';
import { PotentialToKineticScenario } from './PotentialToKineticScenario';
import { SpringPotentialScenario } from './SpringPotentialScenario';
import { WorkDoneScenario } from './WorkDoneScenario';

export type EnergyExperimentId =
  | 'work_done'
  | 'potential_to_kinetic'
  | 'spring_potential';

export function createEnergyScenario(
  experimentId: EnergyExperimentId,
  configuration: Record<string, unknown>,
): ExperimentScenario {
  switch (experimentId) {
    case 'work_done':
      return new WorkDoneScenario(configuration);
    case 'potential_to_kinetic':
      return new PotentialToKineticScenario(configuration);
    case 'spring_potential':
      return new SpringPotentialScenario(configuration);
  }
}

export {
  PotentialToKineticScenario,
  SpringPotentialScenario,
  WorkDoneScenario,
};
