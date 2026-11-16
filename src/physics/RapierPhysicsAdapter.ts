import RAPIER from '@dimforge/rapier3d-compat';
import type { PhysicsAdapter } from './PhysicsAdapter';
import {
  DEFAULT_FIXED_TIME_STEP,
  EARTH_GRAVITY,
  type ColliderOptions,
  type PhysicsEvent,
  type PhysicsEventType,
  type PhysicsObjectState,
  type PhysicsPreImpactState,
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
const DEFAULT_MAX_SIMULATION_DURATION = 60 * 60;

const assertFiniteVector = (value: Vector3, name: string): void => {
  if (![value.x, value.y, value.z].every(Number.isFinite)) {
    throw new Error(`${name} must contain only finite numbers.`);
  }
};

const multiplyRotations = (a: Quaternion, b: Quaternion): Quaternion => ({
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
});

const inverseRotation = (value: Quaternion): Quaternion => ({
  x: -value.x,
  y: -value.y,
  z: -value.z,
  w: value.w,
});

/** Rapier-backed implementation. No UI or application configuration is referenced here. */
export class RapierPhysicsAdapter implements PhysicsAdapter {
  private world?: RAPIER.World;
  private eventQueue?: RAPIER.EventQueue;
  private readonly bodies = new Map<string, RAPIER.RigidBody>();
  private readonly colliders = new Map<string, RAPIER.Collider>();
  private readonly bodyDefinitions = new Map<string, RigidBodyOptions>();
  private readonly colliderDefinitions = new Map<string, ColliderOptions>();
  private readonly revoluteJointDefinitions: Array<{ parentId: string; childId: string; axis: Vector3 }> = [];
  private readonly anchoredRevoluteJointDefinitions: Array<{
    parentId: string;
    childId: string | null;
    anchorA: Vector3;
    anchorB: Vector3;
    axis: Vector3;
  }> = [];
  private readonly accelerations = new Map<string, Vector3>();
  private readonly trajectorySamples = new Map<string, PhysicsTrajectorySample[]>();
  private readonly listeners = new Map<PhysicsEventType, Set<(event: PhysicsEvent) => void>>();
  private events: PhysicsEvent[] = [];
  private readonly snapshotListeners = new Set<PhysicsStateListener>();
  private readonly runtimeFlags = new Map<string, { isLanded: boolean; isCompleted: boolean; lastSampleTime: number }>();
  private gravity = copyVector(EARTH_GRAVITY);
  private fixedTimeStep = DEFAULT_FIXED_TIME_STEP;
  private completeOnGroundImpact = true;
  private maxSpeed = 1000;
  private maxSimulationDuration = DEFAULT_MAX_SIMULATION_DURATION;
  private worldBoundary = {
    min: { x: -1000, y: -1000, z: -1000 },
    max: { x: 1000, y: 1000, z: 1000 },
  };
  private readonly boundaryWarned = new Set<string>();
  private simulationTime = 0;
  private lifecycle: SimulationLifecycle = 'EDITING';
  private disposed = false;

  async initialize(options: PhysicsWorldOptions = {}): Promise<void> {
    if (this.disposed) throw new Error('Cannot initialize a disposed physics runtime.');
    await (RAPIER.init as unknown as (options: object) => Promise<void>)({});
    this.gravity = copyVector(options.gravity ?? EARTH_GRAVITY);
    if (![this.gravity.x, this.gravity.y, this.gravity.z].every(Number.isFinite)) {
      throw new Error('gravity must contain only finite numbers.');
    }
    this.fixedTimeStep = options.fixedTimeStep ?? DEFAULT_FIXED_TIME_STEP;
    if (!Number.isFinite(this.fixedTimeStep) || this.fixedTimeStep <= 0) throw new Error('fixedTimeStep must be a finite number greater than zero.');
    this.completeOnGroundImpact = options.completeOnGroundImpact ?? true;
    this.maxSpeed = options.maxSpeed ?? 1000;
    if (!Number.isFinite(this.maxSpeed) || this.maxSpeed <= 0 || this.maxSpeed > 1000) {
      throw new Error('maxSpeed must be a finite number greater than zero and at most 1000.');
    }
    this.maxSimulationDuration = options.maxSimulationDuration ?? DEFAULT_MAX_SIMULATION_DURATION;
    if (!Number.isFinite(this.maxSimulationDuration) || this.maxSimulationDuration <= 0) {
      throw new Error('maxSimulationDuration must be a finite number greater than zero.');
    }
    if (options.worldBoundary) {
      const { min, max } = options.worldBoundary;
      if (![min.x, min.y, min.z, max.x, max.y, max.z].every(Number.isFinite) ||
        min.x >= max.x || min.y >= max.y || min.z >= max.z) {
        throw new Error('worldBoundary must contain finite minimum and maximum vectors.');
      }
      this.worldBoundary = {
        min: copyVector(min),
        max: copyVector(max),
      };
    }
    this.buildWorld();
    this.eventQueue?.free();
    this.eventQueue = new RAPIER.EventQueue(true);
    this.runtimeFlags.clear();
    this.trajectorySamples.clear();
    this.events = [];
    this.transition('READY', ['EDITING', 'STOPPED']);
    this.notify();
  }

  createRigidBody(options: RigidBodyOptions): void {
    const world = this.requireWorld();
    if (this.disposed) throw new Error('Physics world has been disposed.');
    if (this.bodies.has(options.objectId)) throw new Error(`Rigid body already exists: ${options.objectId}`);
    assertFiniteVector(options.position ?? origin, 'position');
    assertFiniteVector(options.velocity ?? origin, 'velocity');
    assertFiniteVector(options.angularVelocity ?? origin, 'angularVelocity');
    const rotation = options.rotation ?? identity;
    if (![rotation.x, rotation.y, rotation.z, rotation.w].every(Number.isFinite)) {
      throw new Error('rotation must contain only finite numbers.');
    }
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
    const dimensions = typeof options.dimensions === 'number'
      ? [options.dimensions]
      : [options.dimensions.x, options.dimensions.y, options.dimensions.z];
    if (!dimensions.every((dimension) => Number.isFinite(dimension) && dimension > 0)) {
      throw new Error('collider dimensions must be finite numbers greater than zero.');
    }
    for (const [name, value] of [['restitution', options.restitution], ['friction', options.friction]] as const) {
      if (value !== undefined && !Number.isFinite(value)) {
        throw new Error(`${name} must be a finite number.`);
      }
    }
    this.colliderDefinitions.set(options.objectId, {
      ...options, dimensions: typeof options.dimensions === 'number' ? options.dimensions : copyVector(options.dimensions),
    });
    this.addCollider(world, options);
  }

  setLinearVelocity(objectId: string, velocity: Vector3): void {
    assertFiniteVector(velocity, 'velocity');
    this.requireDynamicBody(objectId).setLinvel(velocity, true);
  }

  setPosition(objectId: string, position: Vector3): void {
    assertFiniteVector(position, 'position');
    this.requireBody(objectId).setTranslation(position, true);
  }

  setRotation(objectId: string, rotation: Quaternion): void {
    if (![rotation.x, rotation.y, rotation.z, rotation.w].every(Number.isFinite)) {
      throw new Error('rotation must contain only finite numbers.');
    }
    this.requireBody(objectId).setRotation(rotation, true);
  }

  setAngularVelocity(objectId: string, angularVelocity: Vector3): void {
    assertFiniteVector(angularVelocity, 'angularVelocity');
    this.requireDynamicBody(objectId).setAngvel(angularVelocity, true);
  }

  applyForce(objectId: string, force: Vector3): void {
    assertFiniteVector(force, 'force');
    const body = this.requireDynamicBody(objectId);
    body.addForce(force, true);
    this.lastForce.set(objectId, { x: force.x, y: force.y, z: force.z });
    const mass = this.getMass(body, objectId);
    const acceleration = mass > 0 ? { x: force.x / mass, y: force.y / mass, z: force.z / mass } : copyVector(origin);
    this.lastAcceleration.set(objectId, acceleration);
  }

  setForce(objectId: string, force: Vector3): void {
    assertFiniteVector(force, 'force');
    this.requireDynamicBody(objectId).resetForces(false);
    this.applyForce(objectId, force);
  }

  applyTorque(objectId: string, torque: Vector3): void {
    assertFiniteVector(torque, 'torque');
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

  createAnchoredRevoluteJoint(
    parentId: string,
    childId: string | null,
    anchorA: Vector3,
    anchorB: Vector3,
    axis: Vector3,
  ): void {
    if (![anchorA.x, anchorA.y, anchorA.z, anchorB.x, anchorB.y, anchorB.z].every(Number.isFinite)) {
      throw new Error('revolute joint anchors must contain only finite numbers.');
    }
    if (![axis.x, axis.y, axis.z].every(Number.isFinite) || Math.hypot(axis.x, axis.y, axis.z) === 0) {
      throw new Error('revolute joint axis must be a finite non-zero vector.');
    }
    const parent = this.bodies.get(parentId);
    if (!parent) throw new Error(`No rigid body exists: ${parentId}`);
    const magnitude = Math.hypot(axis.x, axis.y, axis.z);
    const normalizedAxis = { x: axis.x / magnitude, y: axis.y / magnitude, z: axis.z / magnitude };
    this.anchoredRevoluteJointDefinitions.push({
      parentId, childId, anchorA: copyVector(anchorA), anchorB: copyVector(anchorB), axis: normalizedAxis,
    });
    if (childId === null) {
      const worldAnchor = this.world!.createRigidBody(
        RAPIER.RigidBodyDesc.fixed().setTranslation(anchorB.x, anchorB.y, anchorB.z),
      );
      this.world!.createImpulseJoint(
        RAPIER.JointData.revolute(anchorA, { x: 0, y: 0, z: 0 }, normalizedAxis),
        parent,
        worldAnchor,
        true,
      );
      return;
    }
    const child = this.bodies.get(childId);
    if (!child) throw new Error(`No rigid body exists: ${childId}`);
    this.world!.createImpulseJoint(
      RAPIER.JointData.revolute(anchorA, anchorB, normalizedAxis),
      parent,
      child,
      true,
    );
  }

  getRevoluteJointAngle(parentId: string, childId: string | null): number | undefined {
    const regularJoint = this.revoluteJointDefinitions.find(
      (joint) => joint.parentId === parentId && joint.childId === childId,
    );
    const anchoredJoint = this.anchoredRevoluteJointDefinitions.find(
      (joint) => joint.parentId === parentId && joint.childId === childId,
    );
    const axis = regularJoint?.axis ?? anchoredJoint?.axis;
    const parent = this.bodies.get(parentId);
    const child = childId === null ? undefined : this.bodies.get(childId);
    if (!axis || !parent || (childId !== null && !child)) return undefined;

    const initialParent = this.bodyDefinitions.get(parentId)?.rotation ?? identity;
    const initialChild = childId === null
      ? identity
      : this.bodyDefinitions.get(childId)?.rotation ?? identity;
    const currentParent = parent.rotation();
    const currentChild = child?.rotation() ?? identity;
    const initialRelative = multiplyRotations(inverseRotation(initialParent), initialChild);
    const currentRelative = multiplyRotations(inverseRotation(currentParent), currentChild);
    const change = multiplyRotations(currentRelative, inverseRotation(initialRelative));
    const projection = change.x * axis.x + change.y * axis.y + change.z * axis.z;
    const angle = 2 * Math.atan2(projection, change.w);
    return ((angle + Math.PI) % (2 * Math.PI) + (2 * Math.PI)) % (2 * Math.PI) - Math.PI;
  }

  applyImpulse(objectId: string, impulse: Vector3): void {
    assertFiniteVector(impulse, 'impulse');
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
      const previousVelocities = new Map<string, Vector3>();
      for (const [objectId, body] of this.bodies) previousVelocities.set(objectId, this.toVector(body.linvel()));
      const eventQueue = this.eventQueue;
      if (!eventQueue) throw new Error('Physics event queue is not initialized.');
      world.timestep = this.fixedTimeStep;
      world.step(eventQueue);
      this.simulationTime += this.fixedTimeStep;
      this.enforceSafety();
      for (const [objectId, body] of this.bodies) {
        const before = previousStates.get(objectId)?.velocity ?? origin;
        const velocity = this.toVector(body.linvel());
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
        const objectAId = this.colliderDefinitions.get(first)!.bodyId;
        const objectBId = this.colliderDefinitions.get(second)!.bodyId;
        const event: PhysicsEvent = {
          type: 'collision', simulationTime: this.simulationTime, lifecycleStatus: this.lifecycle,
          objectAId,
          objectBId,
          phase: started ? 'started' : 'stopped',
        };
        this.emit('collision', event);
        if (started) {
          this.evaluateLandingContact(objectAId, objectBId, first, second, previousStates);
        }
      });
      this.evaluateMaximumDuration();
      this.recordTrajectorySamples();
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
    this.boundaryWarned.clear();
    this.events = [];
    this.accelerations.clear();
    this.trajectorySamples.clear();
    this.runtimeFlags.clear();
    for (const objectId of this.bodies.keys()) this.runtimeFlags.set(objectId, { isLanded: false, isCompleted: false, lastSampleTime: -Infinity });
    this.lastForce.clear();
    this.lastAcceleration.clear();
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
    return {
      objectId,
      position: { x: position.x, y: position.y, z: position.z },
      rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
      velocity: { x: velocity.x, y: velocity.y, z: velocity.z },
      angularVelocity: { x: angularVelocity.x, y: angularVelocity.y, z: angularVelocity.z },
      acceleration,
      force,
      mass: this.getMass(body, objectId),
      simulationTime: this.simulationTime,
      lifecycle: this.lifecycle,
      lifecycleStatus: this.lifecycle,
      isLanded: flags.isLanded,
      isCompleted: flags.isCompleted,
    };
  }

  getAllObjectStates(): PhysicsObjectState[] {
    return [...this.bodies.keys()].flatMap((objectId) => {
      const state = this.getObjectState(objectId);
      return state ? [state] : [];
    });
  }

  getGravity(): Vector3 { return copyVector(this.gravity); }
  getFixedTimeStep(): number { return this.fixedTimeStep; }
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
    this.anchoredRevoluteJointDefinitions.length = 0;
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
    for (const definition of this.anchoredRevoluteJointDefinitions) {
      const parent = this.bodies.get(definition.parentId);
      if (!parent) throw new Error('Cannot restore revolute joint: parent rigid body is missing.');
      if (definition.childId === null) {
        const worldAnchor = this.world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(
            definition.anchorB.x,
            definition.anchorB.y,
            definition.anchorB.z,
          ),
        );
        this.world.createImpulseJoint(
          RAPIER.JointData.revolute(definition.anchorA, { x: 0, y: 0, z: 0 }, definition.axis),
          parent,
          worldAnchor,
          true,
        );
        continue;
      }
      const child = this.bodies.get(definition.childId);
      if (!child) throw new Error('Cannot restore revolute joint: child rigid body is missing.');
      this.world.createImpulseJoint(
        RAPIER.JointData.revolute(definition.anchorA, definition.anchorB, definition.axis),
        parent,
        child,
        true,
      );
    }
  }

  private addBody(world: RAPIER.World, options: RigidBodyOptions): RAPIER.RigidBody {
    const desc = options.type === 'dynamic' ? RAPIER.RigidBodyDesc.dynamic() : RAPIER.RigidBodyDesc.fixed();
    if (options.type === 'dynamic') desc.setCcdEnabled(true);
    if (options.type === 'dynamic' && options.canSleep !== undefined) {
      desc.setCanSleep(options.canSleep);
    }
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

  private requireBody(objectId: string): RAPIER.RigidBody {
    const body = this.bodies.get(objectId);
    if (!body) throw new Error(`No rigid body exists: ${objectId}`);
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

  private toVector(value: { x: number; y: number; z: number }): Vector3 {
    return { x: value.x, y: value.y, z: value.z };
  }

  private enforceSafety(): void {
    if (!Number.isFinite(this.simulationTime)) {
      this.lifecycle = 'STOPPED';
      throw new Error('Physics simulation time became non-finite.');
    }
    for (const [objectId, body] of this.bodies) {
      if (!body.isDynamic()) continue;
      const velocity = body.linvel();
      const speed = Math.hypot(velocity.x, velocity.y, velocity.z);
      const position = body.translation();
      const rotation = body.rotation();
      const angularVelocity = body.angvel();
      const stateValues = [
        position.x, position.y, position.z,
        velocity.x, velocity.y, velocity.z,
        rotation.x, rotation.y, rotation.z, rotation.w,
        angularVelocity.x, angularVelocity.y, angularVelocity.z,
      ];
      if (!Number.isFinite(speed) || !stateValues.every(Number.isFinite)) {
        this.lifecycle = 'STOPPED';
        throw new Error(`Non-finite physics state for object "${objectId}" at ${this.simulationTime} seconds.`);
      }
      if (speed > this.maxSpeed) {
        const scale = this.maxSpeed / speed;
        body.setLinvel({
          x: velocity.x * scale,
          y: velocity.y * scale,
          z: velocity.z * scale,
        }, true);
      }
      const outside =
        position.x < this.worldBoundary.min.x || position.x > this.worldBoundary.max.x ||
        position.y < this.worldBoundary.min.y || position.y > this.worldBoundary.max.y ||
        position.z < this.worldBoundary.min.z || position.z > this.worldBoundary.max.z;
      if (!outside) continue;
      const clamped = {
        x: Math.max(this.worldBoundary.min.x, Math.min(this.worldBoundary.max.x, position.x)),
        y: Math.max(this.worldBoundary.min.y, Math.min(this.worldBoundary.max.y, position.y)),
        z: Math.max(this.worldBoundary.min.z, Math.min(this.worldBoundary.max.z, position.z)),
      };
      body.setTranslation(clamped, true);
      body.setLinvel(origin, true);
      body.setAngvel(origin, true);
      if (!this.boundaryWarned.has(objectId)) {
        this.boundaryWarned.add(objectId);
        const event: PhysicsEvent = {
          type: 'warning',
          objectId,
          simulationTime: this.simulationTime,
          lifecycleStatus: this.lifecycle,
          data: { reason: 'world-boundary', position: copyVector(clamped) },
        };
        this.events.push(event);
        this.emit('warning', event);
      }
    }
  }

  private evaluateLandingContact(
    objectAId: string,
    objectBId: string,
    colliderAId: string,
    colliderBId: string,
    previousStates: Map<string, PhysicsObjectState>,
  ): void {
    const groundId = objectAId.toLowerCase().includes('ground')
      ? objectAId
      : objectBId.toLowerCase().includes('ground')
        ? objectBId
        : undefined;
    const dynamicId = groundId === objectAId ? objectBId : objectAId;
    const groundColliderId = groundId === objectAId ? colliderAId : colliderBId;
    const dynamicColliderId = groundId === objectAId ? colliderBId : colliderAId;
    const ground = groundId ? this.bodies.get(groundId) : undefined;
    const dynamicBody = this.bodies.get(dynamicId);
    if (!ground || ground.isDynamic() || !dynamicBody?.isDynamic()) return;

    const preImpactState = previousStates.get(dynamicId);
    if (!preImpactState || preImpactState.velocity.y > 0) return;
    const runtime = this.runtimeFlags.get(dynamicId);
    if (!runtime || runtime.isLanded) return;

    runtime.isLanded = true;
    this.correctGroundPenetration(groundColliderId, dynamicColliderId, ground, dynamicBody);
    const preImpact: PhysicsPreImpactState = {
      position: copyVector(preImpactState.position),
      velocity: copyVector(preImpactState.velocity),
      simulationTime: preImpactState.simulationTime,
    };
    this.emit('landing', {
      type: 'landing',
      objectId: dynamicId,
      objectAId: dynamicId,
      objectBId: groundId,
      phase: 'started',
      simulationTime: this.simulationTime,
      lifecycleStatus: this.lifecycle,
      preImpact,
    });

    if (this.completeOnGroundImpact && this.lifecycle === 'RUNNING') {
      runtime.isCompleted = true;
      this.lifecycle = 'COMPLETED';
      const state = this.getObjectState(dynamicId);
      this.emit('completion', {
        type: 'completion',
        objectId: dynamicId,
        simulationTime: this.simulationTime,
        lifecycleStatus: 'COMPLETED',
        data: state ? { position: copyVector(state.position), velocity: copyVector(state.velocity) } : undefined,
      });
    }
    this.runtimeFlags.set(dynamicId, runtime);
  }

  private correctGroundPenetration(
    groundColliderId: string,
    dynamicColliderId: string,
    groundBody: RAPIER.RigidBody,
    dynamicBody: RAPIER.RigidBody,
  ): void {
    const groundCollider = this.colliders.get(groundColliderId);
    const dynamicCollider = this.colliders.get(dynamicColliderId);
    if (!groundCollider || !dynamicCollider) return;

    const groundTop = groundCollider.translation().y +
      this.getVerticalColliderExtent(groundColliderId, groundBody);
    const minimumCenterY = groundTop + this.getVerticalColliderExtent(dynamicColliderId, dynamicBody);
    const position = dynamicBody.translation();
    if (position.y >= minimumCenterY) return;

    dynamicBody.setTranslation({ x: position.x, y: minimumCenterY, z: position.z }, true);
    const velocity = dynamicBody.linvel();
    if (velocity.y < 0) dynamicBody.setLinvel({ x: velocity.x, y: 0, z: velocity.z }, true);
  }

  private getVerticalColliderExtent(colliderId: string, body: RAPIER.RigidBody): number {
    const definition = this.colliderDefinitions.get(colliderId);
    if (!definition) return 0;
    if (definition.shape === 'ball') return definition.dimensions as number;

    const dimensions = definition.dimensions as Vector3;
    const rotation = body.rotation();
    const verticalX = 2 * (rotation.x * rotation.y - rotation.z * rotation.w);
    const verticalY = 1 - 2 * (rotation.x * rotation.x + rotation.z * rotation.z);
    const verticalZ = 2 * (rotation.y * rotation.z + rotation.x * rotation.w);
    return Math.abs(verticalX) * dimensions.x +
      Math.abs(verticalY) * dimensions.y +
      Math.abs(verticalZ) * dimensions.z;
  }

  private evaluateMaximumDuration(): void {
    if (this.lifecycle !== 'RUNNING' || this.simulationTime + 1e-9 < this.maxSimulationDuration) return;
    this.lifecycle = 'COMPLETED';
    for (const runtime of this.runtimeFlags.values()) runtime.isCompleted = true;
    this.emit('completion', {
      type: 'completion',
      simulationTime: this.simulationTime,
      lifecycleStatus: 'COMPLETED',
      data: { reason: 'maximum-simulation-duration' },
    });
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
