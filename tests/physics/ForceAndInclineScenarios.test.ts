import { afterEach, describe, expect, it } from 'vitest';
import {
  createExperimentScenario,
  ForceAndInclineScenario,
  FORCE_PRIMARY_OBJECT_ID,
  FORCE_SECONDARY_OBJECT_ID,
  INCLINE_BLOCK_ID,
} from '../../src/physics';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';

const scenarios: ForceAndInclineScenario[] = [];

const createScenario = async (
  experimentId: Parameters<typeof createExperimentScenario>[0],
  config: Record<string, number | boolean> = getDefaultConfigForExperiment(experimentId),
): Promise<ForceAndInclineScenario> => {
  const scenario = createExperimentScenario(experimentId, config);
  if (!(scenario instanceof ForceAndInclineScenario)) {
    throw new Error(`${experimentId} must use ForceAndInclineScenario.`);
  }
  scenarios.push(scenario);
  await scenario.initialize();
  return scenario;
};

afterEach(() => scenarios.splice(0).forEach((scenario) => scenario.dispose()));

describe('dynamics scenarios', () => {
  it('completes falling_object at the free-fall time', async () => {
    const config = getDefaultConfigForExperiment('falling_object');
    const scenario = await createScenario('falling_object', config);
    scenario.start();
    scenario.step(180);

    const height = config.initialHeight;
    const gravity = config.gravity;
    if (typeof height !== 'number' || typeof gravity !== 'number') {
      throw new Error('Falling object schema values must be numbers.');
    }
    const expectedLandingTime = Math.sqrt(2 * height / gravity);
    const events = scenario.drainEvents();

    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(events).toContainEqual(expect.objectContaining({ type: 'landing' }));
    expect(events).toContainEqual(expect.objectContaining({ type: 'completion' }));
    expect(events.find((event) => event.type === 'landing')!.simulationTime)
      .toBeCloseTo(expectedLandingTime, 1);
  });

  it('matches a = F/m and v = a*t for constant_force', async () => {
    const config = { ...getDefaultConfigForExperiment('constant_force'), duration: 1 };
    const scenario = await createScenario('constant_force', config);
    scenario.start();
    scenario.step(30);

    const mass = config.mass;
    const force = config.appliedForce;
    if (typeof mass !== 'number' || typeof force !== 'number') {
      throw new Error('Constant force schema values must be numbers.');
    }
    const state = scenario.getState().objects.find((object) => object.objectId === FORCE_PRIMARY_OBJECT_ID)!;
    const acceleration = force / mass;

    expect(state.acceleration.x).toBeCloseTo(acceleration, 2);
    expect(state.velocity.x).toBeCloseTo(acceleration * 0.5, 2);
    scenario.step(30);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
  });

  it('shows equal free-fall acceleration for different_masses', async () => {
    const config = getDefaultConfigForExperiment('different_masses');
    const scenario = await createScenario('different_masses', config);
    scenario.start();
    scenario.step(30);

    const gravity = config.gravity;
    const height = config.initialHeight;
    if (typeof gravity !== 'number' || typeof height !== 'number') {
      throw new Error('Different masses schema values must be numbers.');
    }
    const first = scenario.getState().objects.find((object) => object.objectId === FORCE_PRIMARY_OBJECT_ID)!;
    const second = scenario.getState().objects.find((object) => object.objectId === FORCE_SECONDARY_OBJECT_ID)!;

    expect(first.velocity.y).toBeCloseTo(-gravity * 0.5, 2);
    expect(second.velocity.y).toBeCloseTo(first.velocity.y, 4);
    expect(first.position.y).toBeCloseTo(height + 0.05 - 0.5 * gravity * 0.5 ** 2, 1);
    expect(second.position.y).toBeCloseTo(first.position.y, 4);
    scenario.step(180);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents().filter((event) => event.type === 'landing')).toHaveLength(2);
  });

  it('uses the net force for opposing_forces', async () => {
    const config = { ...getDefaultConfigForExperiment('opposing_forces'), duration: 1 };
    const scenario = await createScenario('opposing_forces', config);
    scenario.start();
    scenario.step(15);

    const mass = config.mass;
    const force1 = config.force1;
    const force2 = config.force2;
    if (typeof mass !== 'number' || typeof force1 !== 'number' || typeof force2 !== 'number') {
      throw new Error('Opposing forces schema values must be numbers.');
    }
    const netForce = force1 - force2;
    const state = scenario.getState().objects.find((object) => object.objectId === FORCE_PRIMARY_OBJECT_ID)!;

    expect(state.force.x).toBeCloseTo(netForce, 1);
    expect(state.acceleration.x).toBeCloseTo(netForce / mass, 2);
    expect(state.velocity.x).toBeCloseTo(netForce / mass * 0.25, 2);
    scenario.step(45);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
  });
});

describe('incline scenarios', () => {
  it.each([
    ['frictionless_incline', 0],
    ['incline_with_friction', 0.2],
  ] as const)('matches the acceleration formula for %s', async (experimentId, friction) => {
    const config = {
      ...getDefaultConfigForExperiment(experimentId),
      friction,
    };
    const scenario = await createScenario(experimentId, config);
    const initial = scenario.getState().objects.find((object) => object.objectId === INCLINE_BLOCK_ID)!;
    scenario.start();
    scenario.step(1);

    const angle = config.angle;
    const gravity = config.gravity;
    const mass = config.mass;
    if (typeof angle !== 'number' || typeof gravity !== 'number' || typeof mass !== 'number') {
      throw new Error('Incline schema values must be numbers.');
    }
    const radians = angle * Math.PI / 180;
    const downhill = { x: Math.cos(radians), y: -Math.sin(radians) };
    const actual = scenario.getState().objects.find((object) => object.objectId === INCLINE_BLOCK_ID)!;
    const acceleration = actual.acceleration.x * downhill.x + actual.acceleration.y * downhill.y;
    const expectedAcceleration = gravity * (
      Math.sin(radians) - friction * Math.cos(radians)
    );

    expect(acceleration).toBeCloseTo(expectedAcceleration, 2);
    expect(actual.position.x).not.toBe(initial.position.x);
    scenario.step(600);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
  });

  it('slides at angles above the critical threshold, but not below it', async () => {
    const base = getDefaultConfigForExperiment('critical_angle');
    const friction = base.staticFriction;
    if (typeof friction !== 'number') throw new Error('Critical angle friction must be a number.');
    const criticalAngle = Math.atan(friction) * 180 / Math.PI;
    const below = await createScenario('critical_angle', { ...base, angle: criticalAngle - 2 });
    const belowInitial = below.getState().objects.find((object) => object.objectId === INCLINE_BLOCK_ID)!;
    below.start();
    below.step(60);
    const belowFinal = below.getState().objects.find((object) => object.objectId === INCLINE_BLOCK_ID)!;
    expect(belowFinal.position).toEqual(belowInitial.position);
    expect(below.lifecycle).toBe('COMPLETED');
    expect(below.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));

    const above = await createScenario('critical_angle', { ...base, angle: criticalAngle + 2 });
    const aboveInitial = above.getState().objects.find((object) => object.objectId === INCLINE_BLOCK_ID)!;
    above.start();
    above.step(60);
    const radians = (criticalAngle + 2) * Math.PI / 180;
    const downhill = { x: Math.cos(radians), y: -Math.sin(radians) };
    const aboveFinal = above.getState().objects.find((object) => object.objectId === INCLINE_BLOCK_ID)!;
    const distance = (aboveFinal.position.x - aboveInitial.position.x) * downhill.x
      + (aboveFinal.position.y - aboveInitial.position.y) * downhill.y;
    expect(distance).toBeGreaterThan(0.05);
    expect(above.lifecycle).toBe('COMPLETED');
    expect(above.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
  });
});

describe('scenario lifecycle', () => {
  it('supports pause, resume, and reset for all seven dynamics and incline scenarios', async () => {
    const ids = [
      'falling_object',
      'constant_force',
      'different_masses',
      'opposing_forces',
      'frictionless_incline',
      'incline_with_friction',
      'critical_angle',
    ] as const;

    for (const experimentId of ids) {
      const scenario = await createScenario(experimentId);
      scenario.start();
      scenario.step(1);
      scenario.pause();
      const pausedState = scenario.getState();
      scenario.step(1);
      expect(scenario.getState()).toEqual(pausedState);
      scenario.resume();
      scenario.step(1);
      scenario.reset();
      expect(scenario.lifecycle).toBe('READY');
      expect(scenario.getState().simulationTime).toBe(0);
      expect(scenario.drainEvents()).toEqual([]);
    }
  });
});
