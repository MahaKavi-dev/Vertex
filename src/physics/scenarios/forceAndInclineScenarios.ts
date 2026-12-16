import { VertexPhysics } from '../VertexPhysics';
import type { ExperimentScenario } from './ExperimentScenario';
import type { PhysicsEvent, PhysicsObjectState, PhysicsSnapshot, SimulationLifecycle } from '../types';

export const FORCE_PRIMARY_OBJECT_ID = 'primary_body';
export const FORCE_SECONDARY_OBJECT_ID = 'secondary_body';
export const INCLINE_OBJECT_ID = 'incline';
export const INCLINE_BLOCK_ID = 'incline_block';

const FORCE_GROUND_OBJECT_ID = 'ground';
const BLOCK_RADIUS = 0.05;
const RAMP_THICKNESS = 0.1;
const ANGULAR_EPSILON = 1e-9;

export type ForceAndInclineExperimentId =
  | 'falling_object'
  | 'constant_force'
  | 'different_masses'
  | 'opposing_forces'
  | 'frictionless_incline'
  | 'incline_with_friction'
  | 'critical_angle';

export interface InclineConfiguration {
  mass: number;
  angle: number;
  length: number;
  gravity: number;
  friction: number;
}

export interface InclineSetup {
  angleRadians: number;
  downhillDirection: { x: number; y: number };
  acceleration: number;
  verticalOffset: number;
  startDistance: number;
  endDistance: number;
}

/** Adds a ramp and block, returning the ideal acceleration down the ramp. */
export function createIncline(
  physics: VertexPhysics,
  configuration: InclineConfiguration,
): InclineSetup {
  const angleRadians = configuration.angle * Math.PI / 180;
  const downhillDirection = { x: Math.cos(angleRadians), y: -Math.sin(angleRadians) };
  const acceleration = Math.max(
    0,
    configuration.gravity * (
      Math.sin(angleRadians) - configuration.friction * Math.cos(angleRadians)
    ),
  );
  const verticalOffset = configuration.length / 2 * Math.sin(angleRadians) + 1;
  const startDistance = -configuration.length / 2 + BLOCK_RADIUS * 2;
  const endDistance = configuration.length / 2 - BLOCK_RADIUS * 2;
  const rotation = {
    x: 0,
    y: 0,
    z: Math.sin(-angleRadians / 2),
    w: Math.cos(angleRadians / 2),
  };
  const startPosition = {
    x: startDistance * downhillDirection.x + Math.sin(angleRadians) * (RAMP_THICKNESS / 2 + BLOCK_RADIUS),
    y: verticalOffset + startDistance * downhillDirection.y + Math.cos(angleRadians) * (RAMP_THICKNESS / 2 + BLOCK_RADIUS),
    z: 0,
  };

  physics.createRigidBody({
    objectId: INCLINE_OBJECT_ID,
    type: 'static',
    position: { x: 0, y: verticalOffset, z: 0 },
    rotation,
  });
  physics.createCollider({
    objectId: 'incline-collider',
    bodyId: INCLINE_OBJECT_ID,
    shape: 'cuboid',
    dimensions: { x: configuration.length / 2, y: RAMP_THICKNESS / 2, z: 0.5 },
    friction: 0,
  });
  physics.createRigidBody({
    objectId: INCLINE_BLOCK_ID,
    type: 'dynamic',
    mass: configuration.mass,
    position: startPosition,
  });

  return { angleRadians, downhillDirection, acceleration, verticalOffset, startDistance, endDistance };
}

export class ForceAndInclineScenario implements ExperimentScenario {
  readonly physics: VertexPhysics;
  readonly experimentId: ForceAndInclineExperimentId;
  readonly config: Record<string, unknown>;
  private events: PhysicsEvent[] = [];
  private landedObjects = new Set<string>();
  private inclineSetup?: InclineSetup;
  private completed = false;
  private forceApplied = false;
  private slipStartEmitted = false;

  constructor(
    experimentId: ForceAndInclineExperimentId,
    configuration: Record<string, unknown>,
    physics = new VertexPhysics(),
  ) {
    this.experimentId = experimentId;
    this.config = { ...configuration };
    this.physics = physics;
  }

  async initialize(): Promise<void> {
    this.events = [];
    this.landedObjects = new Set();
    this.inclineSetup = undefined;
    this.completed = false;
    this.forceApplied = false;
    this.slipStartEmitted = false;
    this.slipStartEmitted = false;

    const gravity = this.readNumber('gravity', 9.81);
    await this.physics.initialize({
      gravity: this.experimentId === 'falling_object' || this.experimentId === 'different_masses'
        ? { x: 0, y: -gravity, z: 0 }
        : { x: 0, y: 0, z: 0 },
    });

    if (this.experimentId === 'falling_object') {
      this.createGround();
      this.createFallingBody(
        FORCE_PRIMARY_OBJECT_ID,
        this.readNumber('mass'),
        this.readNumber('initialHeight'),
        0,
        this.readNumber('initialVelocity'),
      );
      return;
    }

    if (this.experimentId === 'different_masses') {
      this.createGround();
      const height = this.readNumber('initialHeight');
      this.createFallingBody(FORCE_PRIMARY_OBJECT_ID, this.readNumber('mass1'), height, -1);
      this.createFallingBody(FORCE_SECONDARY_OBJECT_ID, this.readNumber('mass2'), height, 1);
      return;
    }

    if (this.experimentId === 'constant_force' || this.experimentId === 'opposing_forces') {
      this.physics.createRigidBody({
        objectId: FORCE_PRIMARY_OBJECT_ID,
        type: 'dynamic',
        mass: this.readNumber('mass'),
        position: { x: 0, y: 0, z: 0 },
      });
      return;
    }

    this.inclineSetup = this.initializeIncline(gravity);
  }

