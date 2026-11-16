import { VertexPhysics } from '../VertexPhysics';
import type {
  PhysicsEvent,
  PhysicsObjectState,
  PhysicsSnapshot,
  PhysicsTrajectorySample,
  SimulationLifecycle,
} from '../types';
import { ScenarioAdvanceClock, type ExperimentScenario } from './ExperimentScenario';
import {
  ForceAndInclineScenario,
  INCLINE_BLOCK_ID,
  INCLINE_OBJECT_ID,
} from './forceAndInclineScenarios';

const RAMP_ID = INCLINE_OBJECT_ID;
const RAMP_THICKNESS = 0.1;
const BLOCK_HALF_SIZE = 0.1;
const CRITICAL_BLOCK_RADIUS = 0.1;
const CRITICAL_RAMP_LENGTH = 10;
const CRITICAL_RAMP_PIVOT = { x: 0, y: 6, z: 0 };
const CRITICAL_TILT_RATE_DEGREES = 2;
const NON_SLIDE_OBSERVATION_SECONDS = 1;

export type InclineExperimentId =
  | 'frictionless_incline'
  | 'incline_with_friction'
  | 'critical_angle';

export class InclineScenario extends ForceAndInclineScenario implements ExperimentScenario {
  readonly physics: VertexPhysics;
  readonly experimentId: InclineExperimentId;
  readonly config: Record<string, unknown>;
  private readonly advanceClock = new ScenarioAdvanceClock();
  private events: PhysicsEvent[] = [];
  private completed = false;
  private angleRadians = 0;
  private downhillDirection = { x: 1, y: 0 };
  private startPosition = { x: 0, y: 0, z: 0 };
  private startDistance = 0;
  private endDistance = 0;
  private currentCriticalAngle = 0;
  private isNonSliding = false;

  constructor(
    experimentId: InclineExperimentId,
    configuration: Record<string, unknown>,
    physics = new VertexPhysics(),
  ) {
    super();
    this.experimentId = experimentId;
    this.config = { ...configuration };
    this.physics = physics;
  }

  async initialize(): Promise<void> {
    this.events = [];
    this.completed = false;
    this.advanceClock.reset();
    this.angleRadians = 0;
    this.currentCriticalAngle = 0;

    if (this.experimentId === 'critical_angle') {
      await this.initializeCriticalAngle();
      return;
    }

    const gravity = this.readNumber('gravity');
    const angleDegrees = this.readNumber('angle');
    const length = this.readNumber('length');
    const friction = this.experimentId === 'frictionless_incline'
      ? 0
      : this.readNumber('friction');
    this.angleRadians = angleDegrees * Math.PI / 180;
    this.downhillDirection = {
      x: Math.cos(this.angleRadians),
      y: -Math.sin(this.angleRadians),
    };
    this.startDistance = -length / 2 + BLOCK_HALF_SIZE;
    this.endDistance = this.startDistance + length;

    await this.physics.initialize({
      gravity: { x: 0, y: 0, z: 0 },
      completeOnGroundImpact: false,
      maxSimulationDuration: 3_600,
      worldBoundary: {
        min: { x: -1_000, y: -1_000, z: -1_000 },
        max: { x: 1_000, y: 1_000, z: 1_000 },
      },
    });

    const verticalOffset = length / 2 * Math.sin(this.angleRadians) + 2;
    const rampPosition = { x: 0, y: verticalOffset, z: 0 };
    const rampRotation = this.rotationForAngle(this.angleRadians);
    this.physics.createRigidBody({
      objectId: RAMP_ID,
      type: 'static',
      position: rampPosition,
      rotation: rampRotation,
    });
    this.physics.createCollider({
      objectId: 'incline-collider',
      bodyId: RAMP_ID,
      shape: 'cuboid',
      dimensions: { x: length / 2, y: RAMP_THICKNESS / 2, z: 0.5 },
      friction: 0,
    });

    const normal = { x: Math.sin(this.angleRadians), y: Math.cos(this.angleRadians) };
    this.startPosition = {
      x: rampPosition.x + this.startDistance * this.downhillDirection.x +
        normal.x * (RAMP_THICKNESS / 2 + BLOCK_HALF_SIZE),
      y: rampPosition.y + this.startDistance * this.downhillDirection.y +
        normal.y * (RAMP_THICKNESS / 2 + BLOCK_HALF_SIZE),
      z: 0,
    };
    const mass = this.readNumber('mass');
    this.physics.createRigidBody({
      objectId: INCLINE_BLOCK_ID,
      type: 'dynamic',
      mass,
      canSleep: false,
      position: this.startPosition,
      rotation: rampRotation,
    });
    this.physics.createCollider({
      objectId: 'incline-block-collider',
      bodyId: INCLINE_BLOCK_ID,
      shape: 'cuboid',
      dimensions: { x: BLOCK_HALF_SIZE, y: BLOCK_HALF_SIZE, z: BLOCK_HALF_SIZE },
      density: 0,
      friction: 0,
    });

    const acceleration = this.experimentId === 'frictionless_incline'
      ? gravity * Math.sin(this.angleRadians)
      : gravity * (
        Math.sin(this.angleRadians) - friction * Math.cos(this.angleRadians)
      );
    this.isNonSliding = acceleration <= 0;
  }

