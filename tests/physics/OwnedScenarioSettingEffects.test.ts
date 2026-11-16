import { afterEach, describe, expect, it } from 'vitest';
import {
  COLLISION_PRIMARY_OBJECT_ID,
  COLLISION_SECONDARY_OBJECT_ID,
  FORCE_PRIMARY_OBJECT_ID,
  FORCE_SECONDARY_OBJECT_ID,
  INCLINE_BLOCK_ID,
  PROJECTILE_OBJECT_ID,
  CollisionScenario,
  InclineScenario,
  createExperimentScenario,
} from '../../src/physics';
import type { ExperimentScenario } from '../../src/physics/scenarios/ExperimentScenario';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';

const activeScenarios: ExperimentScenario[] = [];

afterEach(() => activeScenarios.splice(0).forEach((scenario) => scenario.dispose()));

const finish = async (
  experimentId: string,
  overrides: Record<string, number> = {},
): Promise<{ scenario: ExperimentScenario; events: ReturnType<ExperimentScenario['drainEvents']> }> => {
  const scenario = createExperimentScenario(experimentId, {
    ...getDefaultConfigForExperiment(experimentId),
    ...overrides,
  });
  activeScenarios.push(scenario);
  await scenario.initialize();
  scenario.start();
  for (let steps = 0; scenario.lifecycle === 'RUNNING' && steps < 216_000; steps += 240) {
    scenario.step(240);
  }
  expect(scenario.lifecycle).toBe('COMPLETED');
  return { scenario, events: scenario.drainEvents() };
};

const state = (scenario: ExperimentScenario, objectId: string) => {
  const result = scenario.getState().objects.find((object) => object.objectId === objectId);
  if (!result) throw new Error(`Missing physics snapshot for ${objectId}.`);
  return result;
};

const landing = (
  events: ReturnType<ExperimentScenario['drainEvents']>,
  objectId?: string,
) => {
  const result = events.find((event) =>
    event.type === 'landing' && (objectId === undefined || event.objectId === objectId),
  );
  if (!result?.preImpact) throw new Error('Expected landing event with preImpact telemetry.');
  return result;
};

const impactSpeed = (event: ReturnType<typeof landing>): number => {
  if (!event.preImpact) throw new Error('preImpact telemetry is missing.');
  const velocity = event.preImpact.velocity;
  return Math.hypot(velocity.x, velocity.y, velocity.z);
};

const projectileRange = (
  scenario: ExperimentScenario,
): number => state(scenario, PROJECTILE_OBJECT_ID).position.x;

const projectileMaximumHeight = (scenario: ExperimentScenario): number =>
  Math.max(...scenario.getTrajectory()
    .filter((sample) => sample.objectId === PROJECTILE_OBJECT_ID)
    .map((sample) => sample.position.y));

const criticalAngle = async (overrides: Record<string, number> = {}): Promise<number> => {
  const { scenario } = await finish('critical_angle', overrides);
  if (!(scenario instanceof InclineScenario)) throw new Error('Expected InclineScenario.');
  return scenario.criticalAngleDegrees;
};

