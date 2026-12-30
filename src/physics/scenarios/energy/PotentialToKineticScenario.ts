import { NumericalScenario, type NumericalKinematics } from '../../numerical/NumericalScenario';
import type { NumericalState } from '../../numerical/rk4';
import { fixedStepForDuration, energyFallSettings } from './energySettings';

export class PotentialToKineticScenario extends NumericalScenario {
  private readonly mass: number;
  private readonly height: number;
  private readonly gravity: number;
  private readonly fallTime: number;

  constructor(config: Record<string, unknown>) {
    const settings = energyFallSettings(config);
    const fallTime = Math.sqrt((2 * settings.height) / settings.gravity);
    super({
      experimentId: 'potential_to_kinetic',
      initialState: [settings.height, 0],
      mass: settings.mass,
      fixedTimeStep: fixedStepForDuration(fallTime),
      endCondition: (time) =>
        time + 1e-9 >= fallTime ? 'object reached the ground' : undefined,
    });
    this.mass = settings.mass;
    this.height = settings.height;
    this.gravity = settings.gravity;
    this.fallTime = fallTime;
  }

  get theory() {
    return {
      initialPotentialEnergy: this.mass * this.gravity * this.height,
      impactSpeed: Math.sqrt(2 * this.gravity * this.height),
      fallTime: this.fallTime,
    };
  }

  protected derivative(_time: number, state: NumericalState): number[] {
    return [state[1], -this.gravity];
  }

  protected toKinematics(state: NumericalState): NumericalKinematics {
    const height = Math.max(0, state[0]);
    return {
      position: { x: 0, y: height, z: 0 },
      velocity: { x: 0, y: state[1], z: 0 },
      acceleration: { x: 0, y: -this.gravity, z: 0 },
      channels: {
        potentialEnergy: this.mass * this.gravity * height,
        kineticEnergy: 0.5 * this.mass * state[1] ** 2,
      },
    };
  }
}