  start(): void { this.physics.start(); }
  pause(): void { this.physics.pause(); }
  resume(): void { this.physics.resume(); }
  stop(): void { this.physics.stop(); }
  restart(): void { this.reset(); this.start(); }
  reset(): void {
    this.physics.reset();
    this.events = [];
    this.completed = false;
    this.advanceClock.reset();
    this.currentCriticalAngle = 0;
  }
  dispose(): void { this.physics.dispose(); }

  advance(dtSeconds: number): PhysicsSnapshot {
    return this.advanceClock.advance(
      dtSeconds,
      this.physics.getFixedTimeStep(),
      this.lifecycle === 'RUNNING',
      (steps) => this.step(steps),
      () => this.snapshot,
    );
  }

  step(steps = 1): PhysicsSnapshot {
    if (this.lifecycle !== 'RUNNING') return this.snapshot;
    for (let index = 0; index < steps && this.lifecycle === 'RUNNING'; index += 1) {
      if (this.experimentId === 'critical_angle') {
        this.tiltCriticalRamp();
        this.applyCriticalAngleForce();
      }
      else this.applyInclineForce();
      this.physics.step();
      this.events.push(...this.physics.drainEvents());
      this.checkCompletion();
    }
    return this.snapshot;
  }

  get snapshot(): PhysicsSnapshot { return this.physics.getSnapshot(); }
  get lifecycle(): SimulationLifecycle { return this.physics.getLifecycle(); }
  getState(): PhysicsSnapshot { return this.snapshot; }
  getTrajectory(): PhysicsTrajectorySample[] { return this.physics.getAllTrajectorySamples(); }
  get blockState(): PhysicsObjectState | undefined {
    return this.physics.getObjectState(INCLINE_BLOCK_ID);
  }
  get criticalAngleDegrees(): number { return this.currentCriticalAngle; }

  drainEvents(): PhysicsEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  private async initializeCriticalAngle(): Promise<void> {
    this.readNumber('gravity');
    const friction = this.readNumber('staticFriction');
    await this.physics.initialize({
      gravity: { x: 0, y: 0, z: 0 },
      completeOnGroundImpact: false,
      maxSimulationDuration: 3_600,
      worldBoundary: {
        min: { x: -100, y: -100, z: -100 },
        max: { x: 100, y: 100, z: 100 },
      },
    });

    const pivotX = CRITICAL_RAMP_LENGTH / 2;
    const rampPosition = {
      x: pivotX - CRITICAL_RAMP_LENGTH / 2,
      y: CRITICAL_RAMP_PIVOT.y,
      z: 0,
    };
    this.physics.createRigidBody({
      objectId: RAMP_ID,
      type: 'static',
      position: rampPosition,
    });
    this.physics.createCollider({
      objectId: 'critical-angle-ramp-collider',
      bodyId: RAMP_ID,
      shape: 'cuboid',
      dimensions: { x: CRITICAL_RAMP_LENGTH / 2, y: RAMP_THICKNESS / 2, z: 0.5 },
      friction,
    });

    this.startPosition = {
      x: pivotX - 1,
      y: CRITICAL_RAMP_PIVOT.y + RAMP_THICKNESS / 2 + CRITICAL_BLOCK_RADIUS,
      z: 0,
    };
    this.physics.createRigidBody({
      objectId: INCLINE_BLOCK_ID,
      type: 'dynamic',
      mass: this.readNumber('mass'),
      canSleep: false,
      position: this.startPosition,
    });
    this.physics.createCollider({
      objectId: 'critical-angle-block-collider',
      bodyId: INCLINE_BLOCK_ID,
      shape: 'ball',
      dimensions: CRITICAL_BLOCK_RADIUS,
      density: 0,
      friction,
    });
  }

