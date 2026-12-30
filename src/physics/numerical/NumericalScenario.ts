import type { M3ExperimentCompletion, M3NumericalSample } from '../../modules/physics/types/runtimeTelemetry';
import { VertexPhysics } from '../VertexPhysics';
import type { ExperimentScenario } from '../scenarios/ExperimentScenario';
import type {
  PhysicsSnapshot,
  PhysicsTrajectorySample,
  Quaternion,
  SimulationLifecycle,
  Vector3,
} from '../types';
import { rk4Step, type NumericalState } from './rk4';

export const NUMERICAL_OBJECT_ID = 'primary_body';
export const NUMERICAL_FIXED_TIME_STEP = 1 / 60;
const MAX_RK4_SUBSTEP = 1 / 240;
const MAX_STEPS_PER_ADVANCE = 240;
const ZERO: Vector3 = { x: 0, y: 0, z: 0 };

export interface NumericalKinematics {
  position: Vector3;
  velocity: Vector3;
  acceleration: Vector3;
  angle?: number;
  angularVelocity?: number;
  channels?: Record<string, number>;
}

export interface M4NumericalSample extends M3NumericalSample {
  channels?: Record<string, number>;
}

export interface NumericalScenarioOptions {
  experimentId: string;
  initialState: number[];
  mass?: number;
  fixedTimeStep?: number;
  endCondition: (time: number, state: NumericalState) => string | undefined;
}

/** RK4 integrator that mirrors numerical state into the render-safe physics snapshot. */
export abstract class NumericalScenario implements ExperimentScenario {
  readonly physics = new VertexPhysics();
  readonly experimentId: string;
  protected state: number[];
  protected time = 0;
  protected readonly initialState: number[];
  protected readonly fixedTimeStep: number;
  private readonly rk4Substeps: number;
  private readonly bodyMass: number;
  private readonly endCondition: NumericalScenarioOptions['endCondition'];
  private readonly samples: M4NumericalSample[] = [];
  private readonly trajectorySamples: PhysicsTrajectorySample[] = [];
  private completion?: M3ExperimentCompletion;
  private initialized = false;
  private accumulator = 0;

  protected constructor(options: NumericalScenarioOptions) {
    this.experimentId = options.experimentId;
    this.initialState = [...options.initialState];
    this.state = [...options.initialState];
    this.bodyMass = options.mass ?? 1;
    this.fixedTimeStep = options.fixedTimeStep ?? NUMERICAL_FIXED_TIME_STEP;
    this.rk4Substeps = Math.ceil(this.fixedTimeStep / MAX_RK4_SUBSTEP);
    this.endCondition = options.endCondition;

    if (!Number.isFinite(this.bodyMass) || this.bodyMass <= 0) {
      throw new Error(`${this.experimentId} mass must be a finite number greater than zero.`);
    }
    if (!Number.isFinite(this.fixedTimeStep) || this.fixedTimeStep <= 0) {
      throw new Error(`${this.experimentId} fixedTimeStep must be a finite number greater than zero.`);
    }
    this.assertFiniteState(this.state);
  }

  get lifecycle() { return this.physics.getLifecycle(); }

  protected abstract derivative(time: number, state: NumericalState): number[];
  protected abstract toKinematics(state: NumericalState): NumericalKinematics;

  async initialize(): Promise<void> {
    this.samples.length = 0;
    this.trajectorySamples.length = 0;
    this.completion = undefined;
    this.accumulator = 0;
    this.time = 0;
    this.state = [...this.initialState];
    await this.physics.initialize({ gravity: ZERO, fixedTimeStep: this.fixedTimeStep });
    this.physics.createRigidBody({
      objectId: NUMERICAL_OBJECT_ID,
      type: 'dynamic',
      mass: this.bodyMass,
    });
    this.initialized = true;
    const initialKinematics = this.toKinematics(this.state);
    this.assertFiniteKinematics(initialKinematics);
    this.applyKinematics(initialKinematics);
    this.recordSample(initialKinematics);
  }

  start(): void { this.physics.start(); }
  pause(): void { this.physics.pause(); }
  resume(): void { this.physics.resume(); }

  reset(): void {
    this.samples.length = 0;
    this.trajectorySamples.length = 0;
    this.completion = undefined;
    this.accumulator = 0;
    this.time = 0;
    this.state = [...this.initialState];
    if (this.initialized) {
      this.physics.reset();
      const initialKinematics = this.toKinematics(this.state);
      this.assertFiniteKinematics(initialKinematics);
      this.applyKinematics(initialKinematics);
      this.recordSample(initialKinematics);
    }
  }

  restart(): void {
    this.reset();
    this.start();
  }

  dispose(): void {
    this.physics.dispose();
    this.initialized = false;
  }

  step(steps = 1): PhysicsSnapshot {
    if (!Number.isInteger(steps) || steps < 1) {
      throw new Error('Numerical scenario steps must be a positive integer.');
    }
    if (this.lifecycle !== 'RUNNING') return this.getState();

    for (let index = 0; index < steps && this.lifecycle === 'RUNNING'; index += 1) {
      const integrationStep = this.fixedTimeStep / this.rk4Substeps;
      for (let substep = 0; substep < this.rk4Substeps; substep += 1) {
        this.state = rk4Step(this.derivative.bind(this), this.time, this.state, integrationStep);
        this.time += integrationStep;
        this.assertFiniteState(this.state);
      }

      this.physics.step();
      const kinematics = this.toKinematics(this.state);
      this.assertFiniteKinematics(kinematics);
      this.applyKinematics(kinematics);

      const reason = this.endCondition(this.time, this.state);
      if (reason) {
        this.physics.complete();
        this.recordSample(kinematics, 'COMPLETED', true);
        this.completion = {
          completed: true,
          time: this.time,
          finalStates: [this.toTelemetryState(kinematics)],
          reason,
        };
      } else {
        this.recordSample(kinematics);
      }
    }

    return this.getState();
  }

