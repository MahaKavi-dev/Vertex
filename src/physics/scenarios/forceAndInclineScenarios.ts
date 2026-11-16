export const FORCE_PRIMARY_OBJECT_ID = 'primary_body';
export const FORCE_SECONDARY_OBJECT_ID = 'secondary_body';
export const INCLINE_OBJECT_ID = 'incline';
export const INCLINE_BLOCK_ID = 'incline_block';

import type { VertexPhysics } from '../VertexPhysics';
import type {
  PhysicsEvent,
  PhysicsSnapshot,
  PhysicsTrajectorySample,
  SimulationLifecycle,
} from '../types';

/** Compatibility base kept for M3 consumers while the families have separate implementations. */
export abstract class ForceAndInclineScenario {
  abstract readonly physics: VertexPhysics;
  abstract readonly lifecycle: SimulationLifecycle;
  abstract readonly snapshot: PhysicsSnapshot;
  abstract initialize(): Promise<void>;
  abstract start(): void;
  abstract pause(): void;
  abstract resume(): void;
  abstract stop(): void;
  abstract restart(): void;
  abstract reset(): void;
  abstract advance(dtSeconds: number): PhysicsSnapshot;
  abstract step(steps?: number): PhysicsSnapshot;
  abstract getState(): PhysicsSnapshot;
  abstract getTrajectory(): PhysicsTrajectorySample[];
  abstract drainEvents(): PhysicsEvent[];
  abstract dispose(): void;
}
