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
  advance(dtSeconds: number): PhysicsSnapshot;
  step(steps?: number): PhysicsSnapshot;
  getState(): PhysicsSnapshot;
  getTrajectory(): PhysicsTrajectorySample[];
  drainEvents(): PhysicsEvent[];
  dispose(): void;
}

export const MAX_STEPS_PER_ADVANCE = 240;

/** Carries fractional frame time forward while limiting catch-up work per call. */
export class ScenarioAdvanceClock {
  private accumulatedSeconds = 0;

  advance(
    dtSeconds: number,
    fixedTimeStep: number,
    isRunning: boolean,
    step: (steps: number) => PhysicsSnapshot,
    getSnapshot: () => PhysicsSnapshot,
  ): PhysicsSnapshot {
    if (!Number.isFinite(dtSeconds) || dtSeconds < 0) {
      throw new Error('dtSeconds must be a finite number greater than or equal to zero.');
    }
    if (!Number.isFinite(fixedTimeStep) || fixedTimeStep <= 0) {
      throw new Error('fixedTimeStep must be a finite number greater than zero.');
    }
    if (!isRunning || dtSeconds === 0) return getSnapshot();

    const elapsed = this.accumulatedSeconds + dtSeconds;
    if (!Number.isFinite(elapsed)) {
      throw new Error('Accumulated simulation time must remain finite.');
    }

    const availableSteps = Math.floor(elapsed / fixedTimeStep + 1e-10);
    const steps = Math.min(availableSteps, MAX_STEPS_PER_ADVANCE);
    this.accumulatedSeconds = elapsed - steps * fixedTimeStep;
    if (this.accumulatedSeconds < fixedTimeStep * 1e-10) this.accumulatedSeconds = 0;

    return steps > 0 ? step(steps) : getSnapshot();
  }

  reset(): void {
    this.accumulatedSeconds = 0;
  }
}