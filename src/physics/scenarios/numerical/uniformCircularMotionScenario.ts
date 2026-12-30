import { NumericalScenario, NUMERICAL_OBJECT_ID, type NumericalKinematics } from '../../numerical/NumericalScenario';
import type { NumericalState } from '../../numerical/rk4';
import { readPositiveNumber } from './numericalSettings';

const DEFAULT_CENTRE_Y = 1;

export class UniformCircularMotionScenario extends NumericalScenario {
  private readonly radius: number;
  private readonly speed: number;
  private readonly period: number;
  private readonly angularSpeed: number;

  constructor(config: Record<string, unknown>) {
    const radius = readPositiveNumber(config, 'radius', 5);
    const speed = readPositiveNumber(config, 'speed', 10);
    const period = (2 * Math.PI * radius) / speed;
    super({
      experimentId: 'uniform_circular_motion',
      initialState: [radius, 0, 0, speed],
      mass: readPositiveNumber(config, 'mass', 2),
      endCondition: (time) => time + 1e-9 >= 2 * period ? 'completed two full revolutions' : undefined,
    });
    this.radius = radius;
    this.speed = speed;
    this.period = period;
    this.angularSpeed = speed / radius;
  }

  get theory() {
    return {
      period: this.period,
      centripetalAcceleration: this.speed ** 2 / this.radius,
      centripetalForce: this.getMass() * this.speed ** 2 / this.radius,
    };
  }

  protected derivative(_time: number, state: NumericalState): number[] {
    const [x, y, vx, vy] = state;
    return [vx, vy, -(this.angularSpeed ** 2) * x, -(this.angularSpeed ** 2) * y];
  }

  protected toKinematics(state: NumericalState): NumericalKinematics {
    const [x, y, vx, vy] = state;
    const angle = Math.atan2(y, x);
    return {
      position: { x, y: DEFAULT_CENTRE_Y + y, z: 0 },
      velocity: { x: vx, y: vy, z: 0 },
      acceleration: { x: -(this.angularSpeed ** 2) * x, y: -(this.angularSpeed ** 2) * y, z: 0 },
      angle,
      angularVelocity: this.angularSpeed,
      channels: {
        angle,
        angularVelocity: this.angularSpeed,
        kineticEnergy: 0.5 * this.getMass() * (vx ** 2 + vy ** 2),
      },
    };
  }
}

export { NUMERICAL_OBJECT_ID };
