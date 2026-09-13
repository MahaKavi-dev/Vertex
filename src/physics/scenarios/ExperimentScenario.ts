import type {
  PhysicsEvent,
  PhysicsSnapshot,
  PhysicsTrajectorySample,
} from '../types';

/** Application-facing lifecycle and telemetry surface for an M2 scenario. */
export interface ExperimentScenario {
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