import { afterEach, describe, expect, it } from 'vitest';
import {
  COLLISION_PRIMARY_OBJECT_ID,
  COLLISION_SECONDARY_OBJECT_ID,
  FORCE_PRIMARY_OBJECT_ID,
  PROJECTILE_OBJECT_ID,
  CollisionScenario,
  InclineScenario,
  createExperimentScenario,
} from '../../src/physics';
import type {
  ExperimentScenario,
} from '../../src/physics/scenarios/ExperimentScenario';
import type { PhysicsEvent } from '../../src/physics/types';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';

const activeScenarios: ExperimentScenario[] = [];
const theoryErrors: Record<string, number> = {};

afterEach(() => activeScenarios.splice(0).forEach((scenario) => scenario.dispose()));
const numberSetting = (config: Record<string, number | boolean>, key: string): number => {
  const value = config[key];
  if (typeof value !== 'number') throw new Error(`${key} must be a number.`);
  return value;
};

const createScenario = async (experimentId: string): Promise<ExperimentScenario> => {
  const scenario = createExperimentScenario(experimentId, getDefaultConfigForExperiment(experimentId));
  activeScenarios.push(scenario);
  await scenario.initialize();
  return scenario;
};

const finish = (scenario: ExperimentScenario): PhysicsEvent[] => {
  scenario.start();
  for (let steps = 0; scenario.lifecycle === 'RUNNING' && steps < 216_000; steps += 240) {
    scenario.step(240);
  }
  expect(scenario.lifecycle).toBe('COMPLETED');
  return scenario.drainEvents();
};

const recordError = (
  experimentId: string,
  actual: number,
  expected: number,
  tolerancePercent: number,
  label: string,
): void => {
  const error = expected === 0
    ? Math.abs(actual)
    : Math.abs(actual - expected) / Math.abs(expected) * 100;
  theoryErrors[experimentId] = Math.max(theoryErrors[experimentId] ?? 0, error);
  expect(error, `${experimentId} ${label} error: ${error}%`).toBeLessThanOrEqual(tolerancePercent);
};

const recordAbsoluteError = (
  experimentId: string,
  actual: number,
  expected: number,
  tolerance: number,
  label: string,
): void => {
  const error = Math.abs(actual - expected);
  theoryErrors[experimentId] = Math.max(theoryErrors[experimentId] ?? 0, error);
  expect(error, `${experimentId} ${label} error: ${error}`).toBeLessThanOrEqual(tolerance);
};

const getLanding = (events: PhysicsEvent[], objectId?: string): PhysicsEvent => {
  const landing = events.find((event) =>
    event.type === 'landing' && (objectId === undefined || event.objectId === objectId),
  );
  if (!landing?.preImpact) throw new Error('Expected landing telemetry with a preImpact state.');
  return landing;
};

const getImpactSpeed = (event: PhysicsEvent): number => {
  if (!event.preImpact) throw new Error('Landing event is missing its preImpact state.');
  const velocity = event.preImpact.velocity;
  return Math.hypot(velocity.x, velocity.y, velocity.z);
};

const expectedProjectileValues = (
  config: Record<string, number | boolean>,
  angleDegrees: number,
) => {
  const speed = numberSetting(config, 'initialVelocity');
  const gravity = numberSetting(config, 'gravity');
  const height = numberSetting(config, 'initialHeight');
  const angle = angleDegrees * Math.PI / 180;
  const verticalSpeed = speed * Math.sin(angle);
  const time = (verticalSpeed + Math.sqrt(verticalSpeed ** 2 + 2 * gravity * height)) / gravity;
  return {
    time,
    range: speed * Math.cos(angle) * time,
    speed: Math.sqrt(speed ** 2 + 2 * gravity * height),
    height: height + Math.max(verticalSpeed, 0) ** 2 / (2 * gravity),
  };
};

describe('owned scenario theory comparisons', () => {
  it.each([
    ['horizontal_projectile', 0],
    ['angled_projectile', 45],
    ['elevated_projectile', 30],
  ] as const)('compares %s range, flight time, and pre-impact speed', async (experimentId, angle) => {
    const config = getDefaultConfigForExperiment(experimentId);
    const scenario = createExperimentScenario(experimentId, config);
    activeScenarios.push(scenario);
    await scenario.initialize();
    const events = finish(scenario);
    const landing = getLanding(events);
    const projectile = scenario.getState().objects.find((object) => object.objectId === PROJECTILE_OBJECT_ID);
    if (!projectile) throw new Error('Projectile snapshot is missing.');
    const expected = expectedProjectileValues(config, angle);

    recordError(experimentId, landing.simulationTime, expected.time, 2, 'flight-time');
    recordError(experimentId, projectile.position.x, expected.range, 2, 'range');
    recordError(experimentId, getImpactSpeed(landing), expected.speed, 2, 'impact-speed');
    if (experimentId !== 'horizontal_projectile') {
      const projectileSamples = scenario.getTrajectory()
        .filter((sample) => sample.objectId === PROJECTILE_OBJECT_ID);
      const peak = Math.max(...projectileSamples
        .map((sample) => sample.position.y - 0.18));
      recordError(experimentId, peak, expected.height, 2, 'maximum-height');
    }
  });

  it('compares vertical_throw apex, flight time, and pre-impact speed', async () => {
    const config = getDefaultConfigForExperiment('vertical_throw');
    const scenario = await createScenario('vertical_throw');
    const events = finish(scenario);
    const landing = getLanding(events);
    const projectile = scenario.getState().objects.find((object) => object.objectId === PROJECTILE_OBJECT_ID);
    if (!projectile) throw new Error('Projectile snapshot is missing.');
    const expected = expectedProjectileValues(config, 90);
    const samples = scenario.getTrajectory()
      .filter((sample) => sample.objectId === PROJECTILE_OBJECT_ID);
    const peak = Math.max(...samples.map((sample) => sample.position.y - 0.18));
    const topSampleIndex = samples.findIndex((sample, index) =>
      index > 0 && samples[index - 1].velocity.y > 0 && sample.velocity.y <= 0,
    );
    if (topSampleIndex < 0) throw new Error('Vertical throw apex was not sampled.');
    const timeToTop = samples[topSampleIndex].simulationTime;

    recordError('vertical_throw', landing.simulationTime, expected.time, 2, 'flight-time');
    recordError('vertical_throw', peak, expected.height, 2, 'maximum-height');
    recordError('vertical_throw', timeToTop, 30 / 9.81, 2, 'time-to-top');
    recordError('vertical_throw', getImpactSpeed(landing), expected.speed, 2, 'impact-speed');
  });

  it('compares falling_object time and pre-impact speed', async () => {
    const config = getDefaultConfigForExperiment('falling_object');
    const scenario = await createScenario('falling_object');
    const events = finish(scenario);
    const landing = getLanding(events, FORCE_PRIMARY_OBJECT_ID);
    const height = numberSetting(config, 'initialHeight');
    const speed = numberSetting(config, 'initialVelocity');
    const gravity = numberSetting(config, 'gravity');
    const expectedTime = (-speed + Math.sqrt(speed ** 2 + 2 * gravity * height)) / gravity;
    const expectedSpeed = Math.sqrt(speed ** 2 + 2 * gravity * height);

    recordError('falling_object', landing.simulationTime, expectedTime, 2, 'flight-time');
    recordError('falling_object', getImpactSpeed(landing), expectedSpeed, 2, 'impact-speed');
  });

  it('compares constant_force acceleration, velocity, and displacement', async () => {
    const config = getDefaultConfigForExperiment('constant_force');
    const scenario = await createScenario('constant_force');
    const start = scenario.getState().objects.find((object) => object.objectId === FORCE_PRIMARY_OBJECT_ID)!;
    finish(scenario);
    const state = scenario.getState().objects.find((object) => object.objectId === FORCE_PRIMARY_OBJECT_ID)!;
    const mass = numberSetting(config, 'mass');
    const force = numberSetting(config, 'appliedForce');
    const friction = numberSetting(config, 'friction');
    const duration = numberSetting(config, 'duration');
    const acceleration = (force - friction * mass * 9.81) / mass;

    recordError('constant_force', state.acceleration.x, acceleration, 2, 'acceleration');
    recordError('constant_force', state.velocity.x, acceleration * duration, 2, 'final-velocity');
    recordError(
      'constant_force',
      state.position.x - start.position.x,
      0.5 * acceleration * duration ** 2,
      2,
      'distance',
    );
  });

  it('compares both different_masses fall times, impact speeds, and momentum', async () => {
    const config = getDefaultConfigForExperiment('different_masses');
    const scenario = await createScenario('different_masses');
    const events = finish(scenario);
    const height = numberSetting(config, 'initialHeight');
    const gravity = numberSetting(config, 'gravity');
    const expectedTime = Math.sqrt(2 * height / gravity);
    const expectedSpeed = Math.sqrt(2 * gravity * height);
    const landings = events.filter((event) => event.type === 'landing');
    expect(landings).toHaveLength(2);

    for (const landing of landings) {
      if (!landing.objectId || !landing.preImpact) throw new Error('Each mass needs pre-impact telemetry.');
      const mass = landing.objectId === FORCE_PRIMARY_OBJECT_ID
        ? numberSetting(config, 'mass1')
        : numberSetting(config, 'mass2');
      recordError('different_masses', landing.simulationTime, expectedTime, 2, 'flight-time');
      recordError('different_masses', getImpactSpeed(landing), expectedSpeed, 2, 'impact-speed');
      const momentum = mass * getImpactSpeed(landing);
      expect(Number.isFinite(momentum)).toBe(true);
      recordError('different_masses', momentum, mass * expectedSpeed, 2, 'impact-momentum');
    }
    expect(Math.abs(landings[0].simulationTime - landings[1].simulationTime) / expectedTime)
      .toBeLessThanOrEqual(0.01);
  });

  it('compares opposing_forces signed acceleration, velocity, and displacement', async () => {
    const config = getDefaultConfigForExperiment('opposing_forces');
    const scenario = await createScenario('opposing_forces');
    const start = scenario.getState().objects.find((object) => object.objectId === FORCE_PRIMARY_OBJECT_ID)!;
    finish(scenario);
    const state = scenario.getState().objects.find((object) => object.objectId === FORCE_PRIMARY_OBJECT_ID)!;
    const mass = numberSetting(config, 'mass');
    const netForce = numberSetting(config, 'force1') - numberSetting(config, 'force2');
    const duration = numberSetting(config, 'duration');
    const acceleration = netForce / mass;

    recordError('opposing_forces', state.acceleration.x, acceleration, 2, 'acceleration');
    recordError('opposing_forces', state.velocity.x, acceleration * duration, 2, 'final-velocity');
    recordError(
      'opposing_forces',
      state.position.x - start.position.x,
      0.5 * acceleration * duration ** 2,
      2,
      'displacement',
    );
  });

  it.each([
    ['frictionless_incline', 0],
    ['incline_with_friction', 0.2],
  ] as const)('compares %s downhill acceleration, time, speed, and distance', async (experimentId, friction) => {
    const config = { ...getDefaultConfigForExperiment(experimentId), friction };
    const scenario = createExperimentScenario(experimentId, config);
    activeScenarios.push(scenario);
    await scenario.initialize();
    if (!(scenario instanceof InclineScenario)) throw new Error('Expected InclineScenario.');
    const initial = scenario.blockState!;
    const events = finish(scenario);
    const final = scenario.blockState!;
    const angle = numberSetting(config, 'angle') * Math.PI / 180;
    const gravity = numberSetting(config, 'gravity');
    const length = numberSetting(config, 'length');
    const acceleration = Math.max(0, gravity * (Math.sin(angle) - friction * Math.cos(angle)));
    const distance = (final.position.x - initial.position.x) * Math.cos(angle) -
      (final.position.y - initial.position.y) * Math.sin(angle);
    const speed = final.velocity.x * Math.cos(angle) - final.velocity.y * Math.sin(angle);
    const completion = events.find((event) => event.type === 'completion');
    if (!completion) throw new Error('Incline completion event is missing.');
    const expectedTime = Math.sqrt(2 * length / acceleration);

    recordError(experimentId, final.acceleration.x * Math.cos(angle) -
      final.acceleration.y * Math.sin(angle), acceleration, 3, 'acceleration');
    recordError(experimentId, completion.simulationTime, expectedTime, 3, 'time-to-bottom');
    recordError(experimentId, speed, Math.sqrt(2 * acceleration * length), 3, 'bottom-speed');
    recordError(experimentId, distance, length, 3, 'distance');
  });

  it('compares critical_angle slide onset with atan(staticFriction)', async () => {
    const config = getDefaultConfigForExperiment('critical_angle');
    const scenario = await createScenario('critical_angle');
    if (!(scenario instanceof InclineScenario)) throw new Error('Expected InclineScenario.');
    const events = finish(scenario);
    const expectedAngle = Math.atan(numberSetting(config, 'staticFriction')) * 180 / Math.PI;
    const completion = events.find((event) => event.type === 'completion');
    if (!completion) throw new Error('Critical-angle completion event is missing.');
    recordAbsoluteError('critical_angle', scenario.criticalAngleDegrees, expectedAngle, 2, 'critical-angle-degrees');
  });

  it('keeps gravity-40, 264 m impact speed within 1%', async () => {
    const config = {
      ...getDefaultConfigForExperiment('falling_object'),
      initialHeight: 264,
      gravity: 40,
    };
    const scenario = createExperimentScenario('falling_object', config);
    activeScenarios.push(scenario);
    await scenario.initialize();
    const landing = getLanding(finish(scenario), FORCE_PRIMARY_OBJECT_ID);
    const expectedSpeed = Math.sqrt(2 * 40 * 264);
    const actualSpeed = getImpactSpeed(landing);
    recordError('falling_object', actualSpeed, expectedSpeed, 1, 'gravity-40-264m-impact-speed');
  });

  it('keeps the maximum-speed horizontal throw impact speed within 1%', async () => {
    const config = {
      ...getDefaultConfigForExperiment('horizontal_projectile'),
      initialVelocity: 200,
    };
    const scenario = createExperimentScenario('horizontal_projectile', config);
    activeScenarios.push(scenario);
    await scenario.initialize();
    const landing = getLanding(finish(scenario));
    const expectedSpeed = Math.sqrt(200 ** 2 + 2 * numberSetting(config, 'gravity') *
      numberSetting(config, 'initialHeight'));
    recordError(
      'horizontal_projectile',
      getImpactSpeed(landing),
      expectedSpeed,
      1,
      'maximum-speed-impact-speed',
    );
  });

  it.each(['elastic_collision', 'inelastic_collision'] as const)(
    'compares %s velocities, momentum, and energy with the collision equations',
    async (experimentId) => {
      const config = getDefaultConfigForExperiment(experimentId);
      const scenario = createExperimentScenario(experimentId, config);
      activeScenarios.push(scenario);
      await scenario.initialize();
      if (!(scenario instanceof CollisionScenario)) throw new Error('Expected CollisionScenario.');
      finish(scenario);
      const impact = scenario.impactMeasurement;
      if (!impact) throw new Error('Collision impact telemetry is missing.');
      const mass1 = numberSetting(config, 'mass1');
      const mass2 = numberSetting(config, 'mass2');
      const velocity1 = numberSetting(config, 'velocity1');
      const velocity2 = numberSetting(config, 'velocity2');
      const restitution = experimentId === 'elastic_collision'
        ? 1
        : numberSetting(config, 'restitution');
      const totalMass = mass1 + mass2;
      const initialMomentum = mass1 * velocity1 + mass2 * velocity2;
      const initialEnergy = 0.5 * mass1 * velocity1 ** 2 + 0.5 * mass2 * velocity2 ** 2;
      const expectedVelocity1 = (
        mass1 * velocity1 + mass2 * velocity2 - mass2 * restitution * (velocity1 - velocity2)
      ) / totalMass;
      const expectedVelocity2 = (
        mass1 * velocity1 + mass2 * velocity2 + mass1 * restitution * (velocity1 - velocity2)
      ) / totalMass;
      const actual1 = impact.postImpact[COLLISION_PRIMARY_OBJECT_ID]?.velocity.x;
      const actual2 = impact.postImpact[COLLISION_SECONDARY_OBJECT_ID]?.velocity.x;
      if (actual1 === undefined || actual2 === undefined) throw new Error('Post-impact velocities are missing.');
      const finalMomentum = mass1 * actual1 + mass2 * actual2;
      const finalEnergy = 0.5 * mass1 * actual1 ** 2 + 0.5 * mass2 * actual2 ** 2;

      recordError(experimentId, actual1, expectedVelocity1, 3, 'body-1-velocity');
      recordError(experimentId, actual2, expectedVelocity2, 3, 'body-2-velocity');
      recordError(experimentId, finalMomentum, initialMomentum, 2, 'momentum');
      if (experimentId === 'elastic_collision') {
        recordError(experimentId, finalEnergy, initialEnergy, 2, 'kinetic-energy');
      } else {
        const expectedEnergyLost = initialEnergy -
          0.5 * mass1 * expectedVelocity1 ** 2 -
          0.5 * mass2 * expectedVelocity2 ** 2;
        const actualEnergyLost = initialEnergy - finalEnergy;
        recordError(experimentId, actualEnergyLost, expectedEnergyLost, 3, 'kinetic-energy-lost');
      }
    },
  );

  it('compares ball_vs_wall rebound speed, impulse, and energy loss', async () => {
    const config = getDefaultConfigForExperiment('ball_vs_wall');
    const scenario = await createScenario('ball_vs_wall');
    if (!(scenario instanceof CollisionScenario)) throw new Error('Expected CollisionScenario.');
    finish(scenario);
    const impact = scenario.impactMeasurement;
    if (!impact) throw new Error('Wall impact telemetry is missing.');
    const before = impact.preImpact[COLLISION_PRIMARY_OBJECT_ID]?.velocity.x;
    const after = impact.postImpact[COLLISION_PRIMARY_OBJECT_ID]?.velocity.x;
    if (before === undefined || after === undefined) throw new Error('Wall impact velocities are missing.');
    const mass = numberSetting(config, 'mass');
    const restitution = numberSetting(config, 'restitution');
    const expectedSpeed = restitution * Math.abs(before);
    const expectedImpulse = mass * Math.abs(before) * (1 + restitution);
    const actualImpulse = mass * Math.abs(after - before);
    const expectedEnergyLoss = 0.5 * mass * before ** 2 * (1 - restitution ** 2);
    const actualEnergyLoss = 0.5 * mass * (before ** 2 - after ** 2);

    recordError('ball_vs_wall', Math.abs(after), expectedSpeed, 3, 'rebound-speed');
    recordError('ball_vs_wall', actualImpulse, expectedImpulse, 3, 'impulse');
    recordError('ball_vs_wall', actualEnergyLoss, expectedEnergyLoss, 3, 'kinetic-energy-lost');
  });
});