  private tiltCriticalRamp(): void {
    const nextTime = this.physics.getSimulationTime() + this.physics.getFixedTimeStep();
    const maxAngle = Math.PI / 2 - 0.01;
    this.angleRadians = Math.min(
      maxAngle,
      nextTime * CRITICAL_TILT_RATE_DEGREES * Math.PI / 180,
    );
    this.currentCriticalAngle = this.angleRadians * 180 / Math.PI;
    const direction = {
      x: Math.cos(this.angleRadians),
      y: -Math.sin(this.angleRadians),
    };
    this.downhillDirection = direction;
    const rampPosition = {
      x: CRITICAL_RAMP_PIVOT.x - CRITICAL_RAMP_LENGTH / 2 * direction.x,
      y: CRITICAL_RAMP_PIVOT.y - CRITICAL_RAMP_LENGTH / 2 * direction.y,
      z: 0,
    };
    this.physics.setPosition(RAMP_ID, rampPosition);
    this.physics.setRotation(RAMP_ID, this.rotationForAngle(this.angleRadians));
  }

  private applyInclineForce(): void {
    const state = this.blockState;
    if (!state) return;
    const gravity = this.readNumber('gravity');
    const angle = this.angleRadians;
    let acceleration = gravity * Math.sin(angle);

    if (this.experimentId === 'incline_with_friction') {
      const friction = this.readNumber('friction');
      if (this.isNonSliding && Math.hypot(state.velocity.x, state.velocity.y) < 1e-8) return;
      const velocityAlongSlope = state.velocity.x * this.downhillDirection.x +
        state.velocity.y * this.downhillDirection.y;
      const frictionDirection = velocityAlongSlope >= 0 ? 1 : -1;
      acceleration -= friction * gravity * Math.cos(angle) * frictionDirection;
    }

    const mass = this.readNumber('mass');
    this.physics.setForce(INCLINE_BLOCK_ID, {
      x: mass * acceleration * this.downhillDirection.x,
      y: mass * acceleration * this.downhillDirection.y,
      z: 0,
    });
  }

  private applyCriticalAngleForce(): void {
    const friction = this.readNumber('staticFriction');
    const gravity = this.readNumber('gravity');
    const threshold = Math.atan(friction);
    if (this.angleRadians <= threshold) {
      this.physics.setForce(INCLINE_BLOCK_ID, { x: 0, y: 0, z: 0 });
      return;
    }

    const acceleration = Math.max(
      0,
      gravity * (
        Math.sin(this.angleRadians) - friction * Math.cos(this.angleRadians)
      ),
    );
    const mass = this.readNumber('mass');
    this.physics.setForce(INCLINE_BLOCK_ID, {
      x: mass * acceleration * this.downhillDirection.x,
      y: mass * acceleration * this.downhillDirection.y,
      z: 0,
    });
  }

  private checkCompletion(): void {
    if (this.completed) return;
    const state = this.blockState;
    if (!state) return;

    if (this.experimentId === 'critical_angle') {
      const velocityAlongSlope = state.velocity.x * this.downhillDirection.x +
        state.velocity.y * this.downhillDirection.y;
      if (velocityAlongSlope > 1e-8) {
        this.complete({ criticalAngleDegrees: this.currentCriticalAngle });
      } else if (this.currentCriticalAngle >= 89) {
        this.complete({ reason: 'maximum ramp angle reached' });
      }
      return;
    }

    const displacement = (state.position.x - this.startPosition.x) * this.downhillDirection.x +
      (state.position.y - this.startPosition.y) * this.downhillDirection.y;
    if (this.isNonSliding) {
      if (this.physics.getSimulationTime() >= NON_SLIDE_OBSERVATION_SECONDS) {
        this.complete({ reason: 'block does not slide', distanceTravelled: displacement });
      }
      return;
    }
    if (displacement >= this.endDistance - this.startDistance) {
      this.events.push({
        type: 'landing',
        objectId: INCLINE_BLOCK_ID,
        objectAId: INCLINE_BLOCK_ID,
        objectBId: RAMP_ID,
        phase: 'started',
        simulationTime: this.physics.getSimulationTime(),
        lifecycleStatus: this.lifecycle,
      });
      this.complete({ distanceTravelled: displacement });
    }
  }

  private complete(data: Record<string, unknown>): void {
    if (this.completed) return;
    this.completed = true;
    this.physics.complete();
    this.events.push({
      type: 'completion',
      objectId: INCLINE_BLOCK_ID,
      simulationTime: this.physics.getSimulationTime(),
      lifecycleStatus: 'COMPLETED',
      data,
    });
  }

  private rotationForAngle(angle: number) {
    return { x: 0, y: 0, z: Math.sin(-angle / 2), w: Math.cos(angle / 2) };
  }

  private readNumber(name: string): number {
    const value = this.config[name];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`Invalid ${this.experimentId} configuration: ${name} must be a finite number.`);
    }
    return value;
  }
}
