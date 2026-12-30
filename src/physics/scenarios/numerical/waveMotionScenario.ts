import type { M3ExperimentCompletion } from '../../../modules/physics/types/runtimeTelemetry';
import { GenericPhysicsScenario } from '../genericPhysicsScenario';
import type {
  ExperimentScenario,
  WaveDisplacementSample,
  WaveMotionParameters,
} from '../ExperimentScenario';
import type { PhysicsSnapshot } from '../../types';
import { readNonNegativeNumber, readPositiveNumber } from './numericalSettings';

const SPATIAL_INTERVALS = 40;
/** Four fixed probes in metres; their spacing does not change with the configured wavelength. */
export const WAVE_PROBE_POSITIONS = [0, 1, 2, 3] as const;

export interface WaveProbeSample {
  time: number;
  channels: {
    waveProbe0: number;
    waveProbe1: number;
    waveProbe2: number;
    waveProbe3: number;
  };
}

/** Computed wave output sampled over both time and a wavelength-long spatial grid. */
export class WaveMotionScenario implements ExperimentScenario {
  private readonly inner: GenericPhysicsScenario;
  private readonly samples: WaveDisplacementSample[] = [];
  private readonly probeSamples: WaveProbeSample[] = [];
  private readonly spatialGrid: number[];
  private readonly parameters: WaveMotionParameters;
  private completion?: M3ExperimentCompletion;

  get physics() { return this.inner.physics; }
  get lifecycle() { return this.inner.lifecycle; }

  constructor(config: Record<string, unknown>) {
    const frequency = readPositiveNumber(config, 'frequency', 2);
    const amplitude = readNonNegativeNumber(config, 'amplitude', 0.5);
    const wavelength = readPositiveNumber(config, 'wavelength', 4);
    const period = 1 / frequency;
    this.parameters = {
      frequency,
      amplitude,
      wavelength,
      waveSpeed: frequency * wavelength,
      period,
      waveNumber: (2 * Math.PI) / wavelength,
      angularFrequency: 2 * Math.PI * frequency,
    };
    this.spatialGrid = Array.from(
      { length: SPATIAL_INTERVALS + 1 },
      (_, index) => (index / SPATIAL_INTERVALS) * wavelength,
    );
    this.inner = new GenericPhysicsScenario('wave_motion', {
      ...config,
      duration: 5 * period,
    });
  }

  async initialize(): Promise<void> {
    this.samples.length = 0;
    this.probeSamples.length = 0;
    this.completion = undefined;
    await this.inner.initialize();
    this.sampleAtTime(0);
  }

  start(): void { this.inner.start(); }
  pause(): void { this.inner.pause(); }
  resume(): void { this.inner.resume(); }

  reset(): void {
    this.samples.length = 0;
    this.probeSamples.length = 0;
    this.completion = undefined;
    this.inner.reset();
    this.sampleAtTime(0);
  }

  restart(): void {
    this.reset();
    this.start();
  }

  dispose(): void { this.inner.dispose(); }

  step(steps = 1): PhysicsSnapshot {
    if (!Number.isInteger(steps) || steps < 1) {
      throw new Error('Wave scenario steps must be a positive integer.');
    }

    let snapshot = this.inner.getState();
    for (let index = 0; index < steps && this.lifecycle === 'RUNNING'; index += 1) {
      snapshot = this.inner.step(1);
      this.sampleAtTime(snapshot.simulationTime);
      if (snapshot.lifecycle === 'COMPLETED') this.captureCompletion(snapshot);
    }
    return snapshot;
  }

  getState(): PhysicsSnapshot { return this.inner.getState(); }
  getTrajectory() { return this.inner.getTrajectory(); }
  drainEvents() { return this.inner.drainEvents(); }
  getWaveSamples(): WaveDisplacementSample[] { return this.samples.map((sample) => ({ ...sample })); }
  getWaveProbeSamples(): WaveProbeSample[] {
    return this.probeSamples.map((sample) => ({
      time: sample.time,
      channels: { ...sample.channels },
    }));
  }
  getWaveParameters(): WaveMotionParameters { return { ...this.parameters }; }
  getNumericalCompletion(): M3ExperimentCompletion | undefined {
    return this.completion ? structuredClone(this.completion) : undefined;
  }

  private sampleAtTime(time: number): void {
    const probeValues = WAVE_PROBE_POSITIONS.map((x) =>
      this.parameters.amplitude * Math.sin(
        this.parameters.waveNumber * x - this.parameters.angularFrequency * time,
      ),
    );
    if (probeValues.some((value) => !Number.isFinite(value))) {
      throw new Error(`wave_motion produced a non-finite probe value at t=${time}.`);
    }
    this.probeSamples.push({
      time,
      channels: {
        waveProbe0: probeValues[0],
        waveProbe1: probeValues[1],
        waveProbe2: probeValues[2],
        waveProbe3: probeValues[3],
      },
    });

    for (const x of this.spatialGrid) {
      const displacement = this.parameters.amplitude * Math.sin(
        this.parameters.waveNumber * x - this.parameters.angularFrequency * time,
      );
      if (!Number.isFinite(displacement)) {
        throw new Error(`wave_motion produced a non-finite displacement at x=${x}, t=${time}.`);
      }
      this.samples.push({ time, x, displacement });
    }
  }

  private captureCompletion(snapshot: PhysicsSnapshot): void {
    if (this.completion) return;
    const object = snapshot.objects.find((state) => state.objectId === 'primary_body');
    if (!object) throw new Error('wave_motion completed without its primary runtime state.');
    this.completion = {
      completed: true,
      time: snapshot.simulationTime,
      finalStates: [{
        objectId: object.objectId,
        time: snapshot.simulationTime,
        position: { ...object.position },
        velocity: { ...object.velocity },
        acceleration: { ...object.acceleration },
      }],
      reason: 'completed five wave periods',
    };
  }
}
