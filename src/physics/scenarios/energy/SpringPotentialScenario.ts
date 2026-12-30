import { NumericalScenario, type NumericalKinematics } from '../../numerical/NumericalScenario';
import type { NumericalState } from '../../numerical/rk4';
import { fixedStepForDuration, springSettings } from './energySettings';

export class SpringPotentialScenario extends NumericalScenario {
  private readonly mass: number;
  private readonly springConstant: number;
  private readonly displacement: number;
  private readonly launchTime: number;

  constructor(config: Record<string, unknown>) {
    const settings = springSettings(config);
    const angularFrequency = Math.sqrt(settings.springConstant / settings.mass);
    const launchTime = Math.PI / (2 * angularFrequency);
    super({
      experimentId: 'spring_potential',
      initialState: [settings.displacement, 0],
      mass: settings.mass,
      fixedTimeStep: fixedStepForDuration(launchTime),
      endCondition: (time) =>
        time + 1e-9 >= launchTime ? 'block left the spring at its natural length' : undefined,
    });
    this.mass = settings.mass;
    this.springConstant = settings.springConstant;
    this.displacement = settings.displacement;
    this.launchTime = launchTime;
  }

  get theory() {
    return {
      launchSpeed: this.displacement * Math.sqrt(this.springConstant / this.mass),
      launchTime: this.launchTime,
    };
  }

  protected derivative(_time: number, state: NumericalState): number[] {
    return [state[1], -(this.springConstant / this.mass) * state[0]];
  }

  protected toKinematics(state: NumericalState): NumericalKinematics {
    const displacement = state[0] <= this.displacement * 1e-7 ? 0 : state[0];
    return {
      position: { x: displacement, y: 1, z: 0 },
      velocity: { x: state[1], y: 0, z: 0 },
      acceleration: {
        x: -(this.springConstant / this.mass) * displacement,
        y: 0,
        z: 0,
      },
      channels: {
        displacement,
        springEnergy: 0.5 * this.springConstant * displacement ** 2,
        kineticEnergy: 0.5 * this.mass * state[1] ** 2,
      },
    };
  }
}
