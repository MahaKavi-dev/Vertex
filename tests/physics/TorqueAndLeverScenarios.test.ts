import { afterEach, describe, expect, it } from 'vitest';
import { createExperimentScenario, GenericPhysicsScenario, PRIMARY_OBJECT_ID } from '../../src/physics';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';

const scenarios: GenericPhysicsScenario[] = [];

const createScenario = async (
  experimentId: 'torque_and_balance' | 'lever_experiment',
  overrides: Record<string, unknown> = {},
): Promise<GenericPhysicsScenario> => {
  const scenario = createExperimentScenario(experimentId, {
    ...getDefaultConfigForExperiment(experimentId),
    ...overrides,
  });
  if (!(scenario instanceof GenericPhysicsScenario)) {
    throw new Error(`${experimentId} must use GenericPhysicsScenario.`);
  }
  scenarios.push(scenario);
  await scenario.initialize();
  return scenario;
};

afterEach(() => scenarios.splice(0).forEach((scenario) => scenario.dispose()));

describe('torque and lever scenarios', () => {
  it('keeps equal torques balanced and resets to its exact initial state', async () => {
    const scenario = await createScenario('torque_and_balance');
    const initialState = scenario.getState();
    expect(scenario.netTorque).toBeCloseTo(0, 10);

    scenario.start();
    scenario.pause();
    scenario.step(5);
    expect(scenario.getState().simulationTime).toBe(0);
    scenario.resume();
    scenario.step(12);
    expect(scenario.primaryState?.rotation).toEqual(initialState.objects.find(
      (object) => object.objectId === PRIMARY_OBJECT_ID,
    )?.rotation);
    expect(scenario.primaryState?.angularVelocity.z).toBeCloseTo(0, 10);
    scenario.step(288);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));

    scenario.reset();
    expect(scenario.getState()).toEqual(initialState);
  });

  it('tilts when the torques from the two masses do not cancel', async () => {
    const scenario = await createScenario('torque_and_balance', { mass2: 7 });
    const initialState = scenario.getState();
    const expectedTorque = 9.81 * (7 * 2 - 4 * 3);
    expect(scenario.netTorque).toBeCloseTo(expectedTorque, 10);

    scenario.start();
    scenario.step(12);
    expect(scenario.primaryState?.angularVelocity.z).toBeGreaterThan(0);
    expect(scenario.primaryState?.rotation.z).toBeGreaterThan(0);

    scenario.reset();
    expect(scenario.getState()).toEqual(initialState);
  });

  it('balances a lever using effort times arm length and reports mechanical advantage', async () => {
    const scenario = await createScenario('lever_experiment');
    const initialState = scenario.getState();
    expect(scenario.effortForce * scenario.effortArm).toBeCloseTo(
      scenario.loadForce * scenario.loadArm,
      10,
    );
    expect(scenario.mechanicalAdvantage).toBeCloseTo(
      scenario.effortArm / scenario.loadArm,
      10,
    );
    expect(scenario.netTorque).toBeCloseTo(0, 10);

    scenario.start();
    scenario.pause();
    scenario.step(5);
    expect(scenario.getState().simulationTime).toBe(0);
    scenario.resume();
    scenario.step(12);
    expect(scenario.primaryState?.angularVelocity.z).toBeCloseTo(0, 10);
    scenario.step(288);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));

    scenario.reset();
    expect(scenario.getState()).toEqual(initialState);
  });

  it('tilts when the effort torque exceeds the load torque', async () => {
    const scenario = await createScenario('lever_experiment', { effortForce: 60 });
    expect(scenario.netTorque).toBeCloseTo(60 * 4 - 200 * 1, 10);

    scenario.start();
    scenario.step(12);
    expect(scenario.primaryState?.angularVelocity.z).toBeGreaterThan(0);
    expect(scenario.primaryState?.rotation.z).toBeGreaterThan(0);
  });
});
