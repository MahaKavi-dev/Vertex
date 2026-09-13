import { describe, expect, it } from 'vitest';
import {
  createExperimentScenario,
  experimentScenarioRegistry,
  ProjectileMotionScenario,
} from '../../src/physics';
import { projectileMotionExampleConfig } from '../../src/modules/physics/experiments/projectileMotion';

describe('ExperimentScenarioRegistry', () => {
  it('creates the implemented projectile scenario from an opaque configuration', () => {
    expect(experimentScenarioRegistry.has('projectile_motion')).toBe(true);
    expect(createExperimentScenario('projectile_motion', projectileMotionExampleConfig)).toBeInstanceOf(ProjectileMotionScenario);
  });

  it('rejects unsupported experiment IDs explicitly', () => {
    expect(() => createExperimentScenario('spring_mass_oscillator', {})).toThrow(
      'Unsupported physics scenario: spring_mass_oscillator',
    );
  });
});