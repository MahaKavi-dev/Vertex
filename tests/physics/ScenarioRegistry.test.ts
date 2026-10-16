import { describe, expect, it } from 'vitest';
import {
  createExperimentScenario,
  experimentScenarioRegistry,
  ProjectileMotionScenario,
} from '../../src/physics';
import { projectileMotionExampleConfig } from '../../src/modules/physics/experiments/projectileMotion';
import { EXPERIMENT_REGISTRY } from '../../src/modules/experiments/experimentRegistry';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';

describe('ExperimentScenarioRegistry', () => {
  it('creates the implemented projectile scenario from an opaque configuration', () => {
    expect(experimentScenarioRegistry.has('projectile_motion')).toBe(true);
    expect(createExperimentScenario('projectile_motion', projectileMotionExampleConfig)).toBeInstanceOf(ProjectileMotionScenario);
  });

  it('registers and initializes every available connected experiment ID', async () => {
    const availableExperiments = EXPERIMENT_REGISTRY.filter((e) => e.available);
    expect(availableExperiments.length).toBe(11);

    for (const experiment of availableExperiments) {
      const config = getDefaultConfigForExperiment(experiment.id);
      expect(experimentScenarioRegistry.has(experiment.id)).toBe(true);
      const scenario = createExperimentScenario(experiment.id, config);
      await scenario.initialize();
      scenario.start();
      scenario.step(2);
      expect(scenario.getState().objects.length).toBeGreaterThan(0);
      scenario.reset();
      scenario.dispose();
    }
  });

  it('rejects unsupported experiment IDs explicitly', () => {
    const unsupportedExperiments = EXPERIMENT_REGISTRY.filter((e) => !e.available);
    expect(unsupportedExperiments.length).toBe(14);

    for (const experiment of unsupportedExperiments) {
      expect(experimentScenarioRegistry.has(experiment.id)).toBe(false);
      expect(() => createExperimentScenario(experiment.id, {})).toThrow(
        `Unsupported physics scenario: ${experiment.id}`,
      );
    }

    expect(() => createExperimentScenario('not_a_real_experiment', {})).toThrow(
      'Unsupported physics scenario: not_a_real_experiment',
    );
  });
});