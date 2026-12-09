import { afterEach, describe, expect, it } from 'vitest';
import {
  HINGE_BEAM_MOMENT_OF_INERTIA,
  HINGE_STOP_ANGLE,
  LeverExperimentScenario,
  TorqueAndBalanceScenario,
} from '../../src/physics/scenarios/numerical/HingeScenario';
import type { ExperimentScenario } from '../../src/physics/scenarios/ExperimentScenario';

const activeScenarios: ExperimentScenario[] = [];

afterEach(() => {
  for (const scenario of activeScenarios.splice(0)) scenario.dispose();
});

async function initializeAndStart<T extends ExperimentScenario>(scenario: T): Promise<T> {
  activeScenarios.push(scenario);
  await scenario.initialize();
  scenario.start();
  return scenario;
}

describe('M4 Rapier hinge scenarios', () => {
  it('keeps a balanced beam level for its settle interval', async () => {
    const scenario = await initializeAndStart(new TorqueAndBalanceScenario({
      mass1: 2,
      distance1: 1,
      mass2: 1,
      distance2: 2,
      gravity: 9.81,
    }));
    scenario.step(60);

    expect(HINGE_BEAM_MOMENT_OF_INERTIA).toBe(1);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.measurements.balanced).toBe(true);
    expect(scenario.measurements.angle).toBeCloseTo(0, 5);
  });

  it('tilts toward the side with greater torque and reports angle telemetry', async () => {
    const scenario = await initializeAndStart(new TorqueAndBalanceScenario({
      mass1: 1,
      distance1: 1,
      mass2: 3,
      distance2: 1,
      gravity: 9.81,
    }));
    for (let step = 0; step < 400 && scenario.lifecycle === 'RUNNING'; step += 1) {
      scenario.step();
    }

    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.measurements.netTorque).toBeCloseTo(19.62, 5);
    expect(scenario.measurements.tiltDirection).toBe('counterclockwise');
    expect(scenario.measurements.angle).toBeCloseTo(HINGE_STOP_ANGLE, 5);
    expect(scenario.measurements.angularVelocity).toBe(0);
    expect(scenario.getNumericalSamples().some((sample) => sample.angle !== undefined)).toBe(true);
    expect(scenario.getNumericalCompletion()?.reason).toContain('travel stop');
  });

  it('reports lever mechanical advantage, effort and the torque-driven direction', async () => {
    const scenario = await initializeAndStart(new LeverExperimentScenario({
      effortArm: 2,
      loadArm: 1,
      loadForce: 50,
      effortForce: 100,
    }));
    for (let step = 0; step < 400 && scenario.lifecycle === 'RUNNING'; step += 1) {
      scenario.step();
    }

    expect(scenario.measurements.netTorque).toBe(150);
    expect(scenario.measurements.mechanicalAdvantage).toBe(2);
    expect(scenario.measurements.effortRequired).toBe(25);
    expect(scenario.measurements.angle).toBeGreaterThan(0);
  });
});
