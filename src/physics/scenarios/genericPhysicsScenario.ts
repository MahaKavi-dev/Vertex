import { VertexPhysics } from "../VertexPhysics";
import type { PhysicsEvent, PhysicsObjectState, PhysicsSnapshot, SimulationLifecycle } from "../types";

export const PRIMARY_OBJECT_ID = "primary_body";
export const SECONDARY_OBJECT_ID = "secondary_body";
export const GROUND_OBJECT_ID = "ground";

export interface GenericScenarioOptions {
  fixedTimeStep?: number;
  duration?: number;
  completeOnGroundImpact?: boolean;
}

export class GenericPhysicsScenario {
  readonly physics: VertexPhysics;
  readonly experimentId: string;
  readonly config: Record<string, unknown>;
  readonly options: GenericScenarioOptions;
  private events: PhysicsEvent[] = [];
  private landingEmitted = false;

  constructor(
    experimentId: string,
    config: Record<string, unknown>,
    physics = new VertexPhysics(),
    options: GenericScenarioOptions = {},
  ) {
    this.experimentId = experimentId;
    this.config = { ...config };
    this.physics = physics;
    this.options = { ...options };
  }

  async initialize(): Promise<void> {
    this.events = [];
    this.landingEmitted = false;

    const gravityVal = typeof this.config.gravity === "number" ? this.config.gravity : 9.81;
    const gravityVec = { x: 0, y: -gravityVal, z: 0 };

    await this.physics.initialize({
      gravity: gravityVec,
      fixedTimeStep: this.options.fixedTimeStep,
    });

    // Create ground plane
    this.physics.createRigidBody({
      objectId: GROUND_OBJECT_ID,
      type: "static",
      position: { x: 0, y: -0.05, z: 0 },
    });
    this.physics.createCollider({
      objectId: "ground-collider",
      bodyId: GROUND_OBJECT_ID,
      shape: "cuboid",
      dimensions: { x: 1000, y: 0.05, z: 1000 },
      restitution: 0,
      friction: typeof this.config.friction === "number" ? this.config.friction : 0.5,
    });

    this.setupScenarioBodies();
  }

