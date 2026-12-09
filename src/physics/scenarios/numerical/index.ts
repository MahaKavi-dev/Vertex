import type { ExperimentScenario } from '../ExperimentScenario';
import { DampedOscillationScenario } from './dampedOscillationScenario';
import { LeverExperimentScenario, TorqueAndBalanceScenario } from './HingeScenario';
import { RotationalMotionScenario } from './rotationalMotionScenario';
import { SimplePendulumScenario } from './simplePendulumScenario';
import { SpringMassOscillatorScenario } from './springMassOscillatorScenario';
import { UniformCircularMotionScenario } from './uniformCircularMotionScenario';
import { WaveMotionScenario } from './waveMotionScenario';

export const M4_EXPERIMENT_IDS = [
  'uniform_circular_motion',
  'rotational_motion',
  'torque_and_balance',
  'lever_experiment',
  'spring_mass_oscillator',
  'simple_pendulum',
  'damped_oscillation',
  'wave_motion',
] as const;

export type M4ExperimentId = (typeof M4_EXPERIMENT_IDS)[number];

export function createM4Scenario(
  experimentId: M4ExperimentId,
  configuration: Record<string, unknown>,
): ExperimentScenario {
  switch (experimentId) {
    case 'uniform_circular_motion':
      return new UniformCircularMotionScenario(configuration);
    case 'rotational_motion':
      return new RotationalMotionScenario(configuration);
    case 'torque_and_balance':
      return new TorqueAndBalanceScenario(configuration);
    case 'lever_experiment':
      return new LeverExperimentScenario(configuration);
    case 'spring_mass_oscillator':
      return new SpringMassOscillatorScenario(configuration);
    case 'simple_pendulum':
      return new SimplePendulumScenario(configuration);
    case 'damped_oscillation':
      return new DampedOscillationScenario(configuration);
    case 'wave_motion':
      return new WaveMotionScenario(configuration);
  }
}

export {
  DampedOscillationScenario,
  LeverExperimentScenario,
  RotationalMotionScenario,
  SimplePendulumScenario,
  SpringMassOscillatorScenario,
  TorqueAndBalanceScenario,
  UniformCircularMotionScenario,
  WaveMotionScenario,
};
