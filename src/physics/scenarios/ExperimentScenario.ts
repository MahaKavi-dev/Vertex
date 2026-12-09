import type { VertexPhysics } from '../VertexPhysics';
import type {
  PhysicsEvent,
  PhysicsSnapshot,
  PhysicsTrajectorySample,
  SimulationLifecycle,
} from '../types';
import type {
  M3ExperimentCompletion,
  M3NumericalSample,
} from '../../modules/physics/types/runtimeTelemetry';

/** A single spatial-temporal wave displacement sample for the wave_motion experiment. */
export interface WaveDisplacementSample {
  time: number;
  x: number;
  displacement: number;
}

export interface WaveMotionParameters {
  frequency: number;
  amplitude: number;
  wavelength: number;
  waveSpeed: number;
  period: number;
  waveNumber: number;
  angularFrequency: number;
}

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
  advance?(dtSeconds: number): PhysicsSnapshot;
  getState(): PhysicsSnapshot;
  getTrajectory(): PhysicsTrajectorySample[];
  drainEvents(): PhysicsEvent[];
  dispose(): void;
  /** M4 contract: timestamped numerical samples consumed by M3 measurement extractors. */
  getNumericalSamples?(): M3NumericalSample[];
  /** M4 contract: completion marker with final state and reason for numerical scenarios. */
  getNumericalCompletion?(): M3ExperimentCompletion | undefined;
  /** M4 contract: time-and-space samples for the computed wave-motion experiment. */
  getWaveSamples?(): WaveDisplacementSample[];
  /** M4 contract: derived wave quantities used by M3 measurement extractors. */
  getWaveParameters?(): WaveMotionParameters;
}