  private setupScenarioBodies(): void {
    const mass = typeof this.config.mass === "number" ? this.config.mass : 2;
    const initialHeight = typeof this.config.initialHeight === "number" ? this.config.initialHeight : 0;
    const initialVelocity = typeof this.config.initialVelocity === "number" ? this.config.initialVelocity : 0;
    const angleDeg = typeof this.config.launchAngle === "number" ? this.config.launchAngle : (typeof this.config.angle === "number" ? this.config.angle : 0);

    const rad = (angleDeg * Math.PI) / 180;
    const vx = initialVelocity * Math.cos(rad);
    const vy = initialVelocity * Math.sin(rad);

    if (this.experimentId.includes("collision")) {
      const m1 = typeof this.config.mass1 === "number" ? this.config.mass1 : 2;
      const v1 = typeof this.config.velocity1 === "number" ? this.config.velocity1 : 10;
      const m2 = typeof this.config.mass2 === "number" ? this.config.mass2 : 4;
      const v2 = typeof this.config.velocity2 === "number" ? this.config.velocity2 : 0;
      const e = typeof this.config.restitution === "number" ? this.config.restitution : 1.0;

      // Primary sphere 1
      this.physics.createRigidBody({
        objectId: PRIMARY_OBJECT_ID,
        type: "dynamic",
        mass: m1,
        position: { x: -5, y: 0.5, z: 0 },
        velocity: { x: v1, y: 0, z: 0 },
      });
      this.physics.createCollider({
        objectId: "primary-collider",
        bodyId: PRIMARY_OBJECT_ID,
        shape: "ball",
        dimensions: 0.5,
        restitution: e,
        friction: 0,
      });

      // Secondary sphere 2
      this.physics.createRigidBody({
        objectId: SECONDARY_OBJECT_ID,
        type: "dynamic",
        mass: m2,
        position: { x: 5, y: 0.5, z: 0 },
        velocity: { x: v2, y: 0, z: 0 },
      });
      this.physics.createCollider({
        objectId: "secondary-collider",
        bodyId: SECONDARY_OBJECT_ID,
        shape: "ball",
        dimensions: 0.5,
        restitution: e,
        friction: 0,
      });

      return;
    }

    if (this.experimentId === "ball_vs_wall") {
      const e = typeof this.config.restitution === "number" ? this.config.restitution : 0.8;
      const v0 = typeof this.config.initialVelocity === "number" ? this.config.initialVelocity : 15;

      // Ball
      this.physics.createRigidBody({
        objectId: PRIMARY_OBJECT_ID,
        type: "dynamic",
        mass,
        position: { x: -10, y: 0.5, z: 0 },
        velocity: { x: v0, y: 0, z: 0 },
      });
      this.physics.createCollider({
        objectId: "primary-collider",
        bodyId: PRIMARY_OBJECT_ID,
        shape: "ball",
        dimensions: 0.5,
        restitution: e,
        friction: 0,
      });

      // Static Wall
      this.physics.createRigidBody({
        objectId: SECONDARY_OBJECT_ID,
        type: "static",
        position: { x: 0, y: 2, z: 0 },
      });
      this.physics.createCollider({
        objectId: "wall-collider",
        bodyId: SECONDARY_OBJECT_ID,
        shape: "cuboid",
        dimensions: { x: 0.2, y: 5, z: 5 },
        restitution: e,
        friction: 0,
      });

      return;
    }

    // Default primary object (sphere/block) for projectiles, falling, incline, oscillators
    const radius = 0.18;
    this.physics.createRigidBody({
      objectId: PRIMARY_OBJECT_ID,
      type: "dynamic",
      mass,
      position: { x: 0, y: initialHeight + radius, z: 0 },
      velocity: { x: vx, y: vy, z: 0 },
    });
    this.physics.createCollider({
      objectId: "primary-collider",
      bodyId: PRIMARY_OBJECT_ID,
      shape: "ball",
      dimensions: radius,
      restitution: typeof this.config.restitution === "number" ? this.config.restitution : 0,
      friction: typeof this.config.friction === "number" ? this.config.friction : 0.5,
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
    if (this.lifecycle !== "RUNNING") return this.snapshot;

    for (let index = 0; index < steps && this.lifecycle === "RUNNING"; index += 1) {
      this.applyScenarioForces();
      this.physics.step();

      const events = this.physics.drainEvents();
      this.events.push(...events);

      const state = this.primaryState;
      if (state && state.position.y <= 0.05 && state.velocity.y <= 0.05) {
        if (!this.landingEmitted) {
          this.events.push({
            type: "landing",
            simulationTime: this.physics.getSimulationTime(),
            lifecycleStatus: this.physics.getLifecycle(),
            objectId: PRIMARY_OBJECT_ID,
            phase: "started",
          });
          this.landingEmitted = true;
        }

        if (this.options.completeOnGroundImpact !== false) {
          this.physics.complete();
        }
      }

      if (this.options.duration !== undefined && this.physics.getSimulationTime() >= this.options.duration) {
        this.physics.complete();
      }
    }

    return this.snapshot;
  }

  private applyScenarioForces(): void {
    if (this.experimentId === "constant_force") {
      const F = typeof this.config.appliedForce === "number" ? this.config.appliedForce : 0;
      if (F > 0) {
        this.physics.applyForce(PRIMARY_OBJECT_ID, { x: F, y: 0, z: 0 });
      }
    } else if (this.experimentId === "opposing_forces") {
      const F1 = typeof this.config.force1 === "number" ? this.config.force1 : 0;
      const F2 = typeof this.config.force2 === "number" ? this.config.force2 : 0;
      const net = F1 - F2;
      if (net !== 0) {
        this.physics.applyForce(PRIMARY_OBJECT_ID, { x: net, y: 0, z: 0 });
      }
    } else if (this.experimentId === "spring_mass_oscillator" || this.experimentId === "damped_oscillation") {
      const k = typeof this.config.springConstant === "number" ? this.config.springConstant : 100;
      const b = typeof this.config.dampingCoefficient === "number" ? this.config.dampingCoefficient : (typeof this.config.damping === "number" ? this.config.damping : 0);
      const state = this.primaryState;

      if (state) {
        const x = state.position.x;
        const vx = state.velocity.x;
        const springForce = -k * x - b * vx;
        this.physics.applyForce(PRIMARY_OBJECT_ID, { x: springForce, y: 0, z: 0 });
      }
    }
  }

  get snapshot(): PhysicsSnapshot { return this.physics.getSnapshot(); }
  get lifecycle(): SimulationLifecycle { return this.physics.getLifecycle(); }
  get primaryState(): PhysicsObjectState | undefined { return this.physics.getObjectState(PRIMARY_OBJECT_ID); }

  drainEvents(): PhysicsEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }
}
