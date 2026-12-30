import type { M3ExperimentCompletion } from '../../../modules/physics/types/runtimeTelemetry';
import type { M4NumericalSample } from '../../numerical/NumericalScenario';
import { VertexPhysics } from '../../VertexPhysics';
import type { ExperimentScenario } from '../ExperimentScenario';
import type { PhysicsSnapshot } from '../../types';

export const HINGE_BEAM_MOMENT_OF_INERTIA = 1;
export const HINGE_BEAM_HALF_THICKNESS = 0.05;
export const HINGE_BEAM_HALF_DEPTH = 0.05;
export const HINGE_STOP_ANGLE = Math.PI / 4;
const FIXED_TIME_STEP = 1 / 60;
const MAX_STEPS_PER_ADVANCE = 240;
const PIVOT_ID = 'pivot';
const BEAM_ID = 'primary_body';

export interface HingeMeasurements {
  netTorque: number;
  balanced: boolean;
  tiltDirection: 'clockwise' | 'counterclockwise' | 'balanced';
  angle: number;
  angularVelocity: number;
  mechanicalAdvantage?: number;
  effortRequired?: number;
}

interface HingeOptions {
  netTorque: number;
  beamHalfLength: number;
  mechanicalAdvantage?: number;
  effortRequired?: number;
}

/** Rapier revolute-joint scenario with a beam whose z-axis inertia is fixed at 1 kg m². */
export class HingeScenario implements ExperimentScenario {
  readonly physics = new VertexPhysics();
  private readonly options: HingeOptions;
  private readonly samples: M4NumericalSample[] = [];
  private readonly fixedStep = FIXED_TIME_STEP;
  private accumulator = 0;
  private elapsed = 0;
  private settledFor = 0;
  private completion?: M3ExperimentCompletion;

  constructor(options: HingeOptions) {
    this.options = options;
    if (!Number.isFinite(options.netTorque)) throw new Error('hinge net torque must be finite.');
    if (!Number.isFinite(options.beamHalfLength) || options.beamHalfLength <= 0) {
      throw new Error('hinge beam half-length must be greater than zero.');
    }
  }

  get lifecycle() { return this.physics.getLifecycle(); }

  async initialize(): Promise<void> {
    this.samples.length = 0;
    this.completion = undefined;
    this.elapsed = 0;
    this.accumulator = 0;
    this.settledFor = 0;
    await this.physics.initialize({ gravity: { x: 0, y: 0, z: 0 }, fixedTimeStep: this.fixedStep });
    this.physics.createRigidBody({
      objectId: PIVOT_ID,
      type: 'static',
      position: { x: 0, y: 3, z: 0 },
    });
    this.physics.createRigidBody({
      objectId: BEAM_ID,
      type: 'dynamic',
      position: { x: 0, y: 3, z: 0 },
    });

    const halfLength = this.options.beamHalfLength;
    const totalMass = (3 * HINGE_BEAM_MOMENT_OF_INERTIA) /
      (halfLength ** 2 + HINGE_BEAM_HALF_THICKNESS ** 2);
    const volume = 8 * halfLength * HINGE_BEAM_HALF_THICKNESS * HINGE_BEAM_HALF_DEPTH;
    this.physics.createCollider({
      objectId: 'beam-collider',
      bodyId: BEAM_ID,
      shape: 'cuboid',
      dimensions: {
        x: halfLength,
        y: HINGE_BEAM_HALF_THICKNESS,
        z: HINGE_BEAM_HALF_DEPTH,
      },
      density: totalMass / volume,
      friction: 0,
    });
    this.physics.createRevoluteJoint(PIVOT_ID, BEAM_ID, { x: 0, y: 0, z: 1 });
    this.recordSample();
  }

  start(): void { this.physics.start(); }
  pause(): void { this.physics.pause(); }
  resume(): void { this.physics.resume(); }

  reset(): void {
    this.physics.reset();
    this.samples.length = 0;
    this.completion = undefined;
    this.elapsed = 0;
    this.accumulator = 0;
    this.settledFor = 0;
    this.recordSample();
  }

  restart(): void {
    this.reset();
    this.start();
  }

  dispose(): void { this.physics.dispose(); }

  step(steps = 1): PhysicsSnapshot {
    if (!Number.isInteger(steps) || steps < 1) {
      throw new Error('Hinge scenario steps must be a positive integer.');
    }
    if (this.lifecycle !== 'RUNNING') return this.getState();
    for (let index = 0; index < steps && this.lifecycle === 'RUNNING'; index += 1) {
      if (Math.abs(this.options.netTorque) > 1e-8) {
        this.physics.applyTorque(BEAM_ID, { x: 0, y: 0, z: this.options.netTorque });
      }
      this.physics.step();
      this.elapsed += this.fixedStep;
      this.recordSample();
      const state = this.physics.getObjectState(BEAM_ID);
      if (!state) throw new Error('Hinge beam state is unavailable after a physics step.');
      const angle = quaternionZAngle(state.rotation);

      let reason: string | undefined;
      if (Math.abs(this.options.netTorque) <= 1e-8) {
        this.settledFor += this.fixedStep;
        if (this.settledFor + 1e-9 >= 1) reason = 'beam remained level for the one-second settle interval';
      } else if (Math.abs(angle) >= HINGE_STOP_ANGLE) {
        const stoppedAngle = Math.sign(angle) * HINGE_STOP_ANGLE;
        this.physics.setRotation(BEAM_ID, {
          x: 0,
          y: 0,
          z: Math.sin(stoppedAngle / 2),
          w: Math.cos(stoppedAngle / 2),
        });
        this.physics.setAngularVelocity(BEAM_ID, { x: 0, y: 0, z: 0 });
        this.samples.pop();
        this.recordSample();
        reason = 'beam reached the 45-degree travel stop';
      }

      if (reason) this.complete(reason);
    }
    return this.getState();
  }

  advance(dtSeconds: number): PhysicsSnapshot {
    if (!Number.isFinite(dtSeconds) || dtSeconds < 0) {
      throw new Error('advance(dtSeconds) requires a finite, non-negative duration.');
    }
    const accumulated = this.accumulator + dtSeconds;
    const requiredSteps = Math.floor((accumulated + Number.EPSILON) / this.fixedStep);
    if (requiredSteps > MAX_STEPS_PER_ADVANCE) {
      throw new Error(`advance(dtSeconds) exceeded the ${MAX_STEPS_PER_ADVANCE}-step frame limit.`);
    }
    this.accumulator = accumulated - requiredSteps * this.fixedStep;
    if (requiredSteps > 0) this.step(requiredSteps);
    return this.getState();
  }

  getState(): PhysicsSnapshot { return this.physics.getSnapshot(); }
  getTrajectory() { return this.physics.getAllTrajectorySamples(); }
  drainEvents() { return this.physics.drainEvents(); }
  getNumericalSamples(): M4NumericalSample[] {
    return this.samples.map((sample) => ({
      ...sample,
      position: { ...sample.position },
      velocity: { ...sample.velocity },
      ...(sample.acceleration ? { acceleration: { ...sample.acceleration } } : {}),
      ...(sample.channels ? { channels: { ...sample.channels } } : {}),
    }));
  }
  getNumericalCompletion(): M3ExperimentCompletion | undefined {
    return this.completion ? structuredClone(this.completion) : undefined;
  }

  get measurements(): HingeMeasurements {
    const state = this.physics.getObjectState(BEAM_ID);
    const angle = state ? quaternionZAngle(state.rotation) : 0;
    const angularVelocity = state?.angularVelocity.z ?? 0;
    return {
      netTorque: this.options.netTorque,
      balanced: Math.abs(this.options.netTorque) <= 1e-8,
      tiltDirection: Math.abs(this.options.netTorque) <= 1e-8
        ? 'balanced'
        : this.options.netTorque > 0 ? 'counterclockwise' : 'clockwise',
      angle,
      angularVelocity,
      ...(this.options.mechanicalAdvantage === undefined
        ? {}
        : { mechanicalAdvantage: this.options.mechanicalAdvantage }),
      ...(this.options.effortRequired === undefined ? {} : { effortRequired: this.options.effortRequired }),
    };
  }

  private recordSample(): void {
    const state = this.physics.getObjectState(BEAM_ID);
    if (!state) return;
    this.samples.push({
      objectId: BEAM_ID,
      time: state.simulationTime,
      position: { ...state.position },
      velocity: { ...state.velocity },
      acceleration: { ...state.acceleration },
      angle: quaternionZAngle(state.rotation),
      angularVelocity: state.angularVelocity.z,
      channels: {
        angle: quaternionZAngle(state.rotation),
        angularVelocity: state.angularVelocity.z,
        kineticEnergy: 0.5 * HINGE_BEAM_MOMENT_OF_INERTIA * state.angularVelocity.z ** 2,
      },
    });
  }

  private complete(reason: string): void {
    this.physics.complete();
    const sample = this.samples[this.samples.length - 1];
    if (!sample) throw new Error('Hinge scenario completed without a numerical sample.');
    this.completion = {
      completed: true,
      time: sample.time,
      finalStates: [{
        objectId: sample.objectId,
        time: sample.time,
        position: { ...sample.position },
        velocity: { ...sample.velocity },
        acceleration: sample.acceleration ? { ...sample.acceleration } : undefined,
      }],
      reason,
    };
  }
}

export class TorqueAndBalanceScenario extends HingeScenario {
  constructor(config: Record<string, unknown>) {
    const mass1 = nonNegativeSetting(config, 'mass1', 2);
    const mass2 = nonNegativeSetting(config, 'mass2', 2);
    const distance1 = nonNegativeSetting(config, 'distance1', 1);
    const distance2 = nonNegativeSetting(config, 'distance2', 1);
    const gravity = nonNegativeSetting(config, 'gravity', 9.81);
    super({
      netTorque: gravity * (mass2 * distance2 - mass1 * distance1),
      beamHalfLength: Math.max(distance1, distance2, 1),
    });
  }
}

export class LeverExperimentScenario extends HingeScenario {
  constructor(config: Record<string, unknown>) {
    const effortArm = positiveSetting(config, 'effortArm', 1);
    const loadArm = positiveSetting(config, 'loadArm', 2);
    const loadForce = nonNegativeSetting(config, 'loadForce', 50);
    const effortForce = nonNegativeSetting(config, 'effortForce', 50);
    super({
      netTorque: effortForce * effortArm - loadForce * loadArm,
      beamHalfLength: Math.max(effortArm, loadArm),
      mechanicalAdvantage: effortArm / loadArm,
      effortRequired: (loadForce * loadArm) / effortArm,
    });
  }
}

function quaternionZAngle(rotation: { z: number; w: number }): number {
  return 2 * Math.atan2(rotation.z, rotation.w);
}

function nonNegativeSetting(config: Record<string, unknown>, key: string, fallback: number): number {
  const value = config[key] ?? fallback;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`${key} must be a finite non-negative number.`);
  }
  return value;
}

function positiveSetting(config: Record<string, unknown>, key: string, fallback: number): number {
  const value = config[key] ?? fallback;
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new Error(`${key} must be a finite number greater than zero.`);
  }
  return value;
}
