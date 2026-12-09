import { afterEach, describe, expect, it } from 'vitest';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';
import { createExperimentScenario, GenericPhysicsScenario } from '../../src/physics';
import type { ExperimentScenario } from '../../src/physics/scenarios/ExperimentScenario';

const scenarios: ExperimentScenario[] = [];

afterEach(() => scenarios.splice(0).forEach((scenario) => scenario.dispose()));

describe('advanced motion scenarios', () => {
  it.each([
    'uniform_circular_motion',
    'rotational_motion',
    'spring_mass_oscillator',
    'simple_pendulum',
    'damped_oscillation',
  ] as const)('%s uses RK4 and exposes M3 numerical telemetry', async (experimentId) => {
    const scenario = createExperimentScenario(
      experimentId,
      getDefaultConfigForExperiment(experimentId),
    );
    scenarios.push(scenario);
    expect(scenario).not.toBeInstanceOf(GenericPhysicsScenario);

    await scenario.initialize();
    scenario.start();
    scenario.step(12);

    const samples = scenario.getNumericalSamples?.();
    expect(samples).toBeDefined();
    expect(samples!.length).toBeGreaterThan(1);
    expect(samples!.every((sample) =>
      Number.isFinite(sample.time) &&
      Number.isFinite(sample.position.x) &&
      Number.isFinite(sample.velocity.x),
    )).toBe(true);
    expect(scenario.getState().simulationTime).toBeCloseTo(0.2, 8);
  });

  it('exposes computed wave values over time and space', async () => {
    const scenario = createExperimentScenario(
      'wave_motion',
      getDefaultConfigForExperiment('wave_motion'),
    );
    scenarios.push(scenario);
    expect(scenario).not.toBeInstanceOf(GenericPhysicsScenario);

    await scenario.initialize();
    scenario.start();
    scenario.step(8);

    const samples = scenario.getWaveSamples?.() ?? [];
    const parameters = scenario.getWaveParameters?.();
    if (!parameters) throw new Error('wave_motion must expose its measured parameters.');
    expect(parameters.waveSpeed).toBeCloseTo(parameters.frequency * parameters.wavelength, 10);
    expect(new Set(samples.map((sample) => sample.time)).size).toBeGreaterThan(1);
    expect(new Set(samples.map((sample) => sample.x)).size).toBeGreaterThan(1);
    expect(samples.every((sample) => Number.isFinite(sample.displacement))).toBe(true);
  });
});
