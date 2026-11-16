import type { PhysicsAdapter } from './PhysicsAdapter';
import type { ColliderOptions, PhysicsEvent, PhysicsEventType, PhysicsObjectState, PhysicsSnapshot, PhysicsStateListener, PhysicsTrajectorySample, PhysicsWorldOptions, Quaternion, RigidBodyOptions, SimulationLifecycle, Vector3 } from './types';

/** Application-facing physics capability layer. Rapier is loaded only when a world is initialized. */
export class VertexPhysics {
  private adapter?: PhysicsAdapter;

  constructor(adapter?: PhysicsAdapter) { this.adapter = adapter; }

  async initialize(options?: PhysicsWorldOptions): Promise<void> {
    if (!this.adapter) {
      const { RapierPhysicsAdapter } = await import('./RapierPhysicsAdapter');
      this.adapter = new RapierPhysicsAdapter();
    }
    await this.adapter.initialize(options);
  }

  private get runtime(): PhysicsAdapter {
    if (!this.adapter) throw new Error('Physics runtime is not initialized.');
    return this.adapter;
  }
  createRigidBody(options: RigidBodyOptions): void { this.runtime.createRigidBody(options); }
  removeRigidBody(objectId: string): void { this.runtime.removeRigidBody(objectId); }
  createCollider(options: ColliderOptions): void { this.runtime.createCollider(options); }
  setLinearVelocity(objectId: string, velocity: Vector3): void { this.runtime.setLinearVelocity(objectId, velocity); }
  setPosition(objectId: string, position: Vector3): void { this.runtime.setPosition(objectId, position); }
  setRotation(objectId: string, rotation: Quaternion): void { this.runtime.setRotation(objectId, rotation); }
  setAngularVelocity(objectId: string, angularVelocity: Vector3): void { this.runtime.setAngularVelocity(objectId, angularVelocity); }
  applyForce(objectId: string, force: Vector3): void { this.runtime.applyForce(objectId, force); }
  setForce(objectId: string, force: Vector3): void { this.runtime.setForce(objectId, force); }
  applyTorque(objectId: string, torque: Vector3): void { this.runtime.applyTorque(objectId, torque); }
  createRevoluteJoint(parentId: string, childId: string, axis: Vector3): void { this.runtime.createRevoluteJoint(parentId, childId, axis); }
  createAnchoredRevoluteJoint(
    parentId: string,
    childId: string | null,
    anchorA: Vector3,
    anchorB: Vector3,
    axis: Vector3,
  ): void {
    this.runtime.createAnchoredRevoluteJoint(parentId, childId, anchorA, anchorB, axis);
  }
  applyImpulse(objectId: string, impulse: Vector3): void { this.runtime.applyImpulse(objectId, impulse); }
  start(): void { this.runtime.start(); }
  pause(): void { this.runtime.pause(); }
  resume(): void { this.runtime.resume(); }
  stop(): void { this.runtime.stop(); }
  restart(): void { this.runtime.restart(); }
  complete(): void { this.runtime.complete(); }
  reset(): void { this.runtime.reset(); }
  step(steps = 1): void { this.runtime.step(steps); }
  getObjectState(objectId: string): PhysicsObjectState | undefined { return this.runtime.getObjectState(objectId); }
  getAllObjectStates(): PhysicsObjectState[] { return this.runtime.getAllObjectStates(); }
  getSnapshot(): PhysicsSnapshot { return this.runtime.getSnapshot(); }
  subscribe(listener: PhysicsStateListener): () => void { return this.runtime.subscribe(listener); }
  drainEvents(): PhysicsEvent[] { return this.runtime.drainEvents(); }
  getTrajectorySamples(objectId: string): PhysicsTrajectorySample[] { return this.runtime.getTrajectorySamples(objectId); }
  getAllTrajectorySamples(): PhysicsTrajectorySample[] { return this.runtime.getAllTrajectorySamples(); }
  getEvents(): PhysicsEvent[] { return this.runtime.getEvents(); }
  on(eventType: PhysicsEventType, listener: (event: PhysicsEvent) => void): () => void { return this.runtime.on(eventType, listener); }
  off(eventType: PhysicsEventType, listener: (event: PhysicsEvent) => void): void { this.runtime.off(eventType, listener); }
  getGravity(): Vector3 { return this.runtime.getGravity(); }
  getFixedTimeStep(): number { return this.runtime.getFixedTimeStep(); }
  getRevoluteJointAngle(parentId: string, childId: string | null): number | undefined {
    return this.runtime.getRevoluteJointAngle(parentId, childId);
  }
  getSimulationTime(): number { return this.runtime.getSimulationTime(); }
  getLifecycle(): SimulationLifecycle { return this.runtime.getLifecycle(); }
  dispose(): void { this.adapter?.dispose(); }
}
