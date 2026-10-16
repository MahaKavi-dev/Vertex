import type { VertexPhysics } from '../VertexPhysics';
import type {
  PhysicsEvent,
  PhysicsSnapshot,
  PhysicsTrajectorySample,
  SimulationLifecycle,
} from '../types';

/** Application-facing lifecycle and telemetry surface for an M2 scenario. */
export interface ExperimentScenario {
  readonly physics: VertexPhysics;
  readonly lifecycle: SimulationLifecycle;
  initialize(): Promise<void>;
  start(): void;
  pause(): void;
  resume(): void;
  reset(): void;
  restart(): void;
  step(steps?: number): PhysicsSnapshot;
  getState(): PhysicsSnapshot;
  getTrajectory(): PhysicsTrajectorySample[];
  drainEvents(): PhysicsEvent[];
  dispose(): void;
}