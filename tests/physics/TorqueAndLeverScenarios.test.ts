import { afterEach, describe, expect, it } from 'vitest';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';
import { createExperimentScenario } from '../../src/physics';
import {
  HINGE_STOP_ANGLE,
  HingeScenario,
} from '../../src/physics/scenarios/numerical/HingeScenario';

const scenarios: HingeScenario[] = [];

const createScenario = async (
  experimentId: 'torque_and_balance' | 'lever_experiment',
  overrides: Record<string, unknown> = {},
): Promise<HingeScenario> => {
  const scenario = createExperimentScenario(experimentId, {
    ...getDefaultConfigForExperiment(experimentId),
    ...overrides,
  });
  if (!(scenario instanceof HingeScenario)) {
    throw new Error(`${experimentId} must use the M4 Rapier hinge scenario.`);
  }
  scenarios.push(scenario);
  await scenario.initialize();
  return scenario;
};

afterEach(() => scenarios.splice(0).forEach((scenario) => scenario.dispose()));

describe('torque and lever scenarios', () => {
  it('keeps equal torques balanced, emits completion, and resets cleanly', async () => {
    const scenario = await createScenario('torque_and_balance');
    const initialState = scenario.getState();
    expect(scenario.measurements.netTorque).toBeCloseTo(0, 10);

    scenario.start();
    scenario.pause();
    scenario.step(5);
    expect(scenario.getState().simulationTime).toBe(0);
    scenario.resume();
    scenario.step(60);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.measurements.angle).toBeCloseTo(0, 8);
    expect(scenario.getNumericalCompletion()?.completed).toBe(true);

    scenario.reset();
    expect(scenario.getState()).toEqual(initialState);
  });

  it('tilts to the high-torque side and stops at the beam limit', async () => {
    const scenario = await createScenario('torque_and_balance', { mass2: 7 });
    const expectedTorque = 9.81 * (7 * 2 - 4 * 3);
    expect(scenario.measurements.netTorque).toBeCloseTo(expectedTorque, 10);

    scenario.start();
    for (let step = 0; step < 400 && scenario.lifecycle === 'RUNNING'; step += 1) {
      scenario.step();
    }

    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.measurements.angle).toBeCloseTo(HINGE_STOP_ANGLE, 5);
    expect(scenario.measurements.angularVelocity).toBe(0);
  });

  it('reports the effort needed to balance a lever and its mechanical advantage', async () => {
    const scenario = await createScenario('lever_experiment');
    expect(scenario.measurements.netTorque).toBeCloseTo(0, 10);
    expect(scenario.measurements.mechanicalAdvantage).toBeCloseTo(4, 10);
    expect(scenario.measurements.effortRequired).toBeCloseTo(50, 10);

    scenario.start();
    scenario.step(60);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.measurements.tiltDirection).toBe('balanced');
  });

  it('changes tilt direction when effort torque exceeds load torque', async () => {
    const scenario = await createScenario('lever_experiment', { effortForce: 60 });
    expect(scenario.measurements.netTorque).toBeCloseTo(60 * 4 - 200 * 1, 10);

    scenario.start();
    scenario.step(5);
    expect(scenario.measurements.angularVelocity).toBeGreaterThan(0);
    expect(scenario.measurements.angle).toBeGreaterThan(0);
  });
});
