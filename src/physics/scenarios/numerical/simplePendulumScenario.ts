import { NumericalScenario, type NumericalKinematics } from '../../numerical/NumericalScenario';
import type { NumericalState } from '../../numerical/rk4';
import { readPositiveNumber } from './numericalSettings';

const PIVOT_Y = 3;

export class SimplePendulumScenario extends NumericalScenario {
  readonly length: number;
  readonly gravity: number;
  readonly initialAngle: number;
  readonly exactPeriod: number;
  readonly smallAnglePeriod: number;

  constructor(config: Record<string, unknown>) {
    const length = readPositiveNumber(config, 'length', 2);
    const gravity = readPositiveNumber(config, 'gravity', 9.81);
    const initialAngle = (config.initialAngle === undefined ? 15 : config.initialAngle);
    if (typeof initialAngle !== 'number' || !Number.isFinite(initialAngle)) {
      throw new Error('initialAngle must be a finite number.');
    }
    const theta0 = (initialAngle * Math.PI) / 180;
    const smallAnglePeriod = 2 * Math.PI * Math.sqrt(length / gravity);
    const exactPeriod = smallAnglePeriod * (
      1 + theta0 ** 2 / 16 + (11 * theta0 ** 4) / 3072
    );
    super({
      experimentId: 'simple_pendulum',
      initialState: [theta0, 0],
      mass: readPositiveNumber(config, 'mass', 1),
      endCondition: (time) => time + 1e-9 >= 5 * exactPeriod ? 'completed five pendulum periods' : undefined,
    });
    this.length = length;
    this.gravity = gravity;
    this.initialAngle = theta0;
    this.exactPeriod = exactPeriod;
    this.smallAnglePeriod = smallAnglePeriod;
  }

  get theory() {
    return {
      exactPeriod: this.exactPeriod,
      smallAnglePeriod: this.smallAnglePeriod,
    };
  }

  protected derivative(_time: number, state: NumericalState): number[] {
    return [state[1], -(this.gravity / this.length) * Math.sin(state[0])];
  }

  protected toKinematics(state: NumericalState): NumericalKinematics {
    const [angle, angularVelocity] = state;
    const angularAcceleration = -(this.gravity / this.length) * Math.sin(angle);
    const heightGain = this.length * (1 - Math.cos(angle));
    const speedSquared = (this.length * angularVelocity) ** 2;
    return {
      position: {
        x: this.length * Math.sin(angle),
        y: PIVOT_Y - this.length * Math.cos(angle),
        z: 0,
      },
      velocity: {
        x: this.length * angularVelocity * Math.cos(angle),
        y: this.length * angularVelocity * Math.sin(angle),
        z: 0,
      },
      acceleration: {
        x: this.length * (angularAcceleration * Math.cos(angle) - angularVelocity ** 2 * Math.sin(angle)),
        y: this.length * (angularAcceleration * Math.sin(angle) + angularVelocity ** 2 * Math.cos(angle)),
        z: 0,
      },
      angle,
      angularVelocity,
      channels: {
        angle,
        angularVelocity,
        displacement: this.length * Math.sin(angle),
        kineticEnergy: 0.5 * this.getMass() * speedSquared,
        potentialEnergy: this.getMass() * this.gravity * heightGain,
      },
    };
  }
}
