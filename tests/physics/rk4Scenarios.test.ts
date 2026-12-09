import { afterEach, describe, expect, it } from 'vitest';
import { DampedOscillationScenario } from '../../src/physics/scenarios/numerical/dampedOscillationScenario';
import { RotationalMotionScenario } from '../../src/physics/scenarios/numerical/rotationalMotionScenario';
import { SimplePendulumScenario } from '../../src/physics/scenarios/numerical/simplePendulumScenario';
import { SpringMassOscillatorScenario } from '../../src/physics/scenarios/numerical/springMassOscillatorScenario';
import { UniformCircularMotionScenario } from '../../src/physics/scenarios/numerical/uniformCircularMotionScenario';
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

function stepToCompletion(scenario: ExperimentScenario, maxSteps = 20_000): void {
  for (let step = 0; step < maxSteps && scenario.lifecycle === 'RUNNING'; step += 1) {
    scenario.step();
  }
  expect(scenario.lifecycle).toBe('COMPLETED');
}

describe('M4 RK4 numerical scenarios', () => {
  it('keeps circular radius within 0.5% for two revolutions and reports rotational telemetry', async () => {
    const scenario = await initializeAndStart(new UniformCircularMotionScenario({
      radius: 3,
      speed: 6,
      mass: 2,
    }));
    stepToCompletion(scenario);

    const samples = scenario.getNumericalSamples();
    const radii = samples.map((sample) =>
      Math.hypot(sample.position.x, sample.position.y - 1),
    );
    const maximumRelativeDrift = Math.max(...radii.map((radius) => Math.abs(radius - 3) / 3));
    expect(maximumRelativeDrift).toBeLessThan(0.005);
    expect(samples.some((sample) => sample.angle !== undefined && sample.angularVelocity === 2)).toBe(true);
    expect(scenario.getNumericalCompletion()).toMatchObject({
      completed: true,
      reason: 'completed two full revolutions',
    });
  });

  it('integrates torque-driven rotation with RK4 and emits a completion marker', async () => {
    const scenario = await initializeAndStart(new RotationalMotionScenario({
      torque: 12,
      inertia: 3,
      duration: 1,
    }));
    stepToCompletion(scenario);

    const final = scenario.getNumericalSamples().at(-1);
    const finalTrajectory = scenario.getTrajectory().at(-1);
    expect(final?.angularVelocity).toBeCloseTo(4, 5);
    expect(final?.angle).toBeCloseTo(2, 5);
    expect(finalTrajectory?.position).toEqual(final?.position);
    expect(scenario.getNumericalCompletion()?.time).toBeCloseTo(1, 5);
  });

  it('keeps undamped spring energy within 0.1% over five periods', async () => {
    const scenario = await initializeAndStart(new SpringMassOscillatorScenario({
      springConstant: 100,
      mass: 1,
      amplitude: 0.5,
    }));
    const initialEnergy = scenario.energy;
    stepToCompletion(scenario);

    expect(Math.abs(scenario.energy - initialEnergy) / initialEnergy).toBeLessThan(0.001);
    expect(scenario.getNumericalCompletion()?.reason).toBe('completed five oscillation periods');
  });

  it('integrates the full nonlinear pendulum equation and reports its corrected period', async () => {
    const scenario = await initializeAndStart(new SimplePendulumScenario({
      length: 2,
      initialAngle: 60,
      gravity: 9.81,
      mass: 1,
    }));
    stepToCompletion(scenario);

    const samples = scenario.getNumericalSamples();
    expect(samples.some((sample) => sample.angle !== undefined)).toBe(true);
    expect(scenario.theory.exactPeriod).toBeGreaterThan(scenario.theory.smallAnglePeriod);
    const relativePeriodError = Math.abs(
      scenario.getNumericalCompletion()!.time - 5 * scenario.theory.exactPeriod,
    ) / (5 * scenario.theory.exactPeriod);
    expect(relativePeriodError).toBeLessThan(0.01);
  });

  it('classifies damping and ends after the oscillation settles', async () => {
    const scenario = await initializeAndStart(new DampedOscillationScenario({
      mass: 1,
      springConstant: 100,
      dampingCoefficient: 2,
      initialDisplacement: 1,
    }));
    stepToCompletion(scenario);

    expect(scenario.regime).toBe('underdamped');
    expect(scenario.dampedFrequency).toBeCloseTo(Math.sqrt(99), 5);
    expect(scenario.getNumericalCompletion()?.reason).toContain('two percent');
    expect(scenario.getNumericalSamples().every((sample) => Number.isFinite(sample.position.x))).toBe(true);
  });

  it('advances numerical time by fixed sub-steps and rejects oversized frame advances', async () => {
    const scenario = await initializeAndStart(new RotationalMotionScenario({
      torque: 1,
      inertia: 1,
      duration: 10,
    }));
    scenario.advance(0.1);
    expect(scenario.getState().simulationTime).toBeCloseTo(0.1, 8);
    expect(() => scenario.advance(5)).toThrow(/step frame limit/);
  });
});
