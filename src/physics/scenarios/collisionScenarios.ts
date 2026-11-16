import { VertexPhysics } from '../VertexPhysics';
import type {
  PhysicsEvent,
  PhysicsObjectState,
  PhysicsPreImpactState,
  PhysicsSnapshot,
  PhysicsTrajectorySample,
  SimulationLifecycle,
} from '../types';
import { ScenarioAdvanceClock, type ExperimentScenario } from './ExperimentScenario';

export const COLLISION_PRIMARY_OBJECT_ID = 'primary_body';
export const COLLISION_SECONDARY_OBJECT_ID = 'secondary_body';
export const COLLISION_WALL_OBJECT_ID = 'wall';
const BALL_RADIUS = 0.25;
const WALL_HALF_WIDTH = 0.1;
const COLLISION_SETTLE_SECONDS = 0.25;
const WALL_REBOUND_DISTANCE = 0.5;
const WALL_OBSERVATION_SECONDS = 10;

export type CollisionExperimentId =
  | 'elastic_collision'
  | 'inelastic_collision'
  | 'ball_vs_wall';

export interface CollisionBodyState {
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
}

export interface CollisionMeasurement {
  preImpact: Record<string, PhysicsPreImpactState>;
  postImpact: Record<string, CollisionBodyState>;
  simulationTime: number;
}

export class CollisionScenario implements ExperimentScenario {
  readonly physics: VertexPhysics;
  readonly experimentId: CollisionExperimentId;
  readonly config: Record<string, unknown>;
  private readonly advanceClock = new ScenarioAdvanceClock();
  private events: PhysicsEvent[] = [];
  private impact?: CollisionMeasurement;
  private contactStopped = false;
  private completionEmitted = false;
  private impactTime?: number;

  constructor(
    experimentId: CollisionExperimentId,
    configuration: Record<string, unknown>,
    physics = new VertexPhysics(),
  ) {
    this.experimentId = experimentId;
    this.config = { ...configuration };
    this.physics = physics;
  }

  async initialize(): Promise<void> {
    this.events = [];
    this.impact = undefined;
    this.contactStopped = false;
    this.completionEmitted = false;
    this.impactTime = undefined;
    this.advanceClock.reset();

    await this.physics.initialize({
      gravity: { x: 0, y: 0, z: 0 },
      completeOnGroundImpact: false,
      maxSimulationDuration: 3_600,
      worldBoundary: {
        min: { x: -100_000, y: -100, z: -100 },
        max: { x: 100_000, y: 100, z: 100 },
      },
    });

    if (this.experimentId === 'ball_vs_wall') {
      this.createWallScenario();
      return;
    }

    const mass1 = this.readNumber('mass1');
    const mass2 = this.readNumber('mass2');
    const velocity1 = this.readNumber('velocity1');
    const velocity2 = this.readNumber('velocity2');
    const approaching = velocity1 > velocity2;
    const firstX = approaching ? -2 : 2;
    const secondX = -firstX;
    const restitution = this.experimentId === 'elastic_collision'
      ? 1
      : this.readRestitution(0.99);
    this.createBall(COLLISION_PRIMARY_OBJECT_ID, mass1, firstX, velocity1, restitution);
    this.createBall(COLLISION_SECONDARY_OBJECT_ID, mass2, secondX, velocity2, restitution);
  }

  start(): void { this.physics.start(); }
  pause(): void { this.physics.pause(); }
  resume(): void { this.physics.resume(); }
  stop(): void { this.physics.stop(); }
  restart(): void { this.reset(); this.start(); }
  reset(): void {
    this.physics.reset();
    this.events = [];
    this.impact = undefined;
    this.contactStopped = false;
    this.completionEmitted = false;
    this.impactTime = undefined;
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
      const before = this.getBodyStates();
      this.physics.step();
      const stepEvents = this.physics.drainEvents();
      this.events.push(...stepEvents);
      for (const event of stepEvents) {
        if (event.type !== 'collision') continue;
        if (event.phase === 'started' && !this.impact) this.recordImpact(event, before);
        if (event.phase === 'stopped') this.contactStopped = true;
      }
      this.checkCompletion();
    }
    return this.snapshot;
  }

  get snapshot(): PhysicsSnapshot { return this.physics.getSnapshot(); }
  get lifecycle(): SimulationLifecycle { return this.physics.getLifecycle(); }
  getState(): PhysicsSnapshot { return this.snapshot; }
  getTrajectory(): PhysicsTrajectorySample[] { return this.physics.getAllTrajectorySamples(); }
  get impactMeasurement(): CollisionMeasurement | undefined { return this.impact; }
  get primaryState(): PhysicsObjectState | undefined {
    return this.physics.getObjectState(COLLISION_PRIMARY_OBJECT_ID);
  }
  get secondaryState(): PhysicsObjectState | undefined {
    return this.physics.getObjectState(COLLISION_SECONDARY_OBJECT_ID);
  }

  drainEvents(): PhysicsEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  private createWallScenario(): void {
    const mass = this.readNumber('mass');
    const velocity = this.readNumber('initialVelocity');
    const restitution = this.readRestitution(1);
    this.physics.createRigidBody({
      objectId: COLLISION_WALL_OBJECT_ID,
      type: 'static',
      position: { x: 0, y: 0, z: 0 },
    });
    this.physics.createCollider({
      objectId: 'wall-collider',
      bodyId: COLLISION_WALL_OBJECT_ID,
      shape: 'cuboid',
      dimensions: { x: WALL_HALF_WIDTH, y: 5, z: 5 },
      restitution,
      friction: 0,
    });
    this.createBall(COLLISION_PRIMARY_OBJECT_ID, mass, -2, velocity, restitution);
  }

  private createBall(
    objectId: string,
    mass: number,
    x: number,
    velocityX: number,
    restitution: number,
  ): void {
    this.physics.createRigidBody({
      objectId,
      type: 'dynamic',
      mass,
      canSleep: false,
      position: { x, y: 0, z: 0 },
      velocity: { x: velocityX, y: 0, z: 0 },
    });
    this.physics.createCollider({
      objectId: `${objectId}-collider`,
      bodyId: objectId,
      shape: 'ball',
      dimensions: BALL_RADIUS,
      density: 0,
      restitution,
      friction: 0,
    });
  }

  private getBodyStates(): Record<string, PhysicsObjectState> {
    const states: Record<string, PhysicsObjectState> = {};
    for (const objectId of [
      COLLISION_PRIMARY_OBJECT_ID,
      COLLISION_SECONDARY_OBJECT_ID,
      COLLISION_WALL_OBJECT_ID,
    ]) {
      const state = this.physics.getObjectState(objectId);
      if (state) states[objectId] = state;
    }
    return states;
  }

  private recordImpact(
    event: PhysicsEvent,
    before: Record<string, PhysicsObjectState>,
  ): void {
    const preImpact: Record<string, PhysicsPreImpactState> = {};
    for (const objectId of [event.objectAId, event.objectBId]) {
      if (!objectId) continue;
      const state = before[objectId];
      if (!state) continue;
      preImpact[objectId] = {
        position: { ...state.position },
        velocity: { ...state.velocity },
        simulationTime: state.simulationTime,
      };
    }
    const postImpact: Record<string, CollisionBodyState> = {};
    for (const objectId of Object.keys(preImpact)) {
      const state = this.physics.getObjectState(objectId);
      if (state) {
        postImpact[objectId] = {
          position: { ...state.position },
          velocity: { ...state.velocity },
        };
      }
    }
    this.impact = {
      preImpact,
      postImpact,
      simulationTime: this.physics.getSimulationTime(),
    };
    this.impactTime = this.physics.getSimulationTime();
  }

  private checkCompletion(): void {
    if (this.completionEmitted) return;
    if (!this.impact || this.impactTime === undefined) return;
    const elapsedSinceImpact = this.physics.getSimulationTime() - this.impactTime;

    if (this.experimentId === 'ball_vs_wall') {
      const state = this.primaryState;
      if (!state) return;
      const hasReboundedDistance =
        state.position.x <= -WALL_HALF_WIDTH - BALL_RADIUS - WALL_REBOUND_DISTANCE;
      if (hasReboundedDistance || elapsedSinceImpact >= WALL_OBSERVATION_SECONDS) {
        this.complete(hasReboundedDistance ? undefined : 'rebound distance not reached');
      }
      return;
    }

    if (this.experimentId === 'inelastic_collision') {
      if (this.contactStopped || elapsedSinceImpact >= COLLISION_SETTLE_SECONDS) this.complete();
      return;
    }
    if (this.contactStopped && this.areBodiesSeparating()) this.complete();
  }

  private areBodiesSeparating(): boolean {
    const first = this.primaryState;
    const second = this.secondaryState;
    if (!first || !second) return false;
    const positionDelta = second.position.x - first.position.x;
    const velocityDelta = second.velocity.x - first.velocity.x;
    return positionDelta * velocityDelta > 0;
  }

  private complete(reason?: string): void {
    if (this.completionEmitted) return;
    this.completionEmitted = true;
    this.physics.complete();
    this.events.push({
      type: 'completion',
      simulationTime: this.physics.getSimulationTime(),
      lifecycleStatus: 'COMPLETED',
      objectId: COLLISION_PRIMARY_OBJECT_ID,
      data: { reason },
    });
  }

  private readNumber(name: string): number {
    const value = this.config[name];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`Invalid ${this.experimentId} configuration: ${name} must be a finite number.`);
    }
    return value;
  }

  private readRestitution(maximum: number): number {
    const restitution = this.readNumber('restitution');
    if (restitution < 0 || restitution > maximum) {
      throw new Error(`Invalid ${this.experimentId} configuration: restitution must be between 0 and ${maximum}.`);
    }
    return restitution;
  }
}
