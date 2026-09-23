import { VertexPhysics } from "../VertexPhysics";
import type { PhysicsEvent, PhysicsObjectState, PhysicsSnapshot, SimulationLifecycle } from "../types";
import type { ExperimentScenario } from "./ExperimentScenario";

export const PRIMARY_OBJECT_ID = "primary_body";
export const SECONDARY_OBJECT_ID = "secondary_body";
export const GROUND_OBJECT_ID = "ground";

export interface GenericScenarioOptions {
  fixedTimeStep?: number;
  duration?: number;
  completeOnGroundImpact?: boolean;
}

export class GenericPhysicsScenario implements ExperimentScenario {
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
    const radius = 0.18;

    const rad = (angleDeg * Math.PI) / 180;
    const vx = initialVelocity * Math.cos(rad);
    const vy = initialVelocity * Math.sin(rad);

    if (this.experimentId.includes("collision")) {
      const m1 = typeof this.config.mass1 === "number" ? this.config.mass1 : 2;
      const v1 = typeof this.config.velocity1 === "number" ? this.config.velocity1 : 10;
      const m2 = typeof this.config.mass2 === "number" ? this.config.mass2 : 4;
      const v2 = typeof this.config.velocity2 === "number" ? this.config.velocity2 : 0;
      const e = typeof this.config.restitution === "number" ? this.config.restitution : 1.0;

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

    if (this.experimentId === "different_masses") {
      const mass1 = typeof this.config.mass1 === "number" ? this.config.mass1 : mass;
      const mass2 = typeof this.config.mass2 === "number" ? this.config.mass2 : mass;
      const startHeight = typeof this.config.initialHeight === "number" ? this.config.initialHeight : 5;

      this.physics.createRigidBody({
        objectId: PRIMARY_OBJECT_ID,
        type: "dynamic",
        mass: mass1,
        position: { x: -2, y: startHeight + radius, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      });
      this.physics.createCollider({
        objectId: "primary-collider",
        bodyId: PRIMARY_OBJECT_ID,
        shape: "ball",
        dimensions: radius,
        restitution: 0,
        friction: 0,
      });

      this.physics.createRigidBody({
        objectId: SECONDARY_OBJECT_ID,
        type: "dynamic",
        mass: mass2,
        position: { x: 2, y: startHeight + radius, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      });
      this.physics.createCollider({
        objectId: "secondary-collider",
        bodyId: SECONDARY_OBJECT_ID,
        shape: "ball",
        dimensions: radius,
        restitution: 0,
        friction: 0,
      });
      return;
    }

    if (this.experimentId === "uniform_circular_motion") {
      const radiusVal = typeof this.config.radius === "number" ? this.config.radius : 5;
      const speed = typeof this.config.speed === "number" ? this.config.speed : 10;
      this.physics.createRigidBody({
        objectId: PRIMARY_OBJECT_ID,
        type: "dynamic",
        mass: mass,
        position: { x: radiusVal, y: 0, z: 0 },
        velocity: { x: 0, y: speed, z: 0 },
      });
      this.physics.createCollider({
        objectId: "primary-collider",
        bodyId: PRIMARY_OBJECT_ID,
        shape: "ball",
        dimensions: radius * 0.5,
        restitution: 0,
        friction: 0,
      });
      return;
    }

    if (this.experimentId === "rotational_motion") {
      const inertia = typeof this.config.inertia === "number" ? this.config.inertia : 4;
      const torque = typeof this.config.torque === "number" ? this.config.torque : 20;
      const alpha = torque / Math.max(inertia, 1e-6);
      this.physics.createRigidBody({
        objectId: PRIMARY_OBJECT_ID,
        type: "dynamic",
        mass: mass,
        position: { x: 0, y: 1, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        angularVelocity: { x: 0, y: 0, z: alpha },
      });
      this.physics.createCollider({
        objectId: "primary-collider",
        bodyId: PRIMARY_OBJECT_ID,
        shape: "ball",
        dimensions: radius,
        restitution: 0,
        friction: 0,
      });
      return;
    }

    if (this.experimentId === "simple_pendulum") {
      const length = typeof this.config.length === "number" ? this.config.length : 2;
      const initialAngle = typeof this.config.initialAngle === "number" ? this.config.initialAngle : 15;
      const theta = (initialAngle * Math.PI) / 180;
      const pivotY = 3;
      this.physics.createRigidBody({
        objectId: PRIMARY_OBJECT_ID,
        type: "dynamic",
        mass,
        position: { x: Math.sin(theta) * length, y: pivotY - Math.cos(theta) * length, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      });
      this.physics.createCollider({
        objectId: "primary-collider",
        bodyId: PRIMARY_OBJECT_ID,
        shape: "ball",
        dimensions: radius,
        restitution: 0,
        friction: 0,
      });
      return;
    }

    if (this.experimentId === "wave_motion") {
      this.physics.createRigidBody({
        objectId: PRIMARY_OBJECT_ID,
        type: "dynamic",
        mass,
        position: { x: 0, y: 1, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
      });
      this.physics.createCollider({
        objectId: "primary-collider",
        bodyId: PRIMARY_OBJECT_ID,
        shape: "ball",
        dimensions: radius,
        restitution: 0,
        friction: 0,
      });
      return;
    }

    const defaultHeight = this.experimentId === "falling_object" ? initialHeight : Math.max(initialHeight, 0);
    this.physics.createRigidBody({
      objectId: PRIMARY_OBJECT_ID,
      type: "dynamic",
      mass,
      position: { x: 0, y: defaultHeight + radius, z: 0 },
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
    const state = this.primaryState;
    const mass = typeof this.config.mass === "number" ? this.config.mass : 1;
    const gravity = typeof this.config.gravity === "number" ? this.config.gravity : 9.81;

    if (this.experimentId === "constant_force") {
      const F = typeof this.config.appliedForce === "number" ? this.config.appliedForce : 0;
      if (F > 0) {
        this.physics.applyForce(PRIMARY_OBJECT_ID, { x: F, y: 0, z: 0 });
      }
      return;
    }

    if (this.experimentId === "opposing_forces") {
      const F1 = typeof this.config.force1 === "number" ? this.config.force1 : 0;
      const F2 = typeof this.config.force2 === "number" ? this.config.force2 : 0;
      const net = F1 - F2;
      if (net !== 0) {
        this.physics.applyForce(PRIMARY_OBJECT_ID, { x: net, y: 0, z: 0 });
      }
      return;
    }

    if (this.experimentId === "frictionless_incline" || this.experimentId === "incline_with_friction") {
      const angleDeg = typeof this.config.angle === "number" ? this.config.angle : 30;
      const mu = typeof this.config.friction === "number" ? this.config.friction : 0;
      const theta = (angleDeg * Math.PI) / 180;
      const downhill = mass * gravity * (Math.sin(theta) - mu * Math.cos(theta));
      if (state) {
        this.physics.applyForce(PRIMARY_OBJECT_ID, { x: downhill, y: 0, z: 0 });
      }
      return;
    }

    if (this.experimentId === "critical_angle") {
      const mu = typeof this.config.staticFriction === "number" ? this.config.staticFriction : 0.5;
      const theta = Math.atan(mu);
      const angleDeg = (theta * 180) / Math.PI;
      const accel = mass * gravity * (Math.sin(theta) - mu * Math.cos(theta));
      if (state) {
        this.physics.applyForce(PRIMARY_OBJECT_ID, { x: Math.max(accel, 0), y: 0, z: 0 });
      }
      if (this.config.angle && typeof this.config.angle === "number" && this.config.angle >= angleDeg) {
        this.physics.applyForce(PRIMARY_OBJECT_ID, { x: 0.001, y: 0, z: 0 });
      }
      return;
    }

    if (this.experimentId === "work_done") {
      const force = typeof this.config.force === "number" ? this.config.force : 0;
      const angleDeg = typeof this.config.angle === "number" ? this.config.angle : 0;
      const theta = (angleDeg * Math.PI) / 180;
      this.physics.applyForce(PRIMARY_OBJECT_ID, { x: force * Math.cos(theta), y: 0, z: 0 });
      return;
    }

    if (this.experimentId === "spring_potential") {
      const k = typeof this.config.springConstant === "number" ? this.config.springConstant : 200;
      const x = typeof this.config.displacement === "number" ? this.config.displacement : 0.5;
      const springForce = -k * x;
      this.physics.applyForce(PRIMARY_OBJECT_ID, { x: springForce, y: 0, z: 0 });
      return;
    }

    if (this.experimentId === "uniform_circular_motion") {
      const radius = typeof this.config.radius === "number" ? this.config.radius : 5;
      const speed = typeof this.config.speed === "number" ? this.config.speed : 10;
      const centripetalForce = (mass * speed * speed) / Math.max(radius, 1e-6);
      this.physics.applyForce(PRIMARY_OBJECT_ID, { x: -centripetalForce, y: 0, z: 0 });
      return;
    }

    if (this.experimentId === "simple_pendulum") {
      const angleDeg = typeof this.config.initialAngle === "number" ? this.config.initialAngle : 15;
      const theta = (angleDeg * Math.PI) / 180;
      const tangentForce = -mass * gravity * Math.sin(theta);
      this.physics.applyForce(PRIMARY_OBJECT_ID, { x: tangentForce, y: 0, z: 0 });
      return;
    }

    if (this.experimentId === "wave_motion") {
      const f = typeof this.config.frequency === "number" ? this.config.frequency : 2;
      const A = typeof this.config.amplitude === "number" ? this.config.amplitude : 0.5;
      const t = this.physics.getSimulationTime();
      const waveForce = mass * A * Math.sin(2 * Math.PI * f * t) * 2;
      this.physics.applyForce(PRIMARY_OBJECT_ID, { x: waveForce, y: 0, z: 0 });
      return;
    }

    if (this.experimentId === "spring_mass_oscillator" || this.experimentId === "damped_oscillation") {
      const k = typeof this.config.springConstant === "number" ? this.config.springConstant : 100;
      const b = typeof this.config.dampingCoefficient === "number" ? this.config.dampingCoefficient : (typeof this.config.damping === "number" ? this.config.damping : 0);
      if (state) {
        const x = state.position.x;
        const vx = state.velocity.x;
        const springForce = -k * x - b * vx;
        this.physics.applyForce(PRIMARY_OBJECT_ID, { x: springForce, y: 0, z: 0 });
      }
      return;
    }

    if (this.experimentId === "falling_object" || this.experimentId === "vertical_throw" || this.experimentId === "elevated_projectile") {
      if (state) {
        this.physics.applyForce(PRIMARY_OBJECT_ID, { x: 0, y: 0, z: 0 });
      }
      return;
    }

    if (this.experimentId === "different_masses") {
      const sideForce = this.primaryState ? this.primaryState.position.x * 0.1 : 0;
      this.physics.applyForce(PRIMARY_OBJECT_ID, { x: sideForce, y: 0, z: 0 });
      return;
    }
  }

  get snapshot(): PhysicsSnapshot { return this.physics.getSnapshot(); }
  get lifecycle(): SimulationLifecycle { return this.physics.getLifecycle(); }
  get primaryState(): PhysicsObjectState | undefined { return this.physics.getObjectState(PRIMARY_OBJECT_ID); }

  getState(): PhysicsSnapshot { return this.snapshot; }
  getTrajectory() { return this.physics.getAllTrajectorySamples(); }

  drainEvents(): PhysicsEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }
}
