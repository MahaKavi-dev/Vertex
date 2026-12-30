import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { WaveMotionScenario } from '../../src/physics/scenarios/numerical/waveMotionScenario';

describe('WaveMotionScenario', () => {
  let scenario: WaveMotionScenario;
  beforeEach(async () => {
    scenario = new WaveMotionScenario({
      frequency: 2,
      amplitude: 0.5,
      wavelength: 4,
    });
    await scenario.initialize();
    scenario.start();
  });
  afterEach(() => scenario.dispose());

  it('collects wave samples after steps', () => {
    scenario.step(5);
    const samples = scenario.getWaveSamples();
    expect(samples.length).toBeGreaterThan(0);
  });

  it('samples have time, x, displacement fields', () => {
    scenario.step(3);
    const samples = scenario.getWaveSamples();
    const s = samples[0];
    expect(s).toHaveProperty('time');
    expect(s).toHaveProperty('x');
    expect(s).toHaveProperty('displacement');
    expect(typeof s.displacement).toBe('number');
  });

  it('displacement follows wave equation y = A*sin(kx - omega*t)', () => {
    scenario.step(1);
    const samples = scenario.getWaveSamples();
    // After 1 step, t = 1/60 s
    const A = 0.5;
    const f = 2;
    const lambda = 4;
    const k = (2 * Math.PI) / lambda;
    const omega = 2 * Math.PI * f;
    // Check a sample at x=0
    const atX0 = samples.find((s) => s.x === 0);
    if (atX0) {
      const expected = A * Math.sin(k * 0 - omega * atX0.time);
      expect(atX0.displacement).toBeCloseTo(expected, 5);
    }
  });

  it('covers multiple spatial positions per time step', () => {
    scenario.step(1);
    const samples = scenario.getWaveSamples();
    const uniqueX = new Set(samples.map((s) => s.x));
    expect(uniqueX.size).toBeGreaterThan(1);
  });

  it('exposes wave parameters and records a five-period time-space series', () => {
    const parameters = scenario.getWaveParameters();
    expect(parameters).toMatchObject({
      waveSpeed: 8,
      period: 0.5,
      wavelength: 4,
    });

    scenario.step(150);
    const samples = scenario.getWaveSamples();
    const times = [...new Set(samples.map((sample) => sample.time))];
    expect(times.length).toBeGreaterThan(1);
    expect(Math.max(...times)).toBeCloseTo(5 * parameters.period, 3);
    expect(new Set(samples.map((sample) => sample.x)).size).toBe(41);
    expect(scenario.getNumericalCompletion()).toMatchObject({
      completed: true,
      reason: 'completed five wave periods',
    });
  });

  it('publishes fixed-position probes that change when wavelength changes', async () => {
    const longerWave = new WaveMotionScenario({
      frequency: 2,
      amplitude: 0.5,
      wavelength: 8,
    });
    await longerWave.initialize();
    try {
      const shortWaveProbe = scenario.getWaveProbeSamples()[0].channels.waveProbe1;
      const longWaveProbe = longerWave.getWaveProbeSamples()[0].channels.waveProbe1;
      expect(shortWaveProbe).toBeCloseTo(0.5, 10);
      expect(longWaveProbe).toBeCloseTo(0.5 * Math.sin(Math.PI / 4), 10);
      expect(longWaveProbe).not.toBeCloseTo(shortWaveProbe, 3);
    } finally {
      longerWave.dispose();
    }
  });
});
