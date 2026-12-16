import RAPIER from '@dimforge/rapier3d-compat';
import type { PhysicsAdapter } from './PhysicsAdapter';
import {
  DEFAULT_FIXED_TIME_STEP,
  EARTH_GRAVITY,
  type ColliderOptions,
  type PhysicsEvent,
  type PhysicsEventType,
  type PhysicsObjectState,
  type PhysicsSnapshot,
  type PhysicsStateListener,
  type PhysicsTrajectorySample,
  type PhysicsWorldOptions,
  type Quaternion,
  type RigidBodyOptions,
  type SimulationLifecycle,
  type Vector3,
} from './types';

const origin: Vector3 = { x: 0, y: 0, z: 0 };
const identity: Quaternion = { x: 0, y: 0, z: 0, w: 1 };
const copyVector = (value: Vector3 = origin): Vector3 => ({ ...value });
const copyRotation = (value: Quaternion = identity): Quaternion => ({ ...value });

/** Rapier-backed implementation. No UI or application configuration is referenced here. */
export class RapierPhysicsAdapter implements PhysicsAdapter {
  private world?: RAPIER.World;
  private eventQueue?: RAPIER.EventQueue;
  private readonly bodies = new Map<string, RAPIER.RigidBody>();
  private readonly colliders = new Map<string, RAPIER.Collider>();
  private readonly bodyDefinitions = new Map<string, RigidBodyOptions>();
  private readonly colliderDefinitions = new Map<string, ColliderOptions>();
  private readonly revoluteJointDefinitions: Array<{ parentId: string; childId: string; axis: Vector3 }> = [];
  private readonly accelerations = new Map<string, Vector3>();
  private readonly trajectorySamples = new Map<string, PhysicsTrajectorySample[]>();
  private readonly listeners = new Map<PhysicsEventType, Set<(event: PhysicsEvent) => void>>();
  private events: PhysicsEvent[] = [];
  private readonly snapshotListeners = new Set<PhysicsStateListener>();
  private readonly runtimeFlags = new Map<string, { isLanded: boolean; isCompleted: boolean; lastSampleTime: number }>();
  private readonly collisionPairs = new Set<string>();
  private readonly preStepStates = new Map<string, { position: Vector3; velocity: Vector3 }>();
  private gravity = copyVector(EARTH_GRAVITY);
  private fixedTimeStep = DEFAULT_FIXED_TIME_STEP;
  private maximumDuration = 5000;
  private simulationTime = 0;
  private lifecycle: SimulationLifecycle = 'EDITING';
  private disposed = false;

  async initialize(options: PhysicsWorldOptions = {}): Promise<void> {
    if (this.disposed) throw new Error('Cannot initialize a disposed physics runtime.');
    await RAPIER.init();
    this.gravity = copyVector(options.gravity ?? EARTH_GRAVITY);
    if (![this.gravity.x, this.gravity.y, this.gravity.z].every(Number.isFinite)) {
      throw new Error('gravity must contain only finite numbers.');
    }
    this.fixedTimeStep = options.fixedTimeStep ?? DEFAULT_FIXED_TIME_STEP;
    if (!Number.isFinite(this.fixedTimeStep) || this.fixedTimeStep <= 0) throw new Error('fixedTimeStep must be a finite number greater than zero.');
    this.maximumDuration = options.maximumDuration ?? 5000;
    if (!Number.isFinite(this.maximumDuration) || this.maximumDuration <= 0) {
      throw new Error('maximumDuration must be a finite number greater than zero.');
    }
    this.buildWorld();
    this.eventQueue?.free();
    this.eventQueue = new RAPIER.EventQueue(true);
    this.runtimeFlags.clear();
    this.trajectorySamples.clear();
    this.events = [];
    this.collisionPairs.clear();
    this.preStepStates.clear();
    this.transition('READY', ['EDITING', 'STOPPED']);
    this.notify();
  }

