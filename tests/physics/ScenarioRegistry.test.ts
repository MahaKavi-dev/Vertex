import { describe, expect, it } from 'vitest';
import {
  createExperimentScenario,
  experimentScenarioRegistry,
  ProjectileMotionScenario,
} from '../../src/physics';
import { projectileMotionExampleConfig } from '../../src/modules/physics/experiments/projectileMotion';
import { EXPERIMENT_REGISTRY } from '../../src/modules/experiments/experimentRegistry';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';
import type { SceneDocument } from '../../src/modules/physics/types/scene';

const defaultSandboxScene: SceneDocument = {
  version: 1,
  gravity: 9.81,
  objects: [{
    id: 'sandbox-default-ball',
    type: 'ball',
    position: [0, 2, 0],
    rotation: [0, 0, 0],
    size: [0.5, 0.5, 0.5],
    mass: 1,
    isStatic: false,
    friction: 0.5,
    restitution: 0.5,
    initialVelocity: [0, 0, 0],
    color: '#ffffff',
  }],
};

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

  it('creates and initializes every registered ID with its schema defaults', async () => {
    for (const experimentId of experimentScenarioRegistry.ids) {
      const config = experimentId === 'sandbox'
        ? defaultSandboxScene
        : getDefaultConfigForExperiment(experimentId);
      const scenario = createExperimentScenario(experimentId, config);
      await scenario.initialize();
      expect(scenario.getState().objects.length, experimentId).toBeGreaterThan(0);
      scenario.dispose();
    }
  });

  it('rejects unsupported experiment IDs explicitly', () => {
    const implementedStageOneIds = new Set([
      'work_done',
      'potential_to_kinetic',
      'spring_potential',
      'elastic_collision',
      'inelastic_collision',
      'ball_vs_wall',
      'uniform_circular_motion',
      'rotational_motion',
      'torque_and_balance',
      'lever_experiment',
      'spring_mass_oscillator',
      'simple_pendulum',
      'damped_oscillation',
      'wave_motion',
    ]);
    const unsupportedExperiments = EXPERIMENT_REGISTRY.filter(
      (experiment) => !experiment.available && !implementedStageOneIds.has(experiment.id),
    );
    for (const experiment of unsupportedExperiments) {
      expect(experimentScenarioRegistry.has(experiment.id)).toBe(false);
      expect(() => createExperimentScenario(experiment.id, {})).toThrow(
        `Unsupported physics scenario: ${experiment.id}`,
      );
    }

    expect(() => createExperimentScenario('not_a_real_experiment', {})).toThrow(
      'Unsupported physics scenario: not_a_real_experiment',
    );
    expect(experimentScenarioRegistry.has('inclined_plane')).toBe(false);
    expect(() => createExperimentScenario('inclined_plane', {})).toThrow(
      'Unsupported physics scenario: inclined_plane',
    );
  });
});