import type { PhysicsAdapter } from './PhysicsAdapter';
import { RapierPhysicsAdapter } from './RapierPhysicsAdapter';
import type { ColliderOptions, PhysicsEvent, PhysicsEventType, PhysicsObjectState, PhysicsSnapshot, PhysicsStateListener, PhysicsTrajectorySample, PhysicsWorldOptions, Quaternion, RigidBodyOptions, SimulationLifecycle, Vector3 } from './types';

/** Application-facing physics capability layer. Rendering code consumes state snapshots only. */
export class VertexPhysics {
  private readonly adapter: PhysicsAdapter;

  constructor(adapter: PhysicsAdapter = new RapierPhysicsAdapter()) {
    this.adapter = adapter;
  }
  initialize(options?: PhysicsWorldOptions): Promise<void> { return this.adapter.initialize(options); }
  createRigidBody(options: RigidBodyOptions): void { this.adapter.createRigidBody(options); }
  removeRigidBody(objectId: string): void { this.adapter.removeRigidBody(objectId); }
  createCollider(options: ColliderOptions): void { this.adapter.createCollider(options); }
  setLinearVelocity(objectId: string, velocity: Vector3): void { this.adapter.setLinearVelocity(objectId, velocity); }
  setPosition(objectId: string, position: Vector3): void { this.adapter.setPosition(objectId, position); }
  setRotation(objectId: string, rotation: Quaternion): void { this.adapter.setRotation(objectId, rotation); }
  setAngularVelocity(objectId: string, angularVelocity: Vector3): void { this.adapter.setAngularVelocity(objectId, angularVelocity); }
  applyForce(objectId: string, force: Vector3): void { this.adapter.applyForce(objectId, force); }
  setForce(objectId: string, force: Vector3): void { this.adapter.setForce(objectId, force); }
  applyTorque(objectId: string, torque: Vector3): void { this.adapter.applyTorque(objectId, torque); }
  createRevoluteJoint(parentId: string, childId: string, axis: Vector3): void {
    this.adapter.createRevoluteJoint(parentId, childId, axis);
  }
  applyImpulse(objectId: string, impulse: Vector3): void { this.adapter.applyImpulse(objectId, impulse); }
  start(): void { this.adapter.start(); }
  pause(): void { this.adapter.pause(); }
  resume(): void { this.adapter.resume(); }
  stop(): void { this.adapter.stop(); }
  restart(): void { this.adapter.restart(); }
  complete(): void { this.adapter.complete(); }
  reset(): void { this.adapter.reset(); }
  step(steps = 1): void { this.adapter.step(steps); }
  getObjectState(objectId: string): PhysicsObjectState | undefined { return this.adapter.getObjectState(objectId); }
  getAllObjectStates(): PhysicsObjectState[] { return this.adapter.getAllObjectStates(); }
  getSnapshot(): PhysicsSnapshot { return this.adapter.getSnapshot(); }
  subscribe(listener: PhysicsStateListener): () => void { return this.adapter.subscribe(listener); }
  drainEvents(): PhysicsEvent[] { return this.adapter.drainEvents(); }
  getTrajectorySamples(objectId: string): PhysicsTrajectorySample[] { return this.adapter.getTrajectorySamples(objectId); }
  getAllTrajectorySamples(): PhysicsTrajectorySample[] { return this.adapter.getAllTrajectorySamples(); }
  getEvents(): PhysicsEvent[] { return this.adapter.getEvents(); }
  on(eventType: PhysicsEventType, listener: (event: PhysicsEvent) => void): () => void { return this.adapter.on(eventType, listener); }
  off(eventType: PhysicsEventType, listener: (event: PhysicsEvent) => void): void { this.adapter.off(eventType, listener); }
  getGravity(): Vector3 { return this.adapter.getGravity(); }
  getSimulationTime(): number { return this.adapter.getSimulationTime(); }
  getLifecycle(): SimulationLifecycle { return this.adapter.getLifecycle(); }
  dispose(): void { this.adapter.dispose(); }
}
