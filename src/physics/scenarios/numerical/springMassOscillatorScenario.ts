import { NumericalScenario, type NumericalKinematics } from '../../numerical/NumericalScenario';
import type { NumericalState } from '../../numerical/rk4';
import { readPositiveNumber } from './numericalSettings';

export class SpringMassOscillatorScenario extends NumericalScenario {
  private readonly mass: number;
  private readonly springConstant: number;
  private readonly amplitude: number;
  private readonly period: number;

  constructor(config: Record<string, unknown>) {
    const mass = readPositiveNumber(config, 'mass', 1);
    const springConstant = readPositiveNumber(config, 'springConstant', 100);
    const amplitude = readPositiveNumber(config, 'amplitude', 0.5);
    const period = 2 * Math.PI * Math.sqrt(mass / springConstant);
    super({
      experimentId: 'spring_mass_oscillator',
      initialState: [amplitude, 0],
      mass,
      endCondition: (time) => time + 1e-9 >= 5 * period ? 'completed five oscillation periods' : undefined,
    });
    this.mass = mass;
    this.springConstant = springConstant;
    this.amplitude = amplitude;
    this.period = period;
  }

  get theory() {
    const omega = Math.sqrt(this.springConstant / this.mass);
    return {
      period: this.period,
      maximumSpeed: this.amplitude * omega,
      maximumAcceleration: this.amplitude * omega ** 2,
    };
  }

  get energy() {
    const [position, velocity] = this.getCurrentState();
    return 0.5 * this.mass * velocity ** 2 + 0.5 * this.springConstant * position ** 2;
  }

  protected derivative(_time: number, state: NumericalState): number[] {
    return [state[1], -(this.springConstant / this.mass) * state[0]];
  }

  protected toKinematics(state: NumericalState): NumericalKinematics {
    const [position, velocity] = state;
    const springEnergy = 0.5 * this.springConstant * position ** 2;
    return {
      position: { x: position, y: 1, z: 0 },
      velocity: { x: velocity, y: 0, z: 0 },
      acceleration: { x: -(this.springConstant / this.mass) * position, y: 0, z: 0 },
      channels: {
        displacement: position,
        kineticEnergy: 0.5 * this.mass * velocity ** 2,
        potentialEnergy: 0,
        springEnergy,
      },
    };
  }
}
