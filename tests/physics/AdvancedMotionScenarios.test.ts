import { afterEach, describe, expect, it } from 'vitest';
import {
  createExperimentScenario,
  GenericPhysicsScenario,
  PRIMARY_OBJECT_ID,
} from '../../src/physics';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';

const scenarios: GenericPhysicsScenario[] = [];

const createScenario = async (experimentId: string): Promise<GenericPhysicsScenario> => {
  const scenario = createExperimentScenario(experimentId, getDefaultConfigForExperiment(experimentId));
  if (!(scenario instanceof GenericPhysicsScenario)) {
    throw new Error(`${experimentId} must use GenericPhysicsScenario.`);
  }
  scenarios.push(scenario);
  await scenario.initialize();
  return scenario;
};

afterEach(() => scenarios.splice(0).forEach((scenario) => scenario.dispose()));

const finishAndReset = (
  scenario: GenericPhysicsScenario,
  initialState: ReturnType<GenericPhysicsScenario['getState']>,
): void => {
  scenario.step(300);
  expect(scenario.lifecycle).toBe('COMPLETED');
  expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
  scenario.reset();
  expect(scenario.getState()).toEqual(initialState);
  expect(scenario.drainEvents()).toEqual([]);
};

describe('advanced motion scenarios', () => {
  it('models uniform circular motion with the expected acceleration and period', async () => {
    const scenario = await createScenario('uniform_circular_motion');
    const config = scenario.config;
    const initialState = scenario.getState();
    const radius = config.radius as number;
    const speed = config.speed as number;
    const period = 2 * Math.PI * radius / speed;
    const elapsed = 12 / 60;
    const angularSpeed = speed / radius;

    expect(scenario.centripetalAcceleration).toBeCloseTo(speed ** 2 / radius, 10);
    expect(scenario.circularPeriod).toBeCloseTo(period, 10);
    scenario.start();
    scenario.step(12);
    expect(scenario.primaryState?.position.x).toBeCloseTo(radius * Math.cos(angularSpeed * elapsed), 5);
    expect(scenario.primaryState?.position.y).toBeCloseTo(
      radius + 0.5 + radius * Math.sin(angularSpeed * elapsed),
      5,
    );
    expect(Math.hypot(
      scenario.primaryState!.velocity.x,
      scenario.primaryState!.velocity.y,
    )).toBeCloseTo(speed, 5);

    finishAndReset(scenario, initialState);
  });

  it('models rotational motion from applied torque and rotational inertia', async () => {
    const scenario = await createScenario('rotational_motion');
    const config = scenario.config;
    const initialState = scenario.getState();
    const inertia = config.inertia as number;
    const torque = config.torque as number;
    const alpha = torque / inertia;
    const elapsed = 12 / 60;
    const expectedAngle = 0.5 * alpha * elapsed ** 2;

    scenario.start();
    scenario.step(12);
    expect(scenario.primaryState?.angularVelocity.z).toBeCloseTo(alpha * elapsed, 5);
    expect(scenario.primaryState?.rotation.z).toBeCloseTo(Math.sin(expectedAngle / 2), 5);
    expect(scenario.primaryState?.rotation.w).toBeCloseTo(Math.cos(expectedAngle / 2), 5);

    finishAndReset(scenario, initialState);
  });

  it('models a spring-mass oscillator with the expected period and position', async () => {
    const scenario = await createScenario('spring_mass_oscillator');
    const config = scenario.config;
    const initialState = scenario.getState();
    const mass = config.mass as number;
    const springConstant = config.springConstant as number;
    const amplitude = config.amplitude as number;
    const period = 2 * Math.PI * Math.sqrt(mass / springConstant);
    const elapsed = 12 / 60;
    const angularFrequency = 2 * Math.PI / period;

    scenario.start();
    scenario.step(12);
    expect(scenario.primaryState?.position.x).toBeCloseTo(
      amplitude * Math.cos(angularFrequency * elapsed),
      5,
    );
    expect(scenario.primaryState?.velocity.x).toBeCloseTo(
      -amplitude * angularFrequency * Math.sin(angularFrequency * elapsed),
      4,
    );
    scenario.step(Math.round(period * 60) - 12);
    expect(scenario.primaryState?.position.x).toBeCloseTo(amplitude, 3);

    finishAndReset(scenario, initialState);
  });

  it('models a small-angle pendulum on its arc with the expected period', async () => {
    const scenario = await createScenario('simple_pendulum');
    const config = scenario.config;
    const initialState = scenario.getState();
    const length = config.length as number;
    const gravity = config.gravity as number;
    const initialAngle = (config.initialAngle as number) * Math.PI / 180;
    const angularFrequency = Math.sqrt(gravity / length);
    const period = 2 * Math.PI * Math.sqrt(length / gravity);
    const elapsed = 12 / 60;
    const expectedAngle = initialAngle * Math.cos(angularFrequency * elapsed);

    scenario.start();
    scenario.step(12);
    expect(scenario.primaryState?.position.x).toBeCloseTo(length * Math.sin(expectedAngle), 5);
    expect(scenario.primaryState?.velocity.x).toBeCloseTo(
      -length * Math.cos(expectedAngle) * initialAngle * angularFrequency *
        Math.sin(angularFrequency * elapsed),
      4,
    );
    scenario.step(Math.round(period * 60) - 12);
    expect(scenario.primaryState?.position.x).toBeCloseTo(initialState.objects.find(
      (object) => object.objectId === PRIMARY_OBJECT_ID,
    )!.position.x, 3);

    finishAndReset(scenario, initialState);
  });

  it('models underdamped oscillation with the exponentially decaying cosine', async () => {
    const scenario = await createScenario('damped_oscillation');
    const config = scenario.config;
    const initialState = scenario.getState();
    const mass = config.mass as number;
    const springConstant = config.springConstant as number;
    const damping = config.dampingCoefficient as number;
    const amplitude = config.initialDisplacement as number;
    const gamma = damping / (2 * mass);
    const omegaD = Math.sqrt(springConstant / mass - gamma ** 2);
    const elapsed = 12 / 60;
    expect(omegaD).toBeGreaterThan(0);

    scenario.start();
    scenario.step(12);
    expect(scenario.primaryState?.position.x).toBeCloseTo(
      amplitude * Math.exp(-gamma * elapsed) * Math.cos(omegaD * elapsed),
      5,
    );
    scenario.step(288);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
    scenario.reset();
    expect(scenario.getState()).toEqual(initialState);
    expect(scenario.drainEvents()).toEqual([]);
  });

  it('computes wave displacement, speed, and the rendered point from the wave equation', async () => {
    const scenario = await createScenario('wave_motion');
    const config = scenario.config;
    const initialState = scenario.getState();
    const frequency = config.frequency as number;
    const amplitude = config.amplitude as number;
    const wavelength = config.wavelength as number;
    const elapsed = 8 / 60;
    const x = 0.75;
    const waveNumber = 2 * Math.PI / wavelength;
    const angularFrequency = 2 * Math.PI * frequency;

    scenario.start();
    scenario.step(8);
    expect(scenario.primaryState?.position.y).toBeCloseTo(
      1 + amplitude * Math.sin(-angularFrequency * elapsed),
      5,
    );
    expect(scenario.waveDisplacementAt(x)).toBeCloseTo(
      amplitude * Math.sin(waveNumber * x - angularFrequency * elapsed),
      10,
    );
    expect(scenario.waveSpeed).toBeCloseTo(frequency * wavelength, 10);

    finishAndReset(scenario, initialState);
  });
});