  advance(dtSeconds: number): PhysicsSnapshot {
    if (!Number.isFinite(dtSeconds) || dtSeconds < 0) {
      throw new Error('advance(dtSeconds) requires a finite, non-negative duration.');
    }
    const accumulated = this.accumulator + dtSeconds;
    const requiredSteps = Math.floor((accumulated + Number.EPSILON) / this.fixedTimeStep);
    if (requiredSteps > MAX_STEPS_PER_ADVANCE) {
      throw new Error(`advance(dtSeconds) exceeded the ${MAX_STEPS_PER_ADVANCE}-step frame limit.`);
    }

    this.accumulator = accumulated - requiredSteps * this.fixedTimeStep;
    if (requiredSteps > 0) this.step(requiredSteps);
    return this.getState();
  }

  getState(): PhysicsSnapshot { return this.physics.getSnapshot(); }
  getTrajectory(): PhysicsTrajectorySample[] {
    return this.trajectorySamples.map((sample) => ({
      ...sample,
      position: { ...sample.position },
      velocity: { ...sample.velocity },
      acceleration: { ...sample.acceleration },
      force: { ...sample.force },
    }));
  }
  drainEvents() { return this.physics.drainEvents(); }
  getNumericalSamples(): M4NumericalSample[] { return this.samples.map(copySample); }
  getNumericalCompletion(): M3ExperimentCompletion | undefined {
    return this.completion ? structuredClone(this.completion) : undefined;
  }

  protected getCurrentState(): NumericalState { return this.state; }
  protected getCurrentTime(): number { return this.time; }
  protected getMass(): number { return this.bodyMass; }

  private applyKinematics(kinematics: NumericalKinematics): void {
    this.physics.setPosition(NUMERICAL_OBJECT_ID, kinematics.position);
    this.physics.setLinearVelocity(NUMERICAL_OBJECT_ID, kinematics.velocity);
    const angle = kinematics.angle ?? 0;
    const rotation: Quaternion = { x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) };
    this.physics.setRotation(NUMERICAL_OBJECT_ID, rotation);
    this.physics.setAngularVelocity(NUMERICAL_OBJECT_ID, {
      x: 0,
      y: 0,
      z: kinematics.angularVelocity ?? 0,
    });
  }

  private recordSample(
    kinematics: NumericalKinematics,
    lifecycleStatus: SimulationLifecycle = this.lifecycle,
    isCompleted = false,
  ): void {
    this.samples.push({
      objectId: NUMERICAL_OBJECT_ID,
      time: this.time,
      position: { ...kinematics.position },
      velocity: { ...kinematics.velocity },
      acceleration: { ...kinematics.acceleration },
      ...(kinematics.angle === undefined ? {} : { angle: kinematics.angle }),
      ...(kinematics.angularVelocity === undefined ? {} : { angularVelocity: kinematics.angularVelocity }),
      ...(kinematics.channels === undefined ? {} : { channels: { ...kinematics.channels } }),
    });
    this.trajectorySamples.push({
      objectId: NUMERICAL_OBJECT_ID,
      simulationTime: this.time,
      position: { ...kinematics.position },
      velocity: { ...kinematics.velocity },
      acceleration: { ...kinematics.acceleration },
      force: {
        x: kinematics.acceleration.x * this.bodyMass,
        y: kinematics.acceleration.y * this.bodyMass,
        z: kinematics.acceleration.z * this.bodyMass,
      },
      lifecycleStatus,
      isLanded: false,
      isCompleted,
    });
  }

  private toTelemetryState(kinematics: NumericalKinematics): M4NumericalSample {
    return {
      objectId: NUMERICAL_OBJECT_ID,
      time: this.time,
      position: { ...kinematics.position },
      velocity: { ...kinematics.velocity },
      acceleration: { ...kinematics.acceleration },
      ...(kinematics.angle === undefined ? {} : { angle: kinematics.angle }),
      ...(kinematics.angularVelocity === undefined ? {} : { angularVelocity: kinematics.angularVelocity }),
      ...(kinematics.channels === undefined ? {} : { channels: { ...kinematics.channels } }),
    };
  }

  private assertFiniteState(state: NumericalState): void {
    if (!state.every(Number.isFinite)) {
      throw new Error(`${this.experimentId} numerical state contains a non-finite value at ${this.time}s.`);
    }
  }

  private assertFiniteKinematics(kinematics: NumericalKinematics): void {
    const vectors = [kinematics.position, kinematics.velocity, kinematics.acceleration];
    if (vectors.some((vector) => ![vector.x, vector.y, vector.z].every(Number.isFinite))) {
      throw new Error(`${this.experimentId} produced a non-finite runtime state at ${this.time}s.`);
    }
    if (![kinematics.angle, kinematics.angularVelocity].every((value) => value === undefined || Number.isFinite(value))) {
      throw new Error(`${this.experimentId} produced non-finite rotational telemetry at ${this.time}s.`);
    }
    if (kinematics.channels && Object.values(kinematics.channels).some((value) => !Number.isFinite(value))) {
      throw new Error(`${this.experimentId} produced a non-finite named channel at ${this.time}s.`);
    }
  }
}

function copySample(sample: M4NumericalSample): M4NumericalSample {
  return {
    ...sample,
    position: { ...sample.position },
    velocity: { ...sample.velocity },
    ...(sample.acceleration ? { acceleration: { ...sample.acceleration } } : {}),
    ...(sample.channels ? { channels: { ...sample.channels } } : {}),
  };
}
