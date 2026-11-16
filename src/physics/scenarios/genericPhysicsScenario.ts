import { VertexPhysics } from "../VertexPhysics";
import type { PhysicsEvent, PhysicsObjectState, PhysicsSnapshot, SimulationLifecycle } from "../types";
import { ScenarioAdvanceClock, type ExperimentScenario } from "./ExperimentScenario";

export const PRIMARY_OBJECT_ID = "primary_body";
export const SECONDARY_OBJECT_ID = "secondary_body";
export const GROUND_OBJECT_ID = "ground";
export const PIVOT_OBJECT_ID = "pivot";

export interface GenericScenarioOptions {
  fixedTimeStep?: number;
  duration?: number;
  completeOnGroundImpact?: boolean;
}

export class GenericPhysicsScenario implements ExperimentScenario {
  readonly physics: VertexPhysics;
  private readonly advanceClock = new ScenarioAdvanceClock();
  readonly experimentId: string;
  readonly config: Record<string, unknown>;
  readonly options: GenericScenarioOptions;
  private events: PhysicsEvent[] = [];
  private landingEmitted = false;
  private completionEmitted = false;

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
    this.advanceClock.reset();
    this.events = [];
    this.landingEmitted = false;
    this.completionEmitted = false;

    const gravityVal = typeof this.config.gravity === "number" ? this.config.gravity : 9.81;
    const horizontalOnlyExperiments = new Set([
      "work_done", "spring_potential", "uniform_circular_motion",
      "rotational_motion", "torque_and_balance", "lever_experiment", "spring_mass_oscillator",
      "damped_oscillation", "wave_motion", "simple_pendulum",
    ]);
    const effectiveGravity = horizontalOnlyExperiments.has(this.experimentId) ? 0 : gravityVal;
    const gravityVec = { x: 0, y: -effectiveGravity, z: 0 };

    const configuredDuration = typeof this.config.duration === "number" ? this.config.duration : undefined;
    const defaultDuration = new Set([
      "work_done", "rotational_motion",
      "torque_and_balance", "lever_experiment", "wave_motion", "spring_mass_oscillator", "damped_oscillation",
      "spring_potential", "uniform_circular_motion", "simple_pendulum",
    ]).has(this.experimentId) ? 5 : undefined;
    if (this.options.duration === undefined) {
      this.options.duration = configuredDuration ?? defaultDuration;
    }
    if (this.options.completeOnGroundImpact === undefined && horizontalOnlyExperiments.has(this.experimentId)) {
      this.options.completeOnGroundImpact = false;
    }