describe('owned scenario settings affect simulation results', () => {
  it('changes horizontal-projectile range with speed, gravity, and height', async () => {
    const baseline = await finish('horizontal_projectile');
    const faster = await finish('horizontal_projectile', { initialVelocity: 40 });
    const strongerGravity = await finish('horizontal_projectile', { gravity: 19.62 });
    const higher = await finish('horizontal_projectile', { initialHeight: 20 });

    expect(projectileRange(faster.scenario)).toBeGreaterThan(projectileRange(baseline.scenario));
    expect(projectileRange(strongerGravity.scenario)).toBeLessThan(projectileRange(baseline.scenario));
    expect(projectileRange(higher.scenario)).toBeGreaterThan(projectileRange(baseline.scenario));
  });

  it('changes angled-projectile results with speed, angle, gravity, and height', async () => {
    const baseline = await finish('angled_projectile');
    const faster = await finish('angled_projectile', { initialVelocity: 50 });
    const steeper = await finish('angled_projectile', { launchAngle: 60 });
    const strongerGravity = await finish('angled_projectile', { gravity: 19.62 });
    const higher = await finish('angled_projectile', { initialHeight: 10 });

    expect(projectileRange(faster.scenario)).toBeGreaterThan(projectileRange(baseline.scenario));
    expect(projectileMaximumHeight(steeper.scenario))
      .toBeGreaterThan(projectileMaximumHeight(baseline.scenario));
    expect(landing(strongerGravity.events).simulationTime)
      .toBeLessThan(landing(baseline.events).simulationTime);
    expect(landing(higher.events).simulationTime).toBeGreaterThan(landing(baseline.events).simulationTime);
  });

  it('changes vertical_throw height and flight with speed, gravity, and initial height', async () => {
    const baseline = await finish('vertical_throw');
    const faster = await finish('vertical_throw', { initialVelocity: 40 });
    const strongerGravity = await finish('vertical_throw', { gravity: 19.62 });
    const higher = await finish('vertical_throw', { initialHeight: 10 });
    expect(projectileMaximumHeight(faster.scenario)).toBeGreaterThan(projectileMaximumHeight(baseline.scenario));
    expect(projectileMaximumHeight(strongerGravity.scenario))
      .toBeLessThan(projectileMaximumHeight(baseline.scenario));
    expect(projectileMaximumHeight(higher.scenario)).toBeGreaterThan(projectileMaximumHeight(baseline.scenario));
    expect(landing(higher.events).simulationTime).toBeGreaterThan(landing(baseline.events).simulationTime);
  });

  it('changes elevated-projectile range and height with each variable setting', async () => {
    const baseline = await finish('elevated_projectile');
    const faster = await finish('elevated_projectile', { initialVelocity: 40 });
    const steeper = await finish('elevated_projectile', { launchAngle: 45 });
    const strongerGravity = await finish('elevated_projectile', { gravity: 19.62 });
    const higher = await finish('elevated_projectile', { initialHeight: 30 });

    expect(projectileRange(faster.scenario)).toBeGreaterThan(projectileRange(baseline.scenario));
    expect(projectileMaximumHeight(steeper.scenario))
      .toBeGreaterThan(projectileMaximumHeight(baseline.scenario));
    expect(impactSpeed(landing(strongerGravity.events)))
      .toBeGreaterThan(impactSpeed(landing(baseline.events)));
    expect(landing(higher.events).simulationTime).toBeGreaterThan(landing(baseline.events).simulationTime);
  });

  it('changes falling_object time and impact speed with height, velocity, and gravity', async () => {
    const baseline = await finish('falling_object');
    const higher = await finish('falling_object', { initialHeight: 40 });
    const fasterDown = await finish('falling_object', { initialVelocity: 10 });
    const strongerGravity = await finish('falling_object', { gravity: 19.62 });

    expect(landing(higher.events).simulationTime).toBeGreaterThan(landing(baseline.events).simulationTime);
    expect(landing(fasterDown.events).simulationTime).toBeLessThan(landing(baseline.events).simulationTime);
    expect(impactSpeed(landing(fasterDown.events)))
      .toBeGreaterThan(impactSpeed(landing(baseline.events)));
    expect(impactSpeed(landing(strongerGravity.events)))
      .toBeGreaterThan(impactSpeed(landing(baseline.events)));
  });

  it('changes constant_force acceleration and movement with mass, force, time, and friction', async () => {
    const baseline = await finish('constant_force');
    const heavier = await finish('constant_force', { mass: 20 });
    const stronger = await finish('constant_force', { appliedForce: 100 });
    const longer = await finish('constant_force', { duration: 10 });
    const moreFriction = await finish('constant_force', { friction: 0.2 });

    const acceleration = (scenario: ExperimentScenario) => state(scenario, FORCE_PRIMARY_OBJECT_ID).acceleration.x;
    expect(acceleration(heavier.scenario)).toBeLessThan(acceleration(baseline.scenario));
    expect(acceleration(stronger.scenario)).toBeGreaterThan(acceleration(baseline.scenario));
    expect(state(longer.scenario, FORCE_PRIMARY_OBJECT_ID).velocity.x)
      .toBeGreaterThan(state(baseline.scenario, FORCE_PRIMARY_OBJECT_ID).velocity.x);
    expect(acceleration(moreFriction.scenario)).toBeLessThan(acceleration(baseline.scenario));

    const stuck = await finish('constant_force', { appliedForce: 0, friction: 1 });
    const completion = stuck.events.find((event) => event.type === 'completion');
    expect(completion?.data?.reason).toBe('force too small to move');
    expect(state(stuck.scenario, FORCE_PRIMARY_OBJECT_ID).position.x).toBe(0);
  });

  it('changes different_masses momentum without changing fall time', async () => {
    const baseline = await finish('different_masses');
    const heavierFirst = await finish('different_masses', { mass1: 20 });
    const heavierSecond = await finish('different_masses', { mass2: 20 });
    const higherDrop = await finish('different_masses', { initialHeight: 40 });
    const strongerGravity = await finish('different_masses', { gravity: 19.62 });
    const getMomentum = (
      events: ReturnType<ExperimentScenario['drainEvents']>,
      objectId: string,
      mass: number,
    ): number => mass * impactSpeed(landing(events, objectId));
    const baselineMomentum = getMomentum(baseline.events, FORCE_PRIMARY_OBJECT_ID, 2);

    expect(getMomentum(heavierFirst.events, FORCE_PRIMARY_OBJECT_ID, 20)).toBeGreaterThan(baselineMomentum);
    expect(getMomentum(heavierSecond.events, FORCE_SECONDARY_OBJECT_ID, 20))
      .toBeGreaterThan(getMomentum(baseline.events, FORCE_SECONDARY_OBJECT_ID, 10));
    expect(landing(heavierFirst.events, FORCE_PRIMARY_OBJECT_ID).simulationTime)
      .toBe(landing(baseline.events, FORCE_PRIMARY_OBJECT_ID).simulationTime);
    expect(landing(higherDrop.events, FORCE_PRIMARY_OBJECT_ID).simulationTime)
      .toBeGreaterThan(landing(baseline.events, FORCE_PRIMARY_OBJECT_ID).simulationTime);
    expect(impactSpeed(landing(strongerGravity.events, FORCE_PRIMARY_OBJECT_ID)))
      .toBeGreaterThan(impactSpeed(landing(baseline.events, FORCE_PRIMARY_OBJECT_ID)));
  });

  it('preserves the sign and changes opposing_forces for both force settings', async () => {
    const baseline = await finish('opposing_forces');
    const strongerForward = await finish('opposing_forces', { force1: 200 });
    const strongerReverse = await finish('opposing_forces', { force2: 200 });
    const heavier = await finish('opposing_forces', { mass: 10 });
    const longer = await finish('opposing_forces', { duration: 8 });
    const velocity = (scenario: ExperimentScenario) => state(scenario, FORCE_PRIMARY_OBJECT_ID).velocity.x;

    expect(velocity(strongerForward.scenario)).toBeGreaterThan(velocity(baseline.scenario));
    expect(velocity(strongerReverse.scenario)).toBeLessThan(0);
    expect(velocity(heavier.scenario)).toBeLessThan(velocity(baseline.scenario));
    expect(velocity(longer.scenario)).toBeGreaterThan(velocity(baseline.scenario));
  });

  it('changes frictionless-incline acceleration, distance, and gravity response', async () => {
    const baseline = await finish('frictionless_incline');
    const steeper = await finish('frictionless_incline', { angle: 45 });
    const longer = await finish('frictionless_incline', { length: 20 });
    const higherGravity = await finish('frictionless_incline', { gravity: 19.62 });
    if (!(baseline.scenario instanceof InclineScenario) ||
        !(steeper.scenario instanceof InclineScenario) ||
        !(longer.scenario instanceof InclineScenario) ||
        !(higherGravity.scenario instanceof InclineScenario)) {
      throw new Error('Expected InclineScenario instances.');
    }

    expect(steeper.scenario.blockState!.acceleration.x)
      .toBeGreaterThan(baseline.scenario.blockState!.acceleration.x);
    expect(longer.scenario.lifecycle).toBe('COMPLETED');
    expect(longer.events.find((event) => event.type === 'completion')!.simulationTime)
      .toBeGreaterThan(baseline.events.find((event) => event.type === 'completion')!.simulationTime);
    expect(higherGravity.scenario.blockState!.acceleration.x)
      .toBeGreaterThan(baseline.scenario.blockState!.acceleration.x);
  });

  it('changes incline_with_friction motion with angle, friction, and gravity', async () => {
    const baseline = await finish('incline_with_friction');
    const steeper = await finish('incline_with_friction', { angle: 45 });
    const moreFriction = await finish('incline_with_friction', { friction: 0.4 });
    const higherGravity = await finish('incline_with_friction', { gravity: 19.62 });
    const longer = await finish('incline_with_friction', { length: 20 });

    expect(state(steeper.scenario, INCLINE_BLOCK_ID).acceleration.x)
      .toBeGreaterThan(state(baseline.scenario, INCLINE_BLOCK_ID).acceleration.x);
    expect(state(moreFriction.scenario, INCLINE_BLOCK_ID).acceleration.x)
      .toBeLessThan(state(baseline.scenario, INCLINE_BLOCK_ID).acceleration.x);
    expect(state(higherGravity.scenario, INCLINE_BLOCK_ID).acceleration.x)
      .toBeGreaterThan(state(baseline.scenario, INCLINE_BLOCK_ID).acceleration.x);
    expect(longer.events.find((event) => event.type === 'completion')!.simulationTime)
      .toBeGreaterThan(baseline.events.find((event) => event.type === 'completion')!.simulationTime);
  });

  it('changes the critical angle with static friction', async () => {
    const baseline = await criticalAngle();
    const moreFriction = await criticalAngle({ staticFriction: 1 });
    expect(moreFriction).toBeGreaterThan(baseline);
  });

  it.each(['elastic_collision', 'inelastic_collision'] as const)(
    'changes %s outcome in the expected direction for masses and velocities',
    async (experimentId) => {
      const baseline = await finish(experimentId);
      const heavierFirst = await finish(experimentId, { mass1: 4 });
      const fasterFirst = await finish(experimentId, { velocity1: 16 });
      const heavierSecond = await finish(experimentId, { mass2: 8 });
      const fasterSecond = await finish(experimentId, { velocity2: 2 });
      const firstVelocity = (scenario: ExperimentScenario): number => {
        if (!(scenario instanceof CollisionScenario)) throw new Error('Expected CollisionScenario.');
        return scenario.impactMeasurement!.postImpact[COLLISION_PRIMARY_OBJECT_ID].velocity.x;
      };
      const secondVelocity = (scenario: ExperimentScenario): number => {
        if (!(scenario instanceof CollisionScenario)) throw new Error('Expected CollisionScenario.');
        return scenario.impactMeasurement!.postImpact[COLLISION_SECONDARY_OBJECT_ID].velocity.x;
      };

      expect(firstVelocity(heavierFirst.scenario)).toBeGreaterThan(firstVelocity(baseline.scenario));
      expect(Math.abs(firstVelocity(fasterFirst.scenario)))
        .toBeGreaterThan(Math.abs(firstVelocity(baseline.scenario)));
      if (experimentId === 'inelastic_collision') {
        expect(firstVelocity(heavierSecond.scenario)).toBeLessThan(firstVelocity(baseline.scenario));
      } else {
        expect(Math.abs(firstVelocity(heavierSecond.scenario)))
          .toBeGreaterThan(Math.abs(firstVelocity(baseline.scenario)));
      }
      expect(firstVelocity(fasterSecond.scenario)).toBeGreaterThan(firstVelocity(baseline.scenario));
      expect(secondVelocity(fasterFirst.scenario)).toBeGreaterThan(secondVelocity(baseline.scenario));
    },
  );

  it('changes inelastic rebound with restitution', async () => {
    const baseline = await finish('inelastic_collision', { restitution: 0 });
    const moreElastic = await finish('inelastic_collision', { restitution: 0.5 });
    const relativeSpeed = (scenario: ExperimentScenario): number => {
      if (!(scenario instanceof CollisionScenario)) throw new Error('Expected CollisionScenario.');
      const impact = scenario.impactMeasurement!;
      return Math.abs(
        impact.postImpact[COLLISION_SECONDARY_OBJECT_ID].velocity.x -
        impact.postImpact[COLLISION_PRIMARY_OBJECT_ID].velocity.x,
      );
    };
    expect(relativeSpeed(moreElastic.scenario)).toBeGreaterThan(relativeSpeed(baseline.scenario));
  });

  it('changes ball_vs_wall impulse with mass and speed, and rebound with restitution', async () => {
    const baseline = await finish('ball_vs_wall');
    const heavier = await finish('ball_vs_wall', { mass: 3 });
    const faster = await finish('ball_vs_wall', { initialVelocity: 30 });
    const moreElastic = await finish('ball_vs_wall', { restitution: 1 });
    const reboundSpeed = (scenario: ExperimentScenario): number => {
      if (!(scenario instanceof CollisionScenario)) throw new Error('Expected CollisionScenario.');
      return Math.abs(scenario.impactMeasurement!.postImpact[COLLISION_PRIMARY_OBJECT_ID].velocity.x);
    };

    expect(reboundSpeed(heavier.scenario)).toBeCloseTo(reboundSpeed(baseline.scenario), 6);
    expect(reboundSpeed(faster.scenario)).toBeGreaterThan(reboundSpeed(baseline.scenario));
    expect(reboundSpeed(moreElastic.scenario)).toBeGreaterThan(reboundSpeed(baseline.scenario));
  });
});

