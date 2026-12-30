import { NumericalScenario, type NumericalKinematics } from '../../numerical/NumericalScenario';
import type { NumericalState } from '../../numerical/rk4';
import { fixedStepForDuration, workDoneSettings } from './energySettings';

export class WorkDoneScenario extends NumericalScenario {
  private readonly forceAlongPath: number;
  private readonly distance: number;
  private readonly mass: number;
  private readonly travelTime: number;

  constructor(config: Record<string, unknown>) {
    const settings = workDoneSettings(config);
    const projectedForce = settings.force * Math.cos((settings.angleDegrees * Math.PI) / 180);
    const forceAlongPath = settings.distance === 0 || Math.abs(projectedForce) < 1e-12
      ? 0
      : projectedForce;
    const travelTime = forceAlongPath > 0 && settings.distance > 0
      ? Math.sqrt((2 * settings.distance * settings.mass) / forceAlongPath)
      : 0;
    super({
      experimentId: 'work_done',
      initialState: [0, 0],
      mass: settings.mass,
      fixedTimeStep: fixedStepForDuration(travelTime),
      endCondition: (time, state) => {
        if (settings.distance === 0) return 'configured displacement is zero';
        if (forceAlongPath === 0) return 'cannot reach the configured displacement with zero force along the path';
        if (time + 1e-9 >= travelTime || state[0] + 1e-9 >= settings.distance) {
          return 'configured displacement reached';
        }
        return undefined;
      },
    });
    this.forceAlongPath = forceAlongPath;
    this.distance = settings.distance;
    this.mass = settings.mass;
    this.travelTime = travelTime;
  }

  get theory() {
    return {
      work: this.forceAlongPath * this.distance,
      finalKineticEnergy: this.forceAlongPath * this.distance,
      travelTime: this.travelTime,
    };
  }

  protected derivative(_time: number, state: NumericalState): number[] {
    return [state[1], this.forceAlongPath / this.mass];
  }

  protected toKinematics(state: NumericalState): NumericalKinematics {
    const displacement = Math.min(this.distance, Math.max(0, state[0]));
    return {
      position: { x: displacement, y: 1, z: 0 },
      velocity: { x: state[1], y: 0, z: 0 },
      acceleration: { x: this.forceAlongPath / this.mass, y: 0, z: 0 },
      channels: {
        displacementAlongPath: displacement,
        kineticEnergy: 0.5 * this.mass * state[1] ** 2,
      },
    };
  }
}
