import { NumericalScenario, type NumericalKinematics } from '../../numerical/NumericalScenario';
import type { NumericalState } from '../../numerical/rk4';
import { readNonNegativeNumber, readPositiveNumber } from './numericalSettings';

export type DampingRegime = 'underdamped' | 'critically damped' | 'overdamped';

export class DampedOscillationScenario extends NumericalScenario {
  readonly mass: number;
  readonly springConstant: number;
  readonly dampingCoefficient: number;
  readonly initialDisplacement: number;
  readonly dampingRatio: number;
  readonly regime: DampingRegime;
  readonly naturalFrequency: number;
  readonly dampedFrequency: number;
  private readonly settlingThreshold: number;
  private readonly maximumDuration: number;

  constructor(config: Record<string, unknown>) {
    const mass = readPositiveNumber(config, 'mass', 1);
    const springConstant = readPositiveNumber(config, 'springConstant', 100);
    const dampingCoefficient = readNonNegativeNumber(config, 'dampingCoefficient', 2);
    const initialDisplacement = readPositiveNumber(config, 'initialDisplacement', 1);
    const naturalFrequency = Math.sqrt(springConstant / mass);
    const dampingRatio = dampingCoefficient / (2 * Math.sqrt(springConstant * mass));
    const regime: DampingRegime = dampingRatio < 1 - 1e-6
      ? 'underdamped'
      : dampingRatio > 1 + 1e-6 ? 'overdamped' : 'critically damped';
    const dampedFrequency = regime === 'underdamped'
      ? naturalFrequency * Math.sqrt(1 - dampingRatio ** 2)
      : 0;
    const maximumDuration = regime === 'underdamped'
      ? 10 * (2 * Math.PI / dampedFrequency)
      : 10 * (2 * Math.PI / naturalFrequency);

    super({
      experimentId: 'damped_oscillation',
      initialState: [initialDisplacement, 0],
      mass,
      endCondition: (time, state) => {
        const gamma = dampingCoefficient / (2 * mass);
        const envelope = dampedFrequency > 0
          ? Math.hypot(state[0], (state[1] + gamma * state[0]) / dampedFrequency)
          : Math.abs(state[0]);
        const settled = envelope <= initialDisplacement * 0.02 &&
          (dampedFrequency > 0 || Math.abs(state[1]) <= initialDisplacement * naturalFrequency * 0.02);
        if (settled) return 'displacement envelope fell below two percent of its initial value';
        if (time + 1e-9 >= maximumDuration) return 'maximum of ten natural periods reached';
        return undefined;
      },
    });
    this.mass = mass;
    this.springConstant = springConstant;
    this.dampingCoefficient = dampingCoefficient;
    this.initialDisplacement = initialDisplacement;
    this.dampingRatio = dampingRatio;
    this.regime = regime;
    this.naturalFrequency = naturalFrequency;
    this.dampedFrequency = dampedFrequency;
    this.settlingThreshold = initialDisplacement * 0.02;
    this.maximumDuration = maximumDuration;
  }

  get theory() {
    return {
      dampingRatio: this.dampingRatio,
      regime: this.regime,
      dampedPeriod: this.dampedFrequency > 0 ? 2 * Math.PI / this.dampedFrequency : undefined,
      settlingThreshold: this.settlingThreshold,
      maximumDuration: this.maximumDuration,
    };
  }

  protected derivative(_time: number, state: NumericalState): number[] {
    return [
      state[1],
      -(this.springConstant / this.mass) * state[0] -
        (this.dampingCoefficient / this.mass) * state[1],
    ];
  }

  protected toKinematics(state: NumericalState): NumericalKinematics {
    const [position, velocity] = state;
    return {
      position: { x: position, y: 1, z: 0 },
      velocity: { x: velocity, y: 0, z: 0 },
      acceleration: {
        x: -(this.springConstant / this.mass) * position -
          (this.dampingCoefficient / this.mass) * velocity,
        y: 0,
        z: 0,
      },
      channels: {
        displacement: position,
        kineticEnergy: 0.5 * this.mass * velocity ** 2,
        potentialEnergy: 0,
        springEnergy: 0.5 * this.springConstant * position ** 2,
      },
    };
  }
}