  start(): void { this.physics.start(); }
  pause(): void { this.physics.pause(); }
  resume(): void { this.physics.resume(); }
  stop(): void { this.physics.stop(); }
  restart(): void { this.reset(); this.start(); }
  reset(): void {
    this.physics.reset();
    this.events = [];
    this.landedObjects = new Set();
    this.completed = false;
    this.forceApplied = false;
  }
  dispose(): void { this.physics.dispose(); }

  step(steps = 1): PhysicsSnapshot {
    if (this.lifecycle !== 'RUNNING') return this.snapshot;

    for (let index = 0; index < steps && this.lifecycle === 'RUNNING'; index += 1) {
      this.applyConfiguredForce();
      this.physics.step();
      const events = this.physics.drainEvents();
      this.events.push(...events);
      for (const event of events) {
        if (event.type === 'landing' && event.objectId) this.landedObjects.add(event.objectId);
      }
      this.checkCompletion();
    }

    return this.snapshot;
  }

  get snapshot(): PhysicsSnapshot {
    const snapshot = this.physics.getSnapshot();
    const state = this.physics.getObjectState(
      this.experimentId === 'falling_object' ? FORCE_PRIMARY_OBJECT_ID
        : this.experimentId === 'different_masses' ? FORCE_PRIMARY_OBJECT_ID
        : this.inclineSetup ? INCLINE_BLOCK_ID
        : FORCE_PRIMARY_OBJECT_ID,
    );
    if (!state) return snapshot;
    const channels = { ...state.channels };
    if (this.inclineSetup) {
      const distance = state.position.x * this.inclineSetup.downhillDirection.x
        + (state.position.y - this.inclineSetup.verticalOffset) * this.inclineSetup.downhillDirection.y
        - this.inclineSetup.startDistance;
      channels.distanceAlongPath = Math.max(0, distance);
      channels.angle = this.inclineSetup.angleRadians;
    }
    return { ...snapshot, channels };
  }
  getState(): PhysicsSnapshot { return this.snapshot; }
  getTrajectory() { return this.physics.getAllTrajectorySamples(); }
  get lifecycle(): SimulationLifecycle { return this.physics.getLifecycle(); }

  drainEvents(): PhysicsEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  private initializeIncline(gravity: number): InclineSetup {
    const mass = this.readNumber('mass');
    const friction = this.experimentId === 'critical_angle'
      ? this.readNumber('staticFriction')
      : this.readNumber('friction');
    const criticalAngle = Math.atan(friction) * 180 / Math.PI;
    const angle = this.experimentId === 'critical_angle'
      ? this.readOptionalNumber('angle') ?? criticalAngle
      : this.readNumber('angle');
    const length = this.experimentId === 'critical_angle'
      ? this.readOptionalNumber('length') ?? 10
      : this.readNumber('length');

    const setup = createIncline(this.physics, { mass, angle, length, gravity, friction });
    if (this.experimentId === 'critical_angle' && Math.abs(angle - criticalAngle) < ANGULAR_EPSILON) {
      setup.acceleration = 0;
    }
    return setup;
  }

  private createGround(): void {
    this.physics.createRigidBody({
      objectId: FORCE_GROUND_OBJECT_ID,
      type: 'static',
      position: { x: 0, y: -0.05, z: 0 },
    });
    this.physics.createCollider({
      objectId: 'ground-collider',
      bodyId: FORCE_GROUND_OBJECT_ID,
      shape: 'cuboid',
      dimensions: { x: 1_000, y: 0.05, z: 1_000 },
      friction: 0,
    });
  }

  private createFallingBody(
    objectId: string,
    mass: number,
    height: number,
    xPosition = 0,
    initialVelocity = 0,
  ): void {
    this.physics.createRigidBody({
      objectId,
      type: 'dynamic',
      mass,
      position: { x: xPosition, y: height + BLOCK_RADIUS, z: 0 },
      velocity: { x: 0, y: -Math.abs(initialVelocity), z: 0 },
    });
    this.physics.createCollider({
      objectId: `${objectId}-collider`,
      bodyId: objectId,
      shape: 'ball',
      dimensions: BLOCK_RADIUS,
      friction: 0,
    });
  }

