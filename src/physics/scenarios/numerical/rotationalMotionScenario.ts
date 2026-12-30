import { NumericalScenario, type NumericalKinematics } from '../../numerical/NumericalScenario';
import type { NumericalState } from '../../numerical/rk4';
import { readPositiveNumber } from './numericalSettings';

export class RotationalMotionScenario extends NumericalScenario {
  private readonly torque: number;
  private readonly inertia: number;
  private readonly duration: number;

  constructor(config: Record<string, unknown>) {
    const configuredInertia = config.inertia ?? config.momentOfInertia ?? 4;
    const inertia = readPositiveNumber({ inertia: configuredInertia }, 'inertia', 4);
    const torque = typeof config.torque === 'number' ? config.torque : 20;
    if (!Number.isFinite(torque)) throw new Error('torque must be a finite number.');
    const duration = readPositiveNumber(config, 'duration', 5);
    super({
      experimentId: 'rotational_motion',
      initialState: [0, 0],
      mass: readPositiveNumber(config, 'mass', 2),
      endCondition: (time) => time + 1e-9 >= duration ? 'configured duration reached' : undefined,
    });
    this.torque = torque;
    this.inertia = inertia;
    this.duration = duration;
  }

  get theory() {
    const angularAcceleration = this.torque / this.inertia;
    return {
      angularAcceleration,
      finalAngularVelocity: angularAcceleration * this.duration,
      angleTurned: 0.5 * angularAcceleration * this.duration ** 2,
      rotationalKineticEnergy: 0.5 * this.inertia * (angularAcceleration * this.duration) ** 2,
    };
  }

  protected derivative(_time: number, state: NumericalState): number[] {
    return [state[1], this.torque / this.inertia];
  }

  protected toKinematics(state: NumericalState): NumericalKinematics {
    const [angle, angularVelocity] = state;
    const kineticEnergy = 0.5 * this.inertia * angularVelocity ** 2;
    return {
      position: { x: 0, y: 1, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      acceleration: { ...this.zeroVector },
      angle,
      angularVelocity,
      channels: {
        angle,
        angularVelocity,
        kineticEnergy,
      },
    };
  }

  private get zeroVector() { return { x: 0, y: 0, z: 0 }; }
}