    await this.physics.initialize({
      gravity: gravityVec,
      // A finer step limits integration error for the spring's high-frequency motion.
      fixedTimeStep: this.options.fixedTimeStep ??
        (this.experimentId === "spring_potential"
          ? 1 / 960
          : (this.experimentId === "potential_to_kinetic" ? 1 / 240 : undefined)),
      completeOnGroundImpact: this.options.completeOnGroundImpact,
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

    if (this.experimentId === "torque_and_balance" || this.experimentId === "lever_experiment") {
      const length = this.experimentId === "torque_and_balance"
        ? Math.max(
          typeof this.config.distance1 === "number" ? this.config.distance1 : 1,
          typeof this.config.distance2 === "number" ? this.config.distance2 : 1,
        )
        : Math.max(
          typeof this.config.effortArm === "number" ? this.config.effortArm : 1,
          typeof this.config.loadArm === "number" ? this.config.loadArm : 1,
        );
      this.physics.createRigidBody({
        objectId: PIVOT_OBJECT_ID,
        type: "static",
        position: { x: 0, y: 3, z: 0 },
      });
      this.physics.createRigidBody({
        objectId: PRIMARY_OBJECT_ID,
        type: "dynamic",
        mass: 1,
        position: { x: 0, y: 3, z: 0 },
      });
      this.physics.createCollider({
        objectId: "lever-collider",
        bodyId: PRIMARY_OBJECT_ID,
        shape: "cuboid",
        dimensions: { x: length, y: 0.05, z: 0.1 },
        density: 100,
        restitution: 0,
        friction: 0,
      });
      this.physics.createRevoluteJoint(PIVOT_OBJECT_ID, PRIMARY_OBJECT_ID, { x: 0, y: 0, z: 1 });
      return;
    }

    if (this.experimentId === "uniform_circular_motion") {
      const radiusVal = typeof this.config.radius === "number" ? this.config.radius : 5;
      const speed = typeof this.config.speed === "number" ? this.config.speed : 10;
      this.physics.createRigidBody({
        objectId: PRIMARY_OBJECT_ID,
        type: "dynamic",
        mass: mass,
        position: { x: radiusVal, y: radiusVal + 0.5, z: 0 },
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
      this.physics.createRigidBody({
        objectId: PRIMARY_OBJECT_ID,
        type: "dynamic",
        mass: mass,
        position: { x: 0, y: 1, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        angularVelocity: { x: 0, y: 0, z: 0 },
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

    const defaultHeight = Math.max(initialHeight, 0);
    const springDisplacement = typeof this.config.displacement === "number"
      ? this.config.displacement
      : (typeof this.config.amplitude === "number" ? this.config.amplitude : 0);
    const initialDisplacement = this.experimentId === "spring_potential" || this.experimentId === "spring_mass_oscillator" || this.experimentId === "damped_oscillation"
      ? springDisplacement
      : 0;
    const horizontalScenario = new Set(["work_done", "spring_potential"]).has(this.experimentId);
    this.physics.createRigidBody({
      objectId: PRIMARY_OBJECT_ID,
      type: "dynamic",
      mass,
      position: { x: initialDisplacement, y: horizontalScenario ? 3 : defaultHeight + radius, z: 0 },
      velocity: { x: vx, y: vy, z: 0 },
    });
    this.physics.createCollider({
      objectId: "primary-collider",
      bodyId: PRIMARY_OBJECT_ID,
      shape: "ball",
      dimensions: radius,
      restitution: typeof this.config.restitution === "number" ? this.config.restitution : 0,
      friction: this.experimentId === "potential_to_kinetic"
        ? 0
        : (typeof this.config.friction === "number" ? this.config.friction : 0.5),
      density: this.experimentId === "work_done" || this.experimentId === "spring_potential" ? 0 : undefined,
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
    this.landingEmitted = false;
    this.completionEmitted = false;
    this.advanceClock.reset();
  }
  dispose(): void { this.physics.dispose(); }

  advance(dtSeconds: number): PhysicsSnapshot {
    return this.advanceClock.advance(
      dtSeconds,
      this.physics.getFixedTimeStep(),
      this.lifecycle === "RUNNING",
      (steps) => this.step(steps),
      () => this.snapshot,
    );
  }

  step(steps = 1): PhysicsSnapshot {
    if (this.lifecycle !== "RUNNING") return this.snapshot;

    for (let index = 0; index < steps && this.lifecycle === "RUNNING"; index += 1) {
      this.applyScenarioForces();
      this.physics.step();
      this.applyKinematicTargets();

      const events = this.physics.drainEvents();
      this.events.push(...events);

      const state = this.primaryState;
      const completeOnGroundImpact = this.options.completeOnGroundImpact ?? true;
      const groundImpact = events.some((event) =>
        event.type === "collision" &&
        event.phase === "started" &&
        ((event.objectAId === PRIMARY_OBJECT_ID && event.objectBId === GROUND_OBJECT_ID) ||
          (event.objectAId === GROUND_OBJECT_ID && event.objectBId === PRIMARY_OBJECT_ID)),
      );
      if (events.some((event) => event.type === "completion")) this.completionEmitted = true;
      if (completeOnGroundImpact && groundImpact && state && state.velocity.y <= 0) {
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

        this.complete(PRIMARY_OBJECT_ID);
      }

      if (
        this.options.duration !== undefined &&
        this.physics.getSimulationTime() + 1e-9 >= this.options.duration &&
        this.lifecycle === "RUNNING"
      ) {
        this.complete(PRIMARY_OBJECT_ID);
      }
    }

    return this.snapshot;
  }

  private applyScenarioForces(): void {
    if (this.experimentId === "work_done") {
      const force = typeof this.config.force === "number" ? this.config.force : 0;
      const angleDeg = typeof this.config.angle === "number" ? this.config.angle : 0;
      const theta = (angleDeg * Math.PI) / 180;
      this.physics.setForce(PRIMARY_OBJECT_ID, { x: force * Math.cos(theta), y: 0, z: 0 });
      return;
    }

    if (this.experimentId === "spring_potential") {
      const k = typeof this.config.springConstant === "number" ? this.config.springConstant : 200;
      const x = this.primaryState?.position.x ?? 0;
      const springForce = -k * x;
      this.physics.setForce(PRIMARY_OBJECT_ID, { x: springForce, y: 0, z: 0 });
      return;
    }

    if (this.experimentId === "torque_and_balance") {
      this.physics.applyTorque(PRIMARY_OBJECT_ID, { x: 0, y: 0, z: this.netTorque });
      return;
    }

    if (this.experimentId === "lever_experiment") {
      this.physics.applyTorque(PRIMARY_OBJECT_ID, { x: 0, y: 0, z: this.netTorque });
      return;
    }

  }

  /** Retains legacy M4 motion targets until those experiments register replacements. */
  private applyKinematicTargets(): void {
    const t = this.physics.getSimulationTime();
    const mass = typeof this.config.mass === "number" ? this.config.mass : 1;

    if (this.experimentId === "uniform_circular_motion") {
      const radius = typeof this.config.radius === "number" ? this.config.radius : 5;
      const speed = typeof this.config.speed === "number" ? this.config.speed : 10;
      const omega = speed / Math.max(radius, 1e-6);
      const centerY = radius + 0.5;
      const theta = omega * t;
      const position = { x: radius * Math.cos(theta), y: centerY + radius * Math.sin(theta), z: 0 };
      const velocity = { x: -speed * Math.sin(theta), y: speed * Math.cos(theta), z: 0 };
      this.physics.setPosition(PRIMARY_OBJECT_ID, position);
      this.physics.setLinearVelocity(PRIMARY_OBJECT_ID, velocity);
      return;
    }

    if (this.experimentId === "simple_pendulum") {
      const length = typeof this.config.length === "number" ? this.config.length : 2;
      const angleDeg = typeof this.config.initialAngle === "number" ? this.config.initialAngle : 15;
      const gravity = typeof this.config.gravity === "number" ? this.config.gravity : 9.81;
      const theta0 = (angleDeg * Math.PI) / 180;
      const omega0 = Math.sqrt(gravity / Math.max(length, 1e-6));
      const theta = theta0 * Math.cos(omega0 * t);
      const thetaDot = -theta0 * omega0 * Math.sin(omega0 * t);
      const pivotY = 3;
      const position = { x: length * Math.sin(theta), y: pivotY - length * Math.cos(theta), z: 0 };
      const velocity = { x: length * Math.cos(theta) * thetaDot, y: length * Math.sin(theta) * thetaDot, z: 0 };
      this.physics.setPosition(PRIMARY_OBJECT_ID, position);
      this.physics.setLinearVelocity(PRIMARY_OBJECT_ID, velocity);
      return;
    }

    if (this.experimentId === "spring_mass_oscillator" || this.experimentId === "damped_oscillation") {
      const k = typeof this.config.springConstant === "number" ? this.config.springConstant : 100;
      const b = typeof this.config.dampingCoefficient === "number" ? this.config.dampingCoefficient : (typeof this.config.damping === "number" ? this.config.damping : 0);
      const amplitude = typeof this.config.amplitude === "number" ? this.config.amplitude : (typeof this.config.initialDisplacement === "number" ? this.config.initialDisplacement : 0.5);
      const gamma = b / (2 * Math.max(mass, 1e-6));
      const omega0 = Math.sqrt(k / Math.max(mass, 1e-6));
      const omegaD = Math.sqrt(Math.max(omega0 * omega0 - gamma * gamma, 0));
      let x: number;
      let vx: number;
      if (this.experimentId === "spring_mass_oscillator" || omegaD <= 0) {
        const phase = omega0 * t;
        x = amplitude * Math.cos(phase);
        vx = -amplitude * omega0 * Math.sin(phase);
      } else {
        const envelope = Math.exp(-gamma * t);
        const phase = omegaD * t;
        x = amplitude * envelope * Math.cos(phase);
        vx = amplitude * envelope * (-gamma * Math.cos(phase) - omegaD * Math.sin(phase));
      }
      const y = 1;
      this.physics.setPosition(PRIMARY_OBJECT_ID, { x, y, z: 0 });
      this.physics.setLinearVelocity(PRIMARY_OBJECT_ID, { x: vx, y: 0, z: 0 });
      return;
    }

    if (this.experimentId === "wave_motion") {
      const frequency = typeof this.config.frequency === "number" ? this.config.frequency : 2;
      const amplitude = typeof this.config.amplitude === "number" ? this.config.amplitude : 0.5;
      const omega = 2 * Math.PI * frequency;
      const y = 1 + this.waveDisplacementAt(0, t);
      const phase = -omega * t;
      const vy = -amplitude * omega * Math.cos(phase);
      this.physics.setPosition(PRIMARY_OBJECT_ID, { x: 0, y, z: 0 });
      this.physics.setLinearVelocity(PRIMARY_OBJECT_ID, { x: 0, y: vy, z: 0 });
      return;
    }

    if (this.experimentId === "rotational_motion") {
      const torque = typeof this.config.torque === "number" ? this.config.torque : 20;
      const inertia = typeof this.config.inertia === "number" ? this.config.inertia : (typeof this.config.momentOfInertia === "number" ? this.config.momentOfInertia : 4);
      const alpha = torque / Math.max(inertia, 1e-6);
      const theta = 0.5 * alpha * t * t;
      const hz = Math.sin(theta / 2);
      const hw = Math.cos(theta / 2);
      this.physics.setAngularVelocity(PRIMARY_OBJECT_ID, { x: 0, y: 0, z: alpha * t });
      this.physics.setRotation(PRIMARY_OBJECT_ID, { x: 0, y: 0, z: hz, w: hw });
    }
  }

  get snapshot(): PhysicsSnapshot { return this.physics.getSnapshot(); }
  get lifecycle(): SimulationLifecycle { return this.physics.getLifecycle(); }
  get primaryState(): PhysicsObjectState | undefined { return this.physics.getObjectState(PRIMARY_OBJECT_ID); }
  get workDone(): number {
    const force = typeof this.config.force === "number" ? this.config.force : 0;
    const distance = typeof this.config.distance === "number" ? this.config.distance : 0;
    const angle = typeof this.config.angle === "number" ? this.config.angle : 0;
    return force * distance * Math.cos(angle * Math.PI / 180);
  }
  get centripetalAcceleration(): number {
    const radius = typeof this.config.radius === "number" ? this.config.radius : 5;
    const speed = typeof this.config.speed === "number" ? this.config.speed : 10;
    return speed ** 2 / Math.max(radius, 1e-6);
  }
  get circularPeriod(): number {
    const radius = typeof this.config.radius === "number" ? this.config.radius : 5;
    const speed = typeof this.config.speed === "number" ? this.config.speed : 10;
    return 2 * Math.PI * radius / Math.max(speed, 1e-6);
  }
  get netTorque(): number {
    if (this.experimentId === "torque_and_balance") {
      const gravity = typeof this.config.gravity === "number" ? this.config.gravity : 9.81;
      const mass1 = typeof this.config.mass1 === "number" ? this.config.mass1 : 0;
      const distance1 = typeof this.config.distance1 === "number" ? this.config.distance1 : 0;
      const mass2 = typeof this.config.mass2 === "number" ? this.config.mass2 : 0;
      const distance2 = typeof this.config.distance2 === "number" ? this.config.distance2 : 0;
      return gravity * (mass2 * distance2 - mass1 * distance1);
    }
    if (this.experimentId === "lever_experiment") {
      return this.effortForce * this.effortArm - this.loadForce * this.loadArm;
    }
    return 0;
  }
  get effortArm(): number {
    return typeof this.config.effortArm === "number" ? this.config.effortArm : 0;
  }
  get loadArm(): number {
    return typeof this.config.loadArm === "number" ? this.config.loadArm : 0;
  }
  get loadForce(): number {
    return typeof this.config.loadForce === "number" ? this.config.loadForce : 0;
  }
  get effortForce(): number {
    const configuredEffort = this.config.effortForce;
    return typeof configuredEffort === "number"
      ? configuredEffort
      : (this.loadForce * this.loadArm) / Math.max(this.effortArm, 1e-6);
  }
  get mechanicalAdvantage(): number {
    return this.loadArm > 0 ? this.effortArm / this.loadArm : 0;
  }
  get waveSpeed(): number {
    const frequency = typeof this.config.frequency === "number" ? this.config.frequency : 2;
    const wavelength = typeof this.config.wavelength === "number" ? this.config.wavelength : 4;
    return frequency * wavelength;
  }
  waveDisplacementAt(positionX: number, time = this.physics.getSimulationTime()): number {
    if (!Number.isFinite(positionX) || !Number.isFinite(time)) {
      throw new Error("wave position and time must be finite numbers.");
    }
    const amplitude = typeof this.config.amplitude === "number" ? this.config.amplitude : 0.5;
    const frequency = typeof this.config.frequency === "number" ? this.config.frequency : 2;
    const wavelength = typeof this.config.wavelength === "number" ? this.config.wavelength : 4;
    const waveNumber = 2 * Math.PI / Math.max(wavelength, 1e-6);
    const angularFrequency = 2 * Math.PI * frequency;
    return amplitude * Math.sin(waveNumber * positionX - angularFrequency * time);
  }
  getState(): PhysicsSnapshot { return this.snapshot; }
  getTrajectory() { return this.physics.getAllTrajectorySamples(); }

  drainEvents(): PhysicsEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  private complete(objectId?: string): void {
    if (this.lifecycle === "RUNNING") this.physics.complete();
    if (this.completionEmitted) return;
    this.events.push({
      type: "completion",
      simulationTime: this.physics.getSimulationTime(),
      lifecycleStatus: "COMPLETED",
      objectId,
    });
    this.completionEmitted = true;
  }
}