  createRigidBody(options: RigidBodyOptions): void {
    const world = this.requireWorld();
    if (this.disposed) throw new Error('Physics world has been disposed.');
    if (this.bodies.has(options.objectId)) throw new Error(`Rigid body already exists: ${options.objectId}`);
    if (options.mass !== undefined && (!Number.isFinite(options.mass) || options.mass < 0)) {
      throw new Error('mass must be a finite number greater than or equal to zero.');
    }
    const definition: RigidBodyOptions = {
      ...options, position: copyVector(options.position), rotation: copyRotation(options.rotation),
      velocity: copyVector(options.velocity), angularVelocity: copyVector(options.angularVelocity),
    };
    this.bodyDefinitions.set(definition.objectId, definition);
    this.bodies.set(definition.objectId, this.addBody(world, definition));
    this.runtimeFlags.set(definition.objectId, { isLanded: false, isCompleted: false, lastSampleTime: -Infinity });
  }

  removeRigidBody(objectId: string): void {
    const world = this.requireWorld();
    const body = this.bodies.get(objectId);
    if (!body) throw new Error(`No rigid body exists: ${objectId}`);
    world.removeRigidBody(body);
    this.bodies.delete(objectId);
    this.bodyDefinitions.delete(objectId);
    this.accelerations.delete(objectId);
    this.trajectorySamples.delete(objectId);
    this.runtimeFlags.delete(objectId);
    for (const [colliderId, definition] of this.colliderDefinitions) {
      if (definition.bodyId === objectId) {
        this.colliderDefinitions.delete(colliderId);
        this.colliders.delete(colliderId);
      }
    }
  }

  createCollider(options: ColliderOptions): void {
    const world = this.requireWorld();
    if (this.disposed) throw new Error('Physics world has been disposed.');
    if (!this.bodies.has(options.bodyId)) throw new Error(`No rigid body exists for collider: ${options.bodyId}`);
    if (this.colliderDefinitions.has(options.objectId)) throw new Error(`Collider already exists: ${options.objectId}`);
    if (options.density !== undefined && (!Number.isFinite(options.density) || options.density < 0)) {
      throw new Error('density must be a finite number greater than or equal to zero.');
    }
    this.colliderDefinitions.set(options.objectId, {
      ...options, dimensions: typeof options.dimensions === 'number' ? options.dimensions : copyVector(options.dimensions),
    });
    this.addCollider(world, options);
  }

  setLinearVelocity(objectId: string, velocity: Vector3): void {
    this.requireDynamicBody(objectId).setLinvel(velocity, true);
  }

  setPosition(objectId: string, position: Vector3): void {
    this.requireDynamicBody(objectId).setTranslation(position, true);
  }

  setRotation(objectId: string, rotation: Quaternion): void {
    this.requireDynamicBody(objectId).setRotation(rotation, true);
  }

  setAngularVelocity(objectId: string, angularVelocity: Vector3): void {
    this.requireDynamicBody(objectId).setAngvel(angularVelocity, true);
  }

  applyForce(objectId: string, force: Vector3): void {
    const body = this.requireDynamicBody(objectId);
    body.addForce(force, true);
    this.lastForce.set(objectId, { x: force.x, y: force.y, z: force.z });
    const mass = this.getMass(body, objectId);
    const acceleration = mass > 0 ? { x: force.x / mass, y: force.y / mass, z: force.z / mass } : copyVector(origin);
    this.lastAcceleration.set(objectId, acceleration);
  }

  setForce(objectId: string, force: Vector3): void {
    this.requireDynamicBody(objectId).resetForces(false);
    this.applyForce(objectId, force);
  }

  applyTorque(objectId: string, torque: Vector3): void {
    if (![torque.x, torque.y, torque.z].every(Number.isFinite)) {
      throw new Error('torque must contain only finite numbers.');
    }
    this.requireDynamicBody(objectId).addTorque(torque, true);
  }

