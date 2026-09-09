import type {
  ColliderOptions,
  PhysicsEvent,
  PhysicsEventType,
  PhysicsObjectState,
  PhysicsTrajectorySample,
  PhysicsWorldOptions,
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
  /** Adds a persistent world-space force in newtons. */
  applyForce(objectId: string, force: Vector3): void;
  /** Applies an instantaneous world-space impulse in newton-seconds. */
  applyImpulse(objectId: string, impulse: Vector3): void;
  step(steps?: number): void;
  pause(): void;
  resume(): void;
  stop(): void;
  reset(): void;
  getObjectState(objectId: string): PhysicsObjectState | undefined;
  getAllObjectStates(): PhysicsObjectState[];
  getGravity(): Vector3;
  getSimulationTime(): number;
  getLifecycle(): SimulationLifecycle;
  getTrajectorySamples(objectId: string): PhysicsTrajectorySample[];
  getAllTrajectorySamples(): PhysicsTrajectorySample[];
  getEvents(): PhysicsEvent[];
  on(eventType: PhysicsEventType, listener: (event: PhysicsEvent) => void): () => void;
  off(eventType: PhysicsEventType, listener: (event: PhysicsEvent) => void): void;
  dispose(): void;
}
