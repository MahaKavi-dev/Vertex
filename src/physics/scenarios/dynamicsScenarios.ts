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
  FORCE_PRIMARY_OBJECT_ID,
  FORCE_SECONDARY_OBJECT_ID,
  ForceAndInclineScenario,
} from './forceAndInclineScenarios';

const GROUND_ID = 'ground';
const GROUND_HALF_WIDTH = 5_000;
const GROUND_HALF_THICKNESS = 0.5;
const BODY_HALF_SIZE = 0.2;
const FALLING_RADIUS = 0.05;
const GRAVITY = 9.81;

export type DynamicsExperimentId =
  | 'falling_object'
  | 'constant_force'
  | 'different_masses'
  | 'opposing_forces';

export class DynamicsScenario extends ForceAndInclineScenario implements ExperimentScenario {
  readonly physics: VertexPhysics;
  readonly experimentId: DynamicsExperimentId;
  readonly config: Record<string, unknown>;
  private readonly advanceClock = new ScenarioAdvanceClock();
  private events: PhysicsEvent[] = [];
  private readonly landedObjects = new Set<string>();
  private completionEmitted = false;

  constructor(
    experimentId: DynamicsExperimentId,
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
    this.landedObjects.clear();
    this.completionEmitted = false;
    this.advanceClock.reset();

    const falling = this.experimentId === 'falling_object' || this.experimentId === 'different_masses';
    const gravity = falling ? this.readNumber('gravity', GRAVITY) : 0;
    await this.physics.initialize({
      gravity: { x: 0, y: -gravity, z: 0 },
      completeOnGroundImpact: this.experimentId === 'falling_object',
      maxSimulationDuration: 3_600,
      worldBoundary: {
        min: { x: -10_000, y: -20, z: -10_000 },
        max: { x: 10_000, y: 2_000, z: 10_000 },
      },
    });

    if (falling) {
      this.createGround(0, this.experimentId === 'falling_object' ? 0.99 : 0);
      if (this.experimentId === 'falling_object') {
        this.createFallingBody(
          FORCE_PRIMARY_OBJECT_ID,
          this.readNumber('mass'),
          this.readNumber('initialHeight'),
          -this.readNumber('initialVelocity', 0),
          0,
          0.99,
        );
      } else {
        const height = this.readNumber('initialHeight');
        this.createFallingBody(FORCE_PRIMARY_OBJECT_ID, this.readNumber('mass1'), height, 0, -1);
        this.createFallingBody(FORCE_SECONDARY_OBJECT_ID, this.readNumber('mass2'), height, 0, 1);
      }
      return;
    }

    if (this.experimentId === 'constant_force') this.createGround(0);
    this.createForceBody(
      this.experimentId === 'opposing_forces' ? 0 : BODY_HALF_SIZE,
      this.readNumber('mass'),
    );
  }