  private applyConfiguredForce(): void {
    if (this.forceApplied) return;

    if (this.experimentId === 'constant_force') {
      const mass = this.readNumber('mass');
      const appliedForce = this.readNumber('appliedForce');
      const frictionCoefficient = this.readOptionalNumber('friction') ?? 0;
      const gravity = this.readNumber('gravity', 9.81);
      const limitingFriction = frictionCoefficient * mass * gravity;
      const netForce = Math.max(0, appliedForce - limitingFriction);
      this.physics.applyForce(FORCE_PRIMARY_OBJECT_ID, { x: netForce, y: 0, z: 0 });
      this.forceApplied = true;
      return;
    }

    if (this.experimentId === 'opposing_forces') {
      const netForce = this.readNumber('force1') - this.readNumber('force2');
      this.physics.applyForce(FORCE_PRIMARY_OBJECT_ID, { x: netForce, y: 0, z: 0 });
      this.forceApplied = true;
      return;
    }

    if (this.inclineSetup) {
      if (this.inclineSetup.acceleration > 0) {
        const force = this.readNumber('mass') * this.inclineSetup.acceleration;
        this.physics.applyForce(INCLINE_BLOCK_ID, {
          x: force * this.inclineSetup.downhillDirection.x,
          y: force * this.inclineSetup.downhillDirection.y,
          z: 0,
        });
      }
      this.forceApplied = true;
    }
  }

  private checkCompletion(): void {
    if (this.completed) return;
    if (this.experimentId === 'falling_object' || this.experimentId === 'different_masses') {
      const expectedLandings = this.experimentId === 'different_masses' ? 2 : 1;
      for (const objectId of this.experimentId === 'different_masses'
        ? [FORCE_PRIMARY_OBJECT_ID, FORCE_SECONDARY_OBJECT_ID]
        : [FORCE_PRIMARY_OBJECT_ID]) {
        const state = this.physics.getObjectState(objectId);
        if (state && state.position.y <= BLOCK_RADIUS + 0.01 && state.velocity.y <= 0) {
          this.emitLanding(state, FORCE_GROUND_OBJECT_ID);
        }
      }
      if (this.landedObjects.size >= expectedLandings) this.emitCompletion(FORCE_PRIMARY_OBJECT_ID);
      return;
    }

    if (this.inclineSetup) {
      const state = this.physics.getObjectState(INCLINE_BLOCK_ID);
      if (!state) return;
      if (
        this.experimentId === 'critical_angle' &&
        !this.slipStartEmitted &&
        this.inclineSetup.acceleration > 0 &&
        Math.hypot(state.velocity.x, state.velocity.y, state.velocity.z) > 1e-6
      ) {
        this.slipStartEmitted = true;
        this.events.push({
          type: 'slip_start',
          simulationTime: this.physics.getSimulationTime(),
          lifecycleStatus: this.physics.getLifecycle(),
          objectId: INCLINE_BLOCK_ID,
          data: { angle: this.inclineSetup.angleRadians },
        });
      }
      const distance = state.position.x * this.inclineSetup.downhillDirection.x
        + (state.position.y - this.inclineSetup.verticalOffset) * this.inclineSetup.downhillDirection.y;
      if (distance >= this.inclineSetup.endDistance) {
        this.emitLanding(state, INCLINE_OBJECT_ID);
        this.emitCompletion(INCLINE_BLOCK_ID);
        return;
      }
      if (
        this.experimentId === 'critical_angle' &&
        this.physics.getSimulationTime() >= (this.readOptionalNumber('duration') ?? 1) - 1e-9
      ) {
        this.emitCompletion(INCLINE_BLOCK_ID);
      }
      return;
    }

    if (this.physics.getSimulationTime() >= this.readNumber('duration') - 1e-9) {
      this.emitCompletion(FORCE_PRIMARY_OBJECT_ID);
    }
  }

  private emitLanding(state: PhysicsObjectState, rampOrGroundId: string): void {
    if (this.landedObjects.has(state.objectId)) return;
    this.landedObjects.add(state.objectId);
    this.events.push({
      type: 'landing',
      simulationTime: this.physics.getSimulationTime(),
      lifecycleStatus: this.physics.getLifecycle(),
      objectAId: state.objectId,
      objectBId: rampOrGroundId,
      phase: 'started',
      data: {
        preImpact: {
          simulationTime: this.physics.getSimulationTime(),
          position: { ...state.position },
          velocity: { ...state.velocity },
        },
      },
    });
  }

  private emitCompletion(objectId: string): void {
    if (this.completed) return;
    this.completed = true;
    if (this.lifecycle === 'RUNNING') this.physics.complete();
    this.events.push({
      type: 'completion',
      simulationTime: this.physics.getSimulationTime(),
      lifecycleStatus: 'COMPLETED',
      objectId,
      data: { reason: 'experiment completion condition reached' },
    });
  }

  private readNumber(name: string, fallback?: number): number {
    const value = this.config[name];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (fallback !== undefined) return fallback;
    throw new Error(`Invalid ${this.experimentId} configuration: ${name} must be a finite number.`);
  }

  private readOptionalNumber(name: string): number | undefined {
    const value = this.config[name];
    if (value === undefined) return undefined;
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`Invalid ${this.experimentId} configuration: ${name} must be a finite number.`);
    }
    return value;
  }
}
