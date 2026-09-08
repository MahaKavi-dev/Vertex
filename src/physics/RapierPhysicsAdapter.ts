import RAPIER from '@dimforge/rapier3d-compat';
import type { PhysicsAdapter } from './PhysicsAdapter';
import {
  DEFAULT_FIXED_TIME_STEP,
  EARTH_GRAVITY,
  type ColliderOptions,
  type PhysicsEvent,
  type PhysicsObjectState,
  type PhysicsSnapshot,
  type PhysicsStateListener,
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
  private readonly bodies = new Map<string, RAPIER.RigidBody>();
  private readonly colliders = new Map<string, RAPIER.Collider>();
  private readonly bodyDefinitions = new Map<string, RigidBodyOptions>();
  private readonly colliderDefinitions = new Map<string, ColliderOptions>();
  private readonly accelerations = new Map<string, Vector3>();
  private events: PhysicsEvent[] = [];
  private readonly listeners = new Set<PhysicsStateListener>();
  private gravity = copyVector(EARTH_GRAVITY);
  private fixedTimeStep = DEFAULT_FIXED_TIME_STEP;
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
    this.buildWorld();
    this.transition('READY', ['EDITING', 'STOPPED']);
    this.notify();
  }

  createRigidBody(options: RigidBodyOptions): void {
    const world = this.requireWorld();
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
  }

  removeRigidBody(objectId: string): void {
    const world = this.requireWorld();
    const body = this.bodies.get(objectId);
    if (!body) throw new Error(`No rigid body exists: ${objectId}`);
    world.removeRigidBody(body);
    this.bodies.delete(objectId);
    this.bodyDefinitions.delete(objectId);
    this.accelerations.delete(objectId);
    for (const [colliderId, definition] of this.colliderDefinitions) {
      if (definition.bodyId === objectId) {
        this.colliderDefinitions.delete(colliderId);
        this.colliders.delete(colliderId);
      }
    }
  }

  createCollider(options: ColliderOptions): void {
    const world = this.requireWorld();
    if (!this.bodies.has(options.bodyId)) throw new Error(`No rigid body exists for collider: ${options.bodyId}`);
    if (this.colliderDefinitions.has(options.objectId)) throw new Error(`Collider already exists: ${options.objectId}`);
    this.colliderDefinitions.set(options.objectId, {
      ...options, dimensions: typeof options.dimensions === 'number' ? options.dimensions : copyVector(options.dimensions),
    });
    this.addCollider(world, options);
  }

  setLinearVelocity(objectId: string, velocity: Vector3): void {
    this.requireDynamicBody(objectId).setLinvel(velocity, true);
  }

  applyForce(objectId: string, force: Vector3): void {
    this.requireDynamicBody(objectId).addForce(force, true);
  }

  applyImpulse(objectId: string, impulse: Vector3): void {
    this.requireDynamicBody(objectId).applyImpulse(impulse, true);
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
      const eventQueue = new RAPIER.EventQueue(true);
      world.timestep = this.fixedTimeStep;
      world.step(eventQueue);
      this.simulationTime += this.fixedTimeStep;
      for (const [objectId, body] of this.bodies) {
        const before = previousVelocities.get(objectId) ?? origin;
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
        this.events.push({
          type: 'collision', simulationTime: this.simulationTime,
          objectAId: this.colliderDefinitions.get(first)!.bodyId,
          objectBId: this.colliderDefinitions.get(second)!.bodyId,
          phase: started ? 'started' : 'stopped',
        });
      });
      this.notify();
    }
  }

  pause(): void { this.transition('PAUSED', ['RUNNING']); this.notify(); }
  resume(): void { this.transition('RUNNING', ['PAUSED']); this.notify(); }
  stop(): void { this.requireWorld(); this.transition('STOPPED', ['READY', 'RUNNING', 'PAUSED', 'COMPLETED']); this.notify(); }
  restart(): void { this.reset(); this.start(); }
  complete(): void { this.transition('COMPLETED', ['RUNNING']); this.notify(); }

  reset(): void {
    this.requireWorld();
    this.buildWorld();
    this.simulationTime = 0;
    this.events = [];
    this.accelerations.clear();
    this.lifecycle = 'READY';
    this.notify();
  }

  getObjectState(objectId: string): PhysicsObjectState | undefined {
    const body = this.bodies.get(objectId);
    if (!body) return undefined;
    const position = body.translation(); const rotation = body.rotation();
    const velocity = body.linvel(); const angularVelocity = body.angvel();
    return {
      objectId, position: { x: position.x, y: position.y, z: position.z },
      rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
      velocity: { x: velocity.x, y: velocity.y, z: velocity.z },
      angularVelocity: { x: angularVelocity.x, y: angularVelocity.y, z: angularVelocity.z },
      acceleration: copyVector(this.accelerations.get(objectId)),
      simulationTime: this.simulationTime,
      lifecycle: this.lifecycle,
    };
  }

  getAllObjectStates(): PhysicsObjectState[] {
    return [...this.bodies.keys()].flatMap((objectId) => {
      const state = this.getObjectState(objectId);
      return state ? [state] : [];
    });
  }

  getSnapshot(): PhysicsSnapshot {
    return { lifecycle: this.lifecycle, simulationTime: this.simulationTime, objects: this.getAllObjectStates() };
  }

  subscribe(listener: PhysicsStateListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  drainEvents(): PhysicsEvent[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  getGravity(): Vector3 { return copyVector(this.gravity); }
  getSimulationTime(): number { return this.simulationTime; }
  getLifecycle(): SimulationLifecycle { return this.lifecycle; }

  dispose(): void {
    this.world?.free(); this.world = undefined; this.bodies.clear(); this.colliders.clear(); this.bodyDefinitions.clear();
    this.colliderDefinitions.clear(); this.accelerations.clear(); this.events = []; this.listeners.clear(); this.simulationTime = 0; this.lifecycle = 'STOPPED';
    this.disposed = true;
  }

  private buildWorld(): void {
    this.world?.free();
    this.world = new RAPIER.World(this.gravity);
    this.world.timestep = this.fixedTimeStep;
    this.bodies.clear();
    this.colliders.clear();
    for (const definition of this.bodyDefinitions.values()) this.bodies.set(definition.objectId, this.addBody(this.world, definition));
    for (const definition of this.colliderDefinitions.values()) this.addCollider(this.world, definition);
  }

  private addBody(world: RAPIER.World, options: RigidBodyOptions): RAPIER.RigidBody {
    const desc = options.type === 'dynamic' ? RAPIER.RigidBodyDesc.dynamic() : RAPIER.RigidBodyDesc.fixed();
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

  private toVector(value: { x: number; y: number; z: number }): Vector3 {
    return { x: value.x, y: value.y, z: value.z };
  }

  private notify(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) listener(snapshot);
  }
}
