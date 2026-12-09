import { afterEach, describe, expect, it } from 'vitest';
import { createExperimentScenario, experimentScenarioRegistry } from '../../src/physics/scenarios/scenarioRegistry';
import type { SceneDocument } from '../../src/modules/physics/types/scene';

const scene: SceneDocument = { version: 1, gravity: 9.81, objects: [{ id: 'test-ball', type: 'ball', position: [0, 2, 0], rotation: [0, 0, 0], size: [0.5, 0.5, 0.5], mass: 1, isStatic: false, friction: 0.3, restitution: 0.5, initialVelocity: [1, 0, 0], color: '#ffaa00' }] };

describe('sandbox scenario registration and Rapier runtime', () => {
  let scenario: ReturnType<typeof createExperimentScenario> | undefined;
  afterEach(() => { scenario?.dispose(); scenario = undefined; });
  it('registers every experiment ID and creates an M2 sandbox runtime', async () => {
    for (const id of ['work_done','potential_to_kinetic','spring_potential','elastic_collision','inelastic_collision','ball_vs_wall','uniform_circular_motion','rotational_motion','torque_and_balance','lever_experiment','spring_mass_oscillator','simple_pendulum','damped_oscillation','wave_motion']) {
      expect(experimentScenarioRegistry.has(id)).toBe(true);
    }
    scenario = createExperimentScenario('sandbox', scene);
    await scenario.initialize();
    scenario.start();
    scenario.step(10);
    expect(scenario.getState().objects.some((object) => object.objectId === 'test-ball')).toBe(true);
    scenario.pause();
    scenario.reset();
  });
});
