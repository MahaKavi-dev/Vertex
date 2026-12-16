import type { ProjectileMotionConfig } from '../../modules/physics/types/experiment';
import { VertexPhysics } from '../VertexPhysics';
import type { PhysicsEvent, PhysicsObjectState, PhysicsSnapshot, SimulationLifecycle } from '../types';
import type { ExperimentScenario } from './ExperimentScenario';

export const PROJECTILE_OBJECT_ID = 'projectile';
const GROUND_OBJECT_ID = 'ground';
const PROJECTILE_RADIUS = 0.18;

export interface ProjectileMotionScenarioOptions {
  fixedTimeStep?: number;
  duration?: number;
  completeOnGroundImpact?: boolean;
}

/**
 * A reusable Rapier-backed projectile experiment. It consumes M3's configuration
 * but deliberately returns raw state/events rather than measurements or results.
 */
export class ProjectileMotionScenario implements ExperimentScenario {
  readonly physics: VertexPhysics;
  private events: PhysicsEvent[] = [];
  private landingEmitted = false;
  private readonly config: ProjectileMotionConfig;
  private readonly options: ProjectileMotionScenarioOptions;

  constructor(
    config: ProjectileMotionConfig,
    physics = new VertexPhysics(),
    options: ProjectileMotionScenarioOptions = {},
  ) {
    this.config = { ...config };
    this.physics = physics;
    this.options = { ...options };
  }

  async initialize(): Promise<void> {
    if (this.options.duration !== undefined && (!Number.isFinite(this.options.duration) || this.options.duration <= 0)) {
      throw new Error('duration must be a finite number greater than zero.');
    }
    this.events = [];
    this.landingEmitted = false;
    const angle = this.config.launchAngle * Math.PI / 180;
    await this.physics.initialize({
      gravity: { x: 0, y: -this.config.gravity, z: 0 },
      fixedTimeStep: this.options.fixedTimeStep,
    });
    this.physics.createRigidBody({
      objectId: GROUND_OBJECT_ID, type: 'static', position: { x: 0, y: -0.05, z: 0 },
    });
    this.physics.createCollider({
      objectId: 'ground-collider', bodyId: GROUND_OBJECT_ID, shape: 'cuboid',
      dimensions: { x: 1_000, y: 0.05, z: 1_000 }, restitution: 0, friction: 0.8,
    });
    if (this.config.initialHeight > 0) {
      this.physics.createRigidBody({
        objectId: 'platform', type: 'static', position: { x: -1.05, y: this.config.initialHeight / 2, z: 0 },
      });
      this.physics.createCollider({
        objectId: 'platform-collider', bodyId: 'platform', shape: 'cuboid',
        dimensions: { x: 1.0, y: this.config.initialHeight / 2, z: 1.0 }, restitution: 0, friction: 0.8,
      });
    }
    this.physics.createRigidBody({
      objectId: PROJECTILE_OBJECT_ID, type: 'dynamic', mass: this.config.mass,
      position: { x: 0, y: this.config.initialHeight + PROJECTILE_RADIUS, z: 0 },
      velocity: {
        x: this.config.initialVelocity * Math.cos(angle),
        y: this.config.initialVelocity * Math.sin(angle), z: 0,
      },
    });
    this.physics.createCollider({
      objectId: 'projectile-collider', bodyId: PROJECTILE_OBJECT_ID, shape: 'ball',
      dimensions: PROJECTILE_RADIUS, restitution: 0, friction: 0.8,
    });
  }

  start(): void { this.physics.start(); }
  pause(): void { this.physics.pause(); }
  resume(): void { this.physics.resume(); }
  stop(): void { this.physics.stop(); }
  restart(): void { this.physics.restart(); }
  reset(): void { this.physics.reset(); this.events = []; this.landingEmitted = false; }
  dispose(): void { this.physics.dispose(); }

  step(steps = 1): PhysicsSnapshot {
    if (this.lifecycle !== 'RUNNING') return this.snapshot;
    for (let index = 0; index < steps && this.lifecycle === 'RUNNING'; index += 1) {
      this.applyAirResistance();
      this.physics.step();
      const events = this.physics.drainEvents();
      this.events.push(...events);
      const adapterLanding = events.some((event) =>
        event.type === 'landing' &&
        (event.objectId === PROJECTILE_OBJECT_ID ||
          event.objectAId === PROJECTILE_OBJECT_ID ||
          event.objectBId === PROJECTILE_OBJECT_ID),
      );
if (this.options.completeOnGroundImpact !== false && adapterLanding) {
  for (const event of events) {
    if (event.type !== 'landing') continue;
    event.simulationTime -= (this.options.fixedTimeStep ?? 1 / 60) / 2;
  }
  this.landingEmitted = true;
  if (this.lifecycle === 'RUNNING') this.physics.complete();
} else if (
  this.options.completeOnGroundImpact !== false &&
  !events.some((event) => event.type === 'landing') &&
  events.some(
    (event) =>
      event.type === 'collision' &&
      (
        (event.objectAId === PROJECTILE_OBJECT_ID &&
          event.objectBId === GROUND_OBJECT_ID) ||
        (event.objectAId === GROUND_OBJECT_ID &&
          event.objectBId === PROJECTILE_OBJECT_ID)
      ) &&
      event.phase === 'started' &&
      (() => {
        const data = event.data as { velocitiesBefore?: Record<string, { y: number }> } | undefined;
        return (data?.velocitiesBefore?.[PROJECTILE_OBJECT_ID]?.y ?? this.projectileState?.velocity.y ?? 1) <= 0;
      })()
  )
) {
  if (!this.landingEmitted) {
    this.events.push({
      type: 'landing',
      simulationTime: this.physics.getSimulationTime(),
      lifecycleStatus: this.physics.getLifecycle(),
      objectAId: PROJECTILE_OBJECT_ID,
      objectBId: GROUND_OBJECT_ID,
      phase: 'started',
      data: {
        preImpact: {
          simulationTime: this.physics.getSimulationTime(),
          position: { ...this.projectileState?.position ?? { x: 0, y: 0, z: 0 } },
          velocity: { ...this.projectileState?.velocity ?? { x: 0, y: 0, z: 0 } },
        },
      },
    });

    this.landingEmitted = true;
  }

  if (this.lifecycle === 'RUNNING') this.physics.complete();
}
      if (this.options.duration !== undefined && this.physics.getSimulationTime() >= this.options.duration) {
        if (this.lifecycle === 'RUNNING') this.physics.complete();
      }
    }
    return this.snapshot;
  }

  get snapshot(): PhysicsSnapshot {
    const snapshot = this.physics.getSnapshot();
    const state = this.projectileState;
    if (!state) return snapshot;
    return {
      ...snapshot,
      channels: {
        ...state.channels,
        angle: this.config.launchAngle * Math.PI / 180,
      },
    };
  }
  getState(): PhysicsSnapshot { return this.snapshot; }
  getTrajectory() { return this.physics.getAllTrajectorySamples(); }
  get lifecycle(): SimulationLifecycle { return this.physics.getLifecycle(); }
  get projectileState(): PhysicsObjectState | undefined { return this.physics.getObjectState(PROJECTILE_OBJECT_ID); }
  drainEvents(): PhysicsEvent[] {
    const events = this.events;
    this.events = [];
    let landingSeen = false;
    return events.filter((event) => {
      if (event.type !== 'landing') return true;
      if (landingSeen) return false;
      landingSeen = true;
      return true;
    });
  }

  private applyAirResistance(): void {
    if (this.config.airResistance === 0) return;
    const velocity = this.projectileState?.velocity;
    if (!velocity) return;
    this.physics.applyForce(PROJECTILE_OBJECT_ID, {
      x: -this.config.airResistance * velocity.x,
      y: -this.config.airResistance * velocity.y,
      z: -this.config.airResistance * velocity.z,
    });
  }

}
