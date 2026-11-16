import type { ProjectileMotionConfig } from '../../modules/physics/types/experiment';
import { VertexPhysics } from '../VertexPhysics';
import type { PhysicsEvent, PhysicsObjectState, PhysicsSnapshot, SimulationLifecycle } from '../types';
import { ScenarioAdvanceClock, type ExperimentScenario } from './ExperimentScenario';

export const PROJECTILE_OBJECT_ID = 'projectile';
const GROUND_OBJECT_ID = 'ground';
const PROJECTILE_RADIUS = 0.18;

export interface ProjectileMotionScenarioOptions {
  fixedTimeStep?: number;
  duration?: number;
  completeOnGroundImpact?: boolean;
  experimentId?: string;
}

/**
 * A reusable Rapier-backed projectile experiment. It consumes M3's configuration
 * but deliberately returns raw state/events rather than measurements or results.
 */
export class ProjectileMotionScenario implements ExperimentScenario {
  readonly physics: VertexPhysics;
  private readonly advanceClock = new ScenarioAdvanceClock();
  private events: PhysicsEvent[] = [];
  private readonly config: ProjectileMotionConfig;
  private readonly options: ProjectileMotionScenarioOptions;
  private readonly experimentId: string;

  constructor(
    config: ProjectileMotionConfig,
    physics = new VertexPhysics(),
    options: ProjectileMotionScenarioOptions = {},
  ) {
    this.config = { ...config };
    this.physics = physics;
    this.options = { ...options };
    this.experimentId = options.experimentId ?? 'projectile_motion';
  }

  async initialize(): Promise<void> {
    if (this.options.duration !== undefined && (!Number.isFinite(this.options.duration) || this.options.duration <= 0)) {
      throw new Error('duration must be a finite number greater than zero.');
    }
    this.events = [];
    this.advanceClock.reset();
    const angle = this.launchAngle * Math.PI / 180;
    await this.physics.initialize({
      gravity: { x: 0, y: -this.config.gravity, z: 0 },
      fixedTimeStep: this.options.fixedTimeStep,
      completeOnGroundImpact: this.options.completeOnGroundImpact,
      maxSimulationDuration: 10_000,
      worldBoundary: {
        min: { x: -100_000, y: -20, z: -10_000 },
        max: { x: 100_000, y: 250_000, z: 10_000 },
      },
    });
    this.physics.createRigidBody({
      objectId: GROUND_OBJECT_ID, type: 'static', position: { x: 0, y: -1, z: 0 },
    });
    this.physics.createCollider({
      objectId: 'ground-collider', bodyId: GROUND_OBJECT_ID, shape: 'cuboid',
      dimensions: { x: 100_000, y: 1, z: 100_000 }, restitution: 0, friction: 0.8,
    });
    if (this.config.initialHeight > 0) {
      this.physics.createRigidBody({
        objectId: 'platform',
        type: 'static',
        position: { x: -(1 + PROJECTILE_RADIUS + 0.05), y: this.config.initialHeight / 2, z: 0 },
      });
      this.physics.createCollider({
        objectId: 'platform-collider', bodyId: 'platform', shape: 'cuboid',
        dimensions: { x: 1.0, y: this.config.initialHeight / 2, z: 1.0 }, restitution: 0, friction: 0.8,
      });
    }
    this.physics.createRigidBody({
      objectId: PROJECTILE_OBJECT_ID, type: 'dynamic', mass: this.config.mass,
      canSleep: false,
      position: {
        x: 0,
        y: this.config.initialHeight + PROJECTILE_RADIUS +
          (this.experimentId !== 'projectile_motion' &&
            this.config.initialHeight === 0 &&
            this.config.initialVelocity > 0 ? 0.01 : 0),
        z: 0,
      },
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
  restart(): void { this.advanceClock.reset(); this.physics.restart(); }
  reset(): void {
    this.physics.reset();
    this.events = [];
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
      this.applyAirResistance();
      this.physics.step();
      const events = this.physics.drainEvents();
      this.events.push(...events);
      if (
        this.options.duration !== undefined &&
        this.physics.getSimulationTime() >= this.options.duration &&
        this.lifecycle === 'RUNNING'
      ) {
        this.physics.complete();
        this.events.push({
          type: 'completion',
          objectId: PROJECTILE_OBJECT_ID,
          simulationTime: this.physics.getSimulationTime(),
          lifecycleStatus: 'COMPLETED',
        });
      }
    }
    return this.snapshot;
  }

  get snapshot(): PhysicsSnapshot { return this.physics.getSnapshot(); }
  getState(): PhysicsSnapshot { return this.snapshot; }
  getTrajectory() { return this.physics.getAllTrajectorySamples(); }
  get lifecycle(): SimulationLifecycle { return this.physics.getLifecycle(); }
  get projectileState(): PhysicsObjectState | undefined { return this.physics.getObjectState(PROJECTILE_OBJECT_ID); }
  drainEvents(): PhysicsEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  private applyAirResistance(): void {
    if (this.experimentId !== 'projectile_motion') return;
    if (this.config.airResistance === 0) return;
    const velocity = this.projectileState?.velocity;
    if (!velocity) return;
    this.physics.applyForce(PROJECTILE_OBJECT_ID, {
      x: -this.config.airResistance * velocity.x,
      y: -this.config.airResistance * velocity.y,
      z: -this.config.airResistance * velocity.z,
    });
  }

  private get launchAngle(): number {
    if (this.experimentId === 'horizontal_projectile') return 0;
    if (this.experimentId === 'vertical_throw') return 90;
    return this.config.launchAngle;
  }

}