  createRevoluteJoint(parentId: string, childId: string, axis: Vector3): void {
    if (![axis.x, axis.y, axis.z].every(Number.isFinite) || Math.hypot(axis.x, axis.y, axis.z) === 0) {
      throw new Error('revolute joint axis must be a finite non-zero vector.');
    }
    const parent = this.bodies.get(parentId);
    if (!parent) throw new Error(`No rigid body exists: ${parentId}`);
    const child = this.bodies.get(childId);
    if (!child) throw new Error(`No rigid body exists: ${childId}`);
    const magnitude = Math.hypot(axis.x, axis.y, axis.z);
    const normalizedAxis = { x: axis.x / magnitude, y: axis.y / magnitude, z: axis.z / magnitude };
    this.revoluteJointDefinitions.push({ parentId, childId, axis: normalizedAxis });
    this.requireWorld().createImpulseJoint(
      RAPIER.JointData.revolute({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, normalizedAxis),
      parent,
      child,
      true,
    );
  }

  applyImpulse(objectId: string, impulse: Vector3): void {
    const body = this.requireDynamicBody(objectId);
    body.applyImpulse(impulse, true);
    const mass = this.getMass(body, objectId);
    if (mass > 0) {
      this.lastAcceleration.set(objectId, {
        x: impulse.x / mass,
        y: impulse.y / mass,
        z: impulse.z / mass,
      });
    }
  }

  start(): void { this.transition('RUNNING', ['READY']); this.notify(); }

  step(steps = 1): void {
    if (!Number.isInteger(steps) || steps < 1) throw new Error('steps must be a positive integer.');
    if (this.disposed) throw new Error('Cannot step a disposed physics runtime.');
    if (this.lifecycle !== 'RUNNING') throw new Error(`Cannot step physics lifecycle while ${this.lifecycle}.`);
    const world = this.requireWorld();
    for (let index = 0; index < steps; index += 1) {
      if (this.simulationTime >= this.maximumDuration) {
        throw new Error(`Physics simulation exceeded maximum duration of ${this.maximumDuration} seconds.`);
      }
      const previousVelocities = new Map<string, Vector3>();
      const preStepStates = new Map<string, { position: Vector3; velocity: Vector3 }>();
      for (const [objectId, body] of this.bodies) {
        previousVelocities.set(objectId, this.toVector(body.linvel()));
        preStepStates.set(objectId, {
          position: this.toVector(body.translation()),
          velocity: this.toVector(body.linvel()),
        });
        this.preStepStates.set(objectId, preStepStates.get(objectId)!);
      }
      const eventQueue = this.eventQueue;
      if (!eventQueue) throw new Error('Physics event queue is not initialized.');
      world.timestep = this.fixedTimeStep;
      world.step(eventQueue);
      this.simulationTime += this.fixedTimeStep;
      for (const [objectId, body] of this.bodies) {
        const before = previousVelocities.get(objectId) ?? origin;
        const velocity = this.toVector(body.linvel());
        const position = this.toVector(body.translation());
        if (![position.x, position.y, position.z, velocity.x, velocity.y, velocity.z].every(Number.isFinite)) {
          throw new Error(`NaN or infinite physics state detected for ${objectId}.`);
        }
        this.accelerations.set(objectId, {
          x: (velocity.x - before.x) / this.fixedTimeStep,
          y: (velocity.y - before.y) / this.fixedTimeStep,
          z: (velocity.z - before.z) / this.fixedTimeStep,
        });
      }
      eventQueue.drainCollisionEvents((firstHandle, secondHandle, started) => {
        const first = this.findColliderId(firstHandle);
        const second = this.findColliderId(secondHandle);
        if (!first || !second) return;
        if (!started) return;
        const firstBodyId = this.colliderDefinitions.get(first)?.bodyId;
        const secondBodyId = this.colliderDefinitions.get(second)?.bodyId;
        if (!firstBodyId || !secondBodyId) return;
        const firstBody = this.bodies.get(firstBodyId);
        const secondBody = this.bodies.get(secondBodyId);
        const preVelocities = [firstBodyId, secondBodyId].map((bodyId) => preStepStates.get(bodyId)?.velocity);
        const isUpwardTangency = preVelocities.some((velocity) => (velocity?.y ?? 0) > 1e-6)
          && preVelocities.some((velocity) => Math.abs(velocity?.y ?? 0) <= 1e-6);
        if (isUpwardTangency) return;
        const pairKey = [firstBodyId, secondBodyId].sort().join('|');
        if (!this.collisionPairs.has(pairKey)) this.collisionPairs.add(pairKey);
        else return;
        for (const bodyId of [firstBodyId, secondBodyId]) {
          const preImpact = preStepStates.get(bodyId);
          const runtime = this.runtimeFlags.get(bodyId);
          if (preImpact && preImpact.velocity.y < -1e-6 && runtime && !runtime.isLanded) {
            runtime.isLanded = true;
            this.runtimeFlags.set(bodyId, runtime);
            const landingEvent: PhysicsEvent = {
              type: 'landing',
              objectId: bodyId,
              simulationTime: this.simulationTime,
              lifecycleStatus: this.lifecycle,
              data: {
                preImpact: {
                  simulationTime: this.simulationTime - this.fixedTimeStep,
                  position: copyVector(preImpact.position),
                  velocity: copyVector(preImpact.velocity),
                },
              },
            };
            this.events.push(landingEvent);
            this.emit('landing', landingEvent);
          }
        }
        const event: PhysicsEvent = {
          type: 'collision', simulationTime: this.simulationTime, lifecycleStatus: this.lifecycle,
          objectAId: firstBodyId,
          objectBId: secondBodyId,
          phase: 'started',
          data: {
            bodies: [firstBodyId, secondBodyId],
            velocitiesBefore: firstBody && secondBody ? {
              [firstBodyId]: preStepStates.get(firstBodyId)?.velocity ?? origin,
              [secondBodyId]: preStepStates.get(secondBodyId)?.velocity ?? origin,
            } : {},
            velocitiesAfter: firstBody && secondBody ? {
              [firstBodyId]: this.toVector(firstBody.linvel()),
              [secondBodyId]: this.toVector(secondBody.linvel()),
            } : {},
          },
        };
        this.events.push(event);
        this.emit('collision', event);
      });
      this.recordTrajectorySamples();
      this.evaluateLifecycle();
      this.notify();
    }
  }

  pause(): void { this.transition('PAUSED', ['RUNNING']); this.notify(); }
  resume(): void { this.transition('RUNNING', ['PAUSED']); this.notify(); }
  stop(): void { this.requireWorld(); this.transition('STOPPED', ['READY', 'RUNNING', 'PAUSED', 'COMPLETED']); this.notify(); }
  restart(): void { this.reset(); this.start(); }
  complete(): void { this.transition('COMPLETED', ['RUNNING']); this.notify(); }

  reset(): void {
    if (this.disposed) return;
    this.requireWorld();
    this.buildWorld();
    this.simulationTime = 0;
    this.events = [];
    this.accelerations.clear();
    this.trajectorySamples.clear();
    this.runtimeFlags.clear();
    for (const objectId of this.bodies.keys()) this.runtimeFlags.set(objectId, { isLanded: false, isCompleted: false, lastSampleTime: -Infinity });
    this.lastForce.clear();
    this.lastAcceleration.clear();
    this.collisionPairs.clear();
    this.preStepStates.clear();
    this.lifecycle = 'READY';
  }

  getObjectState(objectId: string): PhysicsObjectState | undefined {
    const body = this.bodies.get(objectId);
    if (!body) return undefined;
    const position = body.translation(); const rotation = body.rotation();
    const velocity = body.linvel(); const angularVelocity = body.angvel();
    const force = this.getForceForBody(body, objectId);
    const acceleration = this.getAccelerationForBody(body, objectId, force);
    const flags = this.runtimeFlags.get(objectId) ?? { isLanded: false, isCompleted: false, lastSampleTime: -Infinity };
    const mass = this.getMass(body, objectId);
    const speed = Math.hypot(velocity.x, velocity.y, velocity.z);
    const angularSpeed = Math.hypot(angularVelocity.x, angularVelocity.y, angularVelocity.z);
    const kineticEnergy = 0.5 * mass * speed * speed;
    const potentialEnergy = mass * Math.abs(this.gravity.y) * Math.max(0, position.y);
    return {
      objectId,
      position: { x: position.x, y: position.y, z: position.z },
      rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
      velocity: { x: velocity.x, y: velocity.y, z: velocity.z },
      angularVelocity: { x: angularVelocity.x, y: angularVelocity.y, z: angularVelocity.z },
      acceleration,
      force,
      simulationTime: this.simulationTime,
      lifecycle: this.lifecycle,
      lifecycleStatus: this.lifecycle,
      isLanded: flags.isLanded,
      isCompleted: flags.isCompleted,
      channels: {
        angularVelocity: angularSpeed,
        kineticEnergy: Number.isFinite(kineticEnergy) ? kineticEnergy : undefined,
        potentialEnergy: Number.isFinite(potentialEnergy) ? potentialEnergy : undefined,
      },
    };
  }

  getAllObjectStates(): PhysicsObjectState[] {
    return [...this.bodies.keys()].flatMap((objectId) => {
      const state = this.getObjectState(objectId);
      return state ? [state] : [];
    });
  }

  getGravity(): Vector3 { return copyVector(this.gravity); }
  getSimulationTime(): number { return this.simulationTime; }
  getLifecycle(): SimulationLifecycle { return this.lifecycle; }

  getSnapshot(): PhysicsSnapshot {
    return { lifecycle: this.lifecycle, simulationTime: this.simulationTime, objects: this.getAllObjectStates() };
  }

  subscribe(listener: PhysicsStateListener): () => void {
    this.snapshotListeners.add(listener);
    return () => this.snapshotListeners.delete(listener);
  }

  drainEvents(): PhysicsEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  getTrajectorySamples(objectId: string): PhysicsTrajectorySample[] {
    return [...(this.trajectorySamples.get(objectId) ?? [])];
  }

  getAllTrajectorySamples(): PhysicsTrajectorySample[] {
    return [...this.bodies.keys()].flatMap((objectId) => this.getTrajectorySamples(objectId));
  }

  getEvents(): PhysicsEvent[] {
    return [...this.events];
  }

  on(eventType: PhysicsEventType, listener: (event: PhysicsEvent) => void): () => void {
    const listeners = this.listeners.get(eventType) ?? new Set();
    listeners.add(listener);
    this.listeners.set(eventType, listeners);
    return () => this.off(eventType, listener);
  }

  off(eventType: PhysicsEventType, listener: (event: PhysicsEvent) => void): void {
    this.listeners.get(eventType)?.delete(listener);
  }

  dispose(): void {
    this.disposed = true;
    this.eventQueue?.free(); this.eventQueue = undefined;
    this.world?.free(); this.world = undefined; this.bodies.clear(); this.colliders.clear(); this.bodyDefinitions.clear();
    this.colliderDefinitions.clear(); this.accelerations.clear(); this.trajectorySamples.clear(); this.events = [];
    this.runtimeFlags.clear(); this.lastForce.clear(); this.lastAcceleration.clear(); this.snapshotListeners.clear(); this.listeners.clear();
    this.revoluteJointDefinitions.length = 0;
    this.simulationTime = 0; this.lifecycle = 'STOPPED';
  }

  private buildWorld(): void {
    this.world?.free();
    this.world = new RAPIER.World(this.gravity);
    this.world.timestep = this.fixedTimeStep;
    this.bodies.clear();
    this.colliders.clear();
    for (const definition of this.bodyDefinitions.values()) this.bodies.set(definition.objectId, this.addBody(this.world, definition));
    for (const definition of this.colliderDefinitions.values()) this.addCollider(this.world, definition);
    for (const definition of this.revoluteJointDefinitions) {
      const parent = this.bodies.get(definition.parentId);
      const child = this.bodies.get(definition.childId);
      if (!parent || !child) throw new Error('Cannot restore revolute joint: one or both rigid bodies are missing.');
      this.world.createImpulseJoint(
        RAPIER.JointData.revolute({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, definition.axis),
        parent,
        child,
        true,
      );
    }
  }

  private addBody(world: RAPIER.World, options: RigidBodyOptions): RAPIER.RigidBody {
    const desc = options.type === 'dynamic' ? RAPIER.RigidBodyDesc.dynamic() : RAPIER.RigidBodyDesc.fixed();
    if (options.type === 'dynamic') desc.setCcdEnabled(true);
    const position = options.position ?? origin; const rotation = options.rotation ?? identity;
    desc.setTranslation(position.x, position.y, position.z).setRotation(rotation);
    if (options.mass !== undefined) desc.setAdditionalMass(options.mass);
    if (options.velocity) desc.setLinvel(options.velocity.x, options.velocity.y, options.velocity.z);
    if (options.angularVelocity) desc.setAngvel(options.angularVelocity);
    return world.createRigidBody(desc);
  }

  private addCollider(world: RAPIER.World, options: ColliderOptions): void {
    const shape = options.shape === 'cuboid'
      ? (() => { const d = options.dimensions as Vector3; return RAPIER.ColliderDesc.cuboid(d.x, d.y, d.z); })()
      : RAPIER.ColliderDesc.ball(options.dimensions as number);
    if (options.restitution !== undefined) shape.setRestitution(options.restitution);
    if (options.friction !== undefined) shape.setFriction(options.friction);
    if (options.density !== undefined) shape.setDensity(options.density);
    shape.setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    this.colliders.set(options.objectId, world.createCollider(shape, this.bodies.get(options.bodyId)!));
  }

  private requireWorld(): RAPIER.World {
    if (!this.world) throw new Error('Physics world is not initialized.');
    return this.world;
  }

  private requireDynamicBody(objectId: string): RAPIER.RigidBody {
    const body = this.bodies.get(objectId);
    if (!body) throw new Error(`No rigid body exists: ${objectId}`);
    if (!body.isDynamic()) throw new Error(`Rigid body is not dynamic: ${objectId}`);
    return body;
  }

  private transition(next: SimulationLifecycle, allowed: SimulationLifecycle[]): void {
    if (!allowed.includes(this.lifecycle)) {
      throw new Error(`Cannot transition physics lifecycle from ${this.lifecycle} to ${next}.`);
    }
    this.lifecycle = next;
  }

  private findColliderId(handle: number): string | undefined {
    return [...this.colliders].find(([, collider]) => collider.handle === handle)?.[0];
  }

  private hasColliderForBody(objectId: string): boolean {
    return [...this.colliderDefinitions.values()].some((definition) => definition.bodyId === objectId);
  }

  private toVector(value: { x: number; y: number; z: number }): Vector3 {
    return { x: value.x, y: value.y, z: value.z };
  }

  private notify(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.snapshotListeners) listener(snapshot);
  }

  private getForceForBody(body: RAPIER.RigidBody, objectId: string): Vector3 {
    const mass = this.getMass(body, objectId);
    const gravityForce = { x: 0, y: this.gravity.y * mass, z: 0 };
    const existing = this.lastForce.get(objectId);
    if (!existing) return gravityForce;
    return {
      x: gravityForce.x + existing.x,
      y: gravityForce.y + existing.y,
      z: gravityForce.z + existing.z,
    };
  }

  private getAccelerationForBody(body: RAPIER.RigidBody, objectId: string, force: Vector3): Vector3 {
    const mass = this.getMass(body, objectId);
    const stored = this.lastAcceleration.get(objectId);
    if (!stored) {
      return mass > 0 ? { x: force.x / mass, y: force.y / mass, z: force.z / mass } : { x: 0, y: 0, z: 0 };
    }
    return { x: stored.x, y: stored.y, z: stored.z };
  }

  private getMass(body: RAPIER.RigidBody, objectId: string): number {
    const mass = body.mass();
    return mass > 0 ? mass : this.bodyDefinitions.get(objectId)?.mass ?? 0;
  }

  private recordTrajectorySamples(): void {
    for (const [objectId, body] of this.bodies) {
      if (!body.isDynamic()) continue;
      const state = this.getObjectState(objectId);
      if (!state) continue;
      const runtime = this.runtimeFlags.get(objectId) ?? { isLanded: false, isCompleted: false, lastSampleTime: -Infinity };
      const sample: PhysicsTrajectorySample = {
        objectId,
        simulationTime: state.simulationTime,
        position: copyVector(state.position),
        velocity: copyVector(state.velocity),
        acceleration: copyVector(state.acceleration),
        force: copyVector(state.force),
        lifecycleStatus: state.lifecycleStatus,
        isLanded: runtime.isLanded,
        isCompleted: runtime.isCompleted,
      };
      const samples = this.trajectorySamples.get(objectId) ?? [];
      if (samples.length === 0 || Math.abs(samples[samples.length - 1].simulationTime - sample.simulationTime) > 1e-9) {
        samples.push(sample);
        this.trajectorySamples.set(objectId, samples);
      }
      runtime.lastSampleTime = sample.simulationTime;
      this.runtimeFlags.set(objectId, runtime);
    }
  }

  private evaluateLifecycle(): void {
    if (this.disposed) return;
    for (const [objectId, body] of this.bodies) {
      if (!body.isDynamic()) continue;
      const state = this.getObjectState(objectId);
      if (!state) continue;
      const runtime = this.runtimeFlags.get(objectId) ?? { isLanded: false, isCompleted: false, lastSampleTime: -Infinity };
      if (this.hasColliderForBody(objectId) && !runtime.isLanded && state.position.y <= 0.05 && state.velocity.y <= 0.05) {
        runtime.isLanded = true;
        const preImpact = this.preStepStates.get(objectId);
        const landingEvent: PhysicsEvent = {
          type: 'landing',
          objectId,
          simulationTime: state.simulationTime,
          lifecycleStatus: this.lifecycle,
          data: {
            preImpact: {
              simulationTime: this.simulationTime - this.fixedTimeStep,
              position: copyVector(preImpact?.position ?? state.position),
              velocity: copyVector(preImpact?.velocity ?? state.velocity),
            },
          },
        };
        this.emit('landing', landingEvent);
      }
      if (runtime.isLanded && !runtime.isCompleted) {
        runtime.isCompleted = true;
        this.lifecycle = 'COMPLETED';
        const completionEvent: PhysicsEvent = {
          type: 'completion',
          objectId,
          simulationTime: state.simulationTime,
          lifecycleStatus: 'COMPLETED',
          data: {
            reason: 'ground landing',
            position: copyVector(state.position),
            velocity: copyVector(state.velocity),
          },
        };
        this.emit('completion', completionEvent);
      }
      this.runtimeFlags.set(objectId, runtime);
    }
  }

  private emit(eventType: PhysicsEventType, event: PhysicsEvent): void {
    if (this.disposed) return;
    const listeners = this.listeners.get(eventType);
    if (listeners) {
      for (const listener of listeners) listener(event);
    }
    this.events.push(event);
  }

  private lastForce = new Map<string, Vector3>();
  private lastAcceleration = new Map<string, Vector3>();
}
