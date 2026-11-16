import type {
  ColliderOptions,
  PhysicsEvent,
  PhysicsEventType,
  PhysicsObjectState,
  PhysicsSnapshot,
  PhysicsStateListener,
  PhysicsTrajectorySample,
  PhysicsWorldOptions,
  Quaternion,
  RigidBodyOptions,
  SimulationLifecycle,
  Vector3,
} from './types';

/** Boundary that prevents application code from depending on Rapier directly. */
export interface PhysicsAdapter {
  initialize(options?: PhysicsWorldOptions): Promise<void>;
  createRigidBody(options: RigidBodyOptions): void;
  removeRigidBody(objectId: string): void;
  createCollider(options: ColliderOptions): void;
  setLinearVelocity(objectId: string, velocity: Vector3): void;
  setPosition(objectId: string, position: Vector3): void;
  setRotation(objectId: string, rotation: Quaternion): void;
  setAngularVelocity(objectId: string, angularVelocity: Vector3): void;
  /** Adds a persistent world-space force in newtons. */
  applyForce(objectId: string, force: Vector3): void;
  /** Replaces the persistent world-space force acting on a body. */
  setForce(objectId: string, force: Vector3): void;
  /** Applies a world-space torque in newton-metres. */
  applyTorque(objectId: string, torque: Vector3): void;
  createRevoluteJoint(parentId: string, childId: string, axis: Vector3): void;
  createAnchoredRevoluteJoint(
    parentId: string,
    childId: string | null,
    anchorA: Vector3,
    anchorB: Vector3,
    axis: Vector3,
  ): void;
  /** Applies an instantaneous world-space impulse in newton-seconds. */
  applyImpulse(objectId: string, impulse: Vector3): void;
  start(): void;
  step(steps?: number): void;
  pause(): void;
  resume(): void;
  stop(): void;
  restart(): void;
  complete(): void;
  reset(): void;
  getObjectState(objectId: string): PhysicsObjectState | undefined;
  getAllObjectStates(): PhysicsObjectState[];
  getSnapshot(): PhysicsSnapshot;
  subscribe(listener: PhysicsStateListener): () => void;
  drainEvents(): PhysicsEvent[];
  getTrajectorySamples(objectId: string): PhysicsTrajectorySample[];
  getAllTrajectorySamples(): PhysicsTrajectorySample[];
  getEvents(): PhysicsEvent[];
  on(eventType: PhysicsEventType, listener: (event: PhysicsEvent) => void): () => void;
  off(eventType: PhysicsEventType, listener: (event: PhysicsEvent) => void): void;
  getGravity(): Vector3;
  getFixedTimeStep(): number;
  getRevoluteJointAngle(parentId: string, childId: string | null): number | undefined;
  getSimulationTime(): number;
  getLifecycle(): SimulationLifecycle;
  dispose(): void;
}
