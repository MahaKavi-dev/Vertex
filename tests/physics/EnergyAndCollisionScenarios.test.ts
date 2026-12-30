import { afterEach, describe, expect, it } from 'vitest';
import {
  createExperimentScenario,
  GenericPhysicsScenario,
  PRIMARY_OBJECT_ID,
  SECONDARY_OBJECT_ID,
} from '../../src/physics';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';

const scenarios: GenericPhysicsScenario[] = [];

const createScenario = async (
  experimentId: string,
  overrides: Record<string, number> = {},
): Promise<GenericPhysicsScenario> => {
  const config = { ...getDefaultConfigForExperiment(experimentId), ...overrides };
  const scenario = createExperimentScenario(experimentId, config);
  if (!(scenario instanceof GenericPhysicsScenario)) {
    throw new Error(`${experimentId} must use GenericPhysicsScenario.`);
  }
  scenarios.push(scenario);
  await scenario.initialize();
  return scenario;
};

afterEach(() => scenarios.splice(0).forEach((scenario) => scenario.dispose()));

const expectReset = (
  scenario: GenericPhysicsScenario,
  initialState: ReturnType<GenericPhysicsScenario['getState']>,
): void => {
  scenario.reset();
  expect(scenario.getState()).toEqual(initialState);
  expect(scenario.drainEvents()).toEqual([]);
};

describe('energy and collision scenarios', () => {
  it('conserves momentum and kinetic energy in a one-dimensional elastic collision', async () => {
    const mass1 = 2;
    const velocity1 = 10;
    const mass2 = 4;
    const velocity2 = 0;
    const scenario = await createScenario('elastic_collision', {
      mass1,
      velocity1,
      mass2,
      velocity2,
      restitution: 1,
    });
    const initialState = scenario.getState();

    scenario.start();
    scenario.step(120);
    const state1 = scenario.getState().objects.find((object) => object.objectId === PRIMARY_OBJECT_ID)!;
    const state2 = scenario.getState().objects.find((object) => object.objectId === SECONDARY_OBJECT_ID)!;
    const expectedVelocity1 = ((mass1 - mass2) * velocity1 + 2 * mass2 * velocity2) / (mass1 + mass2);
    const expectedVelocity2 = ((mass2 - mass1) * velocity2 + 2 * mass1 * velocity1) / (mass1 + mass2);

    expect(state1.velocity.x).toBeCloseTo(expectedVelocity1, 1);
    expect(state2.velocity.x).toBeCloseTo(expectedVelocity2, 1);
    expect(mass1 * state1.velocity.x + mass2 * state2.velocity.x).toBeCloseTo(mass1 * velocity1 + mass2 * velocity2, 1);
    expect(0.5 * mass1 * state1.velocity.x ** 2 + 0.5 * mass2 * state2.velocity.x ** 2)
      .toBeCloseTo(0.5 * mass1 * velocity1 ** 2 + 0.5 * mass2 * velocity2 ** 2, 1);

    scenario.step(180);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
    expectReset(scenario, initialState);
  });

  it('conserves momentum and reports kinetic energy lost in a perfectly inelastic collision', async () => {
    const mass1 = 3;
    const velocity1 = 12;
    const mass2 = 3;
    const velocity2 = 0;
    const scenario = await createScenario('inelastic_collision', {
      mass1,
      velocity1,
      mass2,
      velocity2,
      restitution: 0,
    });
    const initialState = scenario.getState();

    scenario.start();
    scenario.step(120);
    const state1 = scenario.getState().objects.find((object) => object.objectId === PRIMARY_OBJECT_ID)!;
    const state2 = scenario.getState().objects.find((object) => object.objectId === SECONDARY_OBJECT_ID)!;
    const expectedVelocity = (mass1 * velocity1 + mass2 * velocity2) / (mass1 + mass2);
    const initialKineticEnergy = 0.5 * mass1 * velocity1 ** 2 + 0.5 * mass2 * velocity2 ** 2;
    const finalKineticEnergy = 0.5 * mass1 * state1.velocity.x ** 2 + 0.5 * mass2 * state2.velocity.x ** 2;
    const kineticEnergyLost = initialKineticEnergy - finalKineticEnergy;

    expect(state1.velocity.x).toBeCloseTo(expectedVelocity, 1);
    expect(state2.velocity.x).toBeCloseTo(expectedVelocity, 1);
    expect(mass1 * state1.velocity.x + mass2 * state2.velocity.x).toBeCloseTo(mass1 * velocity1 + mass2 * velocity2, 1);
    expect(kineticEnergyLost).toBeCloseTo(initialKineticEnergy - 0.5 * (mass1 + mass2) * expectedVelocity ** 2, 1);
    expect(scenario.kineticEnergyLost).toBeCloseTo(
      initialKineticEnergy - 0.5 * (mass1 + mass2) * expectedVelocity ** 2,
      1,
    );

    scenario.step(180);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
    expectReset(scenario, initialState);
  });

  it('scales ball speed by the wall coefficient of restitution', async () => {
    const restitution = 0.8;
    const initialVelocity = 15;
    const scenario = await createScenario('ball_vs_wall', { restitution, initialVelocity });
    const initialState = scenario.getState();

    scenario.start();
    scenario.step(100);
    expect(scenario.primaryState?.velocity.x).toBeCloseTo(-restitution * initialVelocity, 1);

    scenario.step(200);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
    expectReset(scenario, initialState);
  });

  it('supports pausing, resuming, and resetting each registered Stage 1 scenario', async () => {
    for (const experimentId of [
      'elastic_collision',
      'inelastic_collision',
      'ball_vs_wall',
    ]) {
      const scenario = await createScenario(experimentId);
      const initialState = scenario.getState();
      scenario.start();
      scenario.step(1);
      scenario.pause();
      expect(scenario.lifecycle).toBe('PAUSED');
      scenario.resume();
      scenario.step(1);
      scenario.reset();
      expect(scenario.lifecycle).toBe('READY');
      expect(scenario.getState()).toEqual(initialState);
    }
  });
});