describe('owned scenario neutral and locked settings', () => {
  it.each([
    'horizontal_projectile',
    'angled_projectile',
    'vertical_throw',
    'elevated_projectile',
  ])('%s mass does not change projectile motion', async (experimentId) => {
    const lowerMass = await finish(experimentId, { mass: 0.1 });
    const higherMass = await finish(experimentId, { mass: 100 });
    const lowerLanding = landing(lowerMass.events);
    const higherLanding = landing(higherMass.events);

    expect(projectileRange(lowerMass.scenario)).toBeCloseTo(projectileRange(higherMass.scenario), 6);
    expect(lowerLanding.simulationTime).toBeCloseTo(higherLanding.simulationTime, 6);
    expect(impactSpeed(lowerLanding)).toBeCloseTo(impactSpeed(higherLanding), 6);
  });

  it('keeps horizontal launch angle and air resistance locked', async () => {
    const baseline = await finish('horizontal_projectile');
    const changedLockedSettings = await finish('horizontal_projectile', {
      launchAngle: 85,
      airResistance: 10,
    });
    expect(projectileRange(changedLockedSettings.scenario)).toBeCloseTo(projectileRange(baseline.scenario), 6);
    expect(landing(changedLockedSettings.events).simulationTime)
      .toBeCloseTo(landing(baseline.events).simulationTime, 6);
  });

  it('keeps vertical launch angle and air resistance locked', async () => {
    const baseline = await finish('vertical_throw');
    const changedLockedSettings = await finish('vertical_throw', {
      launchAngle: 20,
      airResistance: 10,
    });
    expect(landing(changedLockedSettings.events).simulationTime)
      .toBeCloseTo(landing(baseline.events).simulationTime, 6);
    expect(impactSpeed(landing(changedLockedSettings.events)))
      .toBeCloseTo(impactSpeed(landing(baseline.events)), 6);
  });

  it('keeps elastic restitution and frictionless-incline friction locked', async () => {
    const elasticDefault = await finish('elastic_collision');
    const elasticOverride = await finish('elastic_collision', { restitution: 0 });
    const inclineDefault = await finish('frictionless_incline');
    const inclineOverride = await finish('frictionless_incline', { friction: 1.5 });

    expect(state(elasticOverride.scenario, COLLISION_PRIMARY_OBJECT_ID).velocity.x)
      .toBeCloseTo(state(elasticDefault.scenario, COLLISION_PRIMARY_OBJECT_ID).velocity.x, 6);
    expect(state(elasticOverride.scenario, COLLISION_SECONDARY_OBJECT_ID).velocity.x)
      .toBeCloseTo(state(elasticDefault.scenario, COLLISION_SECONDARY_OBJECT_ID).velocity.x, 6);
    expect(state(inclineOverride.scenario, INCLINE_BLOCK_ID).acceleration.x)
      .toBeCloseTo(state(inclineDefault.scenario, INCLINE_BLOCK_ID).acceleration.x, 6);
  });

  it.each(['angled_projectile', 'elevated_projectile'] as const)(
    'keeps %s air resistance locked',
    async (experimentId) => {
      const baseline = await finish(experimentId);
      const changedLockedSetting = await finish(experimentId, { airResistance: 10 });
      expect(projectileRange(changedLockedSetting.scenario)).toBeCloseTo(projectileRange(baseline.scenario), 6);
      expect(landing(changedLockedSetting.events).simulationTime)
        .toBeCloseTo(landing(baseline.events).simulationTime, 6);
    },
  );

  it('keeps falling time and impact speed neutral to mass', async () => {
    const lowerMass = await finish('falling_object', { mass: 0.1 });
    const higherMass = await finish('falling_object', { mass: 500 });
    expect(landing(lowerMass.events).simulationTime).toBe(landing(higherMass.events).simulationTime);
    expect(impactSpeed(landing(lowerMass.events))).toBeCloseTo(impactSpeed(landing(higherMass.events)), 6);
  });

  it('keeps incline acceleration neutral to mass while force changes', async () => {
    const lowerMass = await finish('frictionless_incline', { mass: 0.1 });
    const higherMass = await finish('frictionless_incline', { mass: 100 });
    const low = state(lowerMass.scenario, INCLINE_BLOCK_ID);
    const high = state(higherMass.scenario, INCLINE_BLOCK_ID);
    expect(low.acceleration.x).toBeCloseTo(high.acceleration.x, 6);
    expect(Math.abs(high.force.x)).toBeGreaterThan(Math.abs(low.force.x));
  });

  it('keeps incline_with_friction acceleration neutral to mass', async () => {
    const lowerMass = await finish('incline_with_friction', { mass: 0.1 });
    const higherMass = await finish('incline_with_friction', { mass: 100 });
    expect(state(lowerMass.scenario, INCLINE_BLOCK_ID).acceleration.x)
      .toBeCloseTo(state(higherMass.scenario, INCLINE_BLOCK_ID).acceleration.x, 6);
  });

  it('keeps the critical angle neutral to mass and gravity', async () => {
    const baseline = await criticalAngle({ mass: 2, gravity: 9.81 });
    const heavier = await criticalAngle({ mass: 100, gravity: 9.81 });
    const lowerGravity = await criticalAngle({ mass: 2, gravity: 0.1 });
    expect(heavier).toBeCloseTo(baseline, 3);
    expect(lowerGravity).toBeCloseTo(baseline, 3);
  });
});