  start(): void { this.physics.start(); }
  pause(): void { this.physics.pause(); }
  resume(): void { this.physics.resume(); }
  stop(): void { this.physics.stop(); }
  restart(): void { this.reset(); this.start(); }
  reset(): void {
    this.physics.reset();
    this.events = [];
    this.landedObjects.clear();
    this.completionEmitted = false;
    this.advanceClock.reset();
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
      this.applyConfiguredForce();
      this.physics.step();
      const stepEvents = this.physics.drainEvents();
      this.events.push(...stepEvents);
      for (const event of stepEvents) {
        if (event.type === 'landing' && event.objectId) this.landedObjects.add(event.objectId);
        if (event.type === 'completion') this.completionEmitted = true;
      }
      this.checkCompletion();
    }
    return this.snapshot;
  }

  get snapshot(): PhysicsSnapshot { return this.physics.getSnapshot(); }
  get lifecycle(): SimulationLifecycle { return this.physics.getLifecycle(); }
  getState(): PhysicsSnapshot { return this.snapshot; }
  getTrajectory(): PhysicsTrajectorySample[] { return this.physics.getAllTrajectorySamples(); }
  get primaryState(): PhysicsObjectState | undefined {
    return this.physics.getObjectState(FORCE_PRIMARY_OBJECT_ID);
  }

  drainEvents(): PhysicsEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  private createGround(y: number, restitution = 0): void {
    this.physics.createRigidBody({
      objectId: GROUND_ID,
      type: 'static',
      position: { x: 0, y: y - GROUND_HALF_THICKNESS, z: 0 },
    });
    this.physics.createCollider({
      objectId: 'ground-collider',
      bodyId: GROUND_ID,
      shape: 'cuboid',
      dimensions: { x: GROUND_HALF_WIDTH, y: GROUND_HALF_THICKNESS, z: GROUND_HALF_WIDTH },
      restitution,
      friction: 0,
    });
  }

  private createFallingBody(
    objectId: string,
    mass: number,
    height: number,
    velocityY = 0,
    x = 0,
    restitution = 0,
  ): void {
    this.physics.createRigidBody({
      objectId,
      type: 'dynamic',
      mass,
      canSleep: false,
      position: { x, y: height + FALLING_RADIUS, z: 0 },
      velocity: { x: 0, y: velocityY, z: 0 },
    });
    this.physics.createCollider({
      objectId: `${objectId}-collider`,
      bodyId: objectId,
      shape: 'ball',
      dimensions: FALLING_RADIUS,
      density: 0,
      restitution,
      friction: 0,
    });
  }

  private createForceBody(halfSize: number, mass: number): void {
    this.physics.createRigidBody({
      objectId: FORCE_PRIMARY_OBJECT_ID,
      type: 'dynamic',
      mass,
      canSleep: false,
      position: { x: 0, y: halfSize, z: 0 },
    });
    if (halfSize > 0) {
      this.physics.createCollider({
        objectId: `${FORCE_PRIMARY_OBJECT_ID}-collider`,
        bodyId: FORCE_PRIMARY_OBJECT_ID,
        shape: 'cuboid',
        dimensions: { x: halfSize, y: halfSize, z: halfSize },
        density: 0,
        friction: 0,
      });
    }
  }

  private applyConfiguredForce(): void {
    if (this.experimentId === 'constant_force') {
      const mass = this.readNumber('mass');
      const friction = this.readNumber('friction');
      const force = this.readNumber('appliedForce');
      const frictionLimit = friction * mass * this.readNumber('gravity', GRAVITY);
      if (force > frictionLimit) {
        this.physics.setForce(FORCE_PRIMARY_OBJECT_ID, {
          x: force - frictionLimit,
          y: 0,
          z: 0,
        });
      } else {
        this.physics.setForce(FORCE_PRIMARY_OBJECT_ID, { x: 0, y: 0, z: 0 });
      }
      return;
    }
    if (this.experimentId === 'opposing_forces') {
      this.physics.setForce(FORCE_PRIMARY_OBJECT_ID, {
        x: this.readNumber('force1') - this.readNumber('force2'),
        y: 0,
        z: 0,
      });
    }
  }

  private checkCompletion(): void {
    if (this.completionEmitted) return;
    if (this.experimentId === 'falling_object') return;
    if (this.experimentId === 'different_masses') {
      if (this.landedObjects.has(FORCE_PRIMARY_OBJECT_ID) &&
          this.landedObjects.has(FORCE_SECONDARY_OBJECT_ID)) {
        this.complete(FORCE_PRIMARY_OBJECT_ID);
      }
      return;
    }
    if (this.physics.getSimulationTime() + 1e-9 >= this.readNumber('duration')) {
      const reason = this.experimentId === 'constant_force' &&
        this.readNumber('appliedForce') <=
          this.readNumber('friction') * this.readNumber('mass') * this.readNumber('gravity', GRAVITY)
        ? 'force too small to move'
        : undefined;
      this.complete(FORCE_PRIMARY_OBJECT_ID, reason);
    }
  }

  private complete(objectId: string, reason?: string): void {
    if (this.completionEmitted) return;
    this.physics.complete();
    this.completionEmitted = true;
    const state = this.physics.getObjectState(objectId);
    this.events.push({
      type: 'completion',
      simulationTime: this.physics.getSimulationTime(),
      lifecycleStatus: 'COMPLETED',
      objectId,
      data: {
        reason,
        finalPosition: state?.position,
        finalVelocity: state?.velocity,
      },
    });
  }

  private readNumber(name: string, fallback?: number): number {
    const value = this.config[name];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (fallback !== undefined) return fallback;
    throw new Error(`Invalid ${this.experimentId} configuration: ${name} must be a finite number.`);
  }
}
