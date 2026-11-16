import { afterEach, describe, expect, it } from 'vitest';
import {
  COLLISION_PRIMARY_OBJECT_ID,
  COLLISION_SECONDARY_OBJECT_ID,
  CollisionScenario,
  createExperimentScenario,
  GenericPhysicsScenario,
} from '../../src/physics';
import type { ExperimentScenario } from '../../src/physics/scenarios/ExperimentScenario';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';

const scenarios: Array<{ dispose(): void }> = [];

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

const createCollisionScenario = async (
  experimentId: string,
  overrides: Record<string, number> = {},
): Promise<CollisionScenario> => {
  const config = { ...getDefaultConfigForExperiment(experimentId), ...overrides };
  const scenario = createExperimentScenario(experimentId, config);
  if (!(scenario instanceof CollisionScenario)) {
    throw new Error(`${experimentId} must use CollisionScenario.`);
  }
  scenarios.push(scenario);
  await scenario.initialize();
  return scenario;
};

afterEach(() => scenarios.splice(0).forEach((scenario) => scenario.dispose()));

const expectReset = (
  scenario: ExperimentScenario,
  initialState: ReturnType<ExperimentScenario['getState']>,
): void => {
  scenario.reset();
  expect(scenario.getState()).toEqual(initialState);
  expect(scenario.drainEvents()).toEqual([]);
};

describe('energy and collision scenarios', () => {
  it('calculates work from force, displacement, and the force angle', async () => {
    const scenario = await createScenario('work_done', {
      force: 100,
      distance: 10,
      angle: 60,
    });
    const initialState = scenario.getState();
    expect(scenario.workDone).toBeCloseTo(100 * 10 * Math.cos(Math.PI / 3));

    scenario.start();
    scenario.step(15);
    const elapsed = 15 / 60;
    const acceleration = (100 * Math.cos(Math.PI / 3)) / 2;
    expect(scenario.primaryState?.velocity.x).toBeCloseTo(acceleration * elapsed, 2);
    expect(scenario.primaryState?.position.x).toBeCloseTo(0.5 * acceleration * elapsed ** 2, 1);
    scenario.step(285);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
    expectReset(scenario, initialState);
  });

  it('converts gravitational potential energy to free-fall speed', async () => {
    const mass = 2;
    const height = 2;
    const gravity = 9.81;
    const scenario = await createScenario('potential_to_kinetic', {
      mass,
      initialHeight: height,
      gravity,
    });
    const initialSnapshot = scenario.getState();
    const initialBody = scenario.primaryState!;
    const potentialEnergy = mass * gravity * (initialBody.position.y - 0.18);
    expect(potentialEnergy).toBeCloseTo(mass * gravity * height);

    scenario.start();
    let maximumDownwardSpeed = 0;
    for (let index = 0; index < 180 && scenario.lifecycle === 'RUNNING'; index += 1) {
      scenario.step();
      maximumDownwardSpeed = Math.max(maximumDownwardSpeed, -(scenario.primaryState?.velocity.y ?? 0));
    }
    expect(maximumDownwardSpeed).toBeCloseTo(Math.sqrt(2 * gravity * height), 1);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
    expectReset(scenario, initialSnapshot);
  });

  it('launches a spring mass with the speed predicted by its stored potential energy', async () => {
    const springConstant = 200;
    const displacement = 0.5;
    const mass = 2;
    const scenario = await createScenario('spring_potential', {
      springConstant,
      displacement,
      mass,
    });
    const initialState = scenario.getState();
    const potentialEnergy = 0.5 * springConstant * displacement ** 2;
    const expectedSpeed = displacement * Math.sqrt(springConstant / mass);
    expect(potentialEnergy).toBeCloseTo(0.5 * mass * expectedSpeed ** 2);

    scenario.start();
    let speedAtEquilibrium = 0;
    let closestPosition = Number.POSITIVE_INFINITY;
    for (let index = 0; index < 480; index += 1) {
      scenario.step();
      const state = scenario.primaryState!;
      if (Math.abs(state.position.x) < closestPosition) {
        closestPosition = Math.abs(state.position.x);
        speedAtEquilibrium = Math.abs(state.velocity.x);
      }
    }
    expect(speedAtEquilibrium).toBeCloseTo(expectedSpeed, 1);
    scenario.step(4320);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
    expectReset(scenario, initialState);
  });

  it('conserves momentum and kinetic energy in a one-dimensional elastic collision', async () => {
    const mass1 = 2;
    const velocity1 = 10;
    const mass2 = 4;
    const velocity2 = 0;
    const scenario = await createCollisionScenario('elastic_collision', {
      mass1,
      velocity1,
      mass2,
      velocity2,
      restitution: 1,
    });
    const initialState = scenario.getState();

    scenario.start();
    scenario.step(120);
    const state1 = scenario.getState().objects.find((object) => object.objectId === COLLISION_PRIMARY_OBJECT_ID)!;
    const state2 = scenario.getState().objects.find((object) => object.objectId === COLLISION_SECONDARY_OBJECT_ID)!;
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
    const scenario = await createCollisionScenario('inelastic_collision', {
      mass1,
      velocity1,
      mass2,
      velocity2,
      restitution: 0,
    });
    const initialState = scenario.getState();

    scenario.start();
    scenario.step(120);
    const state1 = scenario.getState().objects.find((object) => object.objectId === COLLISION_PRIMARY_OBJECT_ID)!;
    const state2 = scenario.getState().objects.find((object) => object.objectId === COLLISION_SECONDARY_OBJECT_ID)!;
    const expectedVelocity = (mass1 * velocity1 + mass2 * velocity2) / (mass1 + mass2);
    const initialKineticEnergy = 0.5 * mass1 * velocity1 ** 2 + 0.5 * mass2 * velocity2 ** 2;
    const finalKineticEnergy = 0.5 * mass1 * state1.velocity.x ** 2 + 0.5 * mass2 * state2.velocity.x ** 2;
    const kineticEnergyLost = initialKineticEnergy - finalKineticEnergy;

    expect(state1.velocity.x).toBeCloseTo(expectedVelocity, 1);
    expect(state2.velocity.x).toBeCloseTo(expectedVelocity, 1);
    expect(mass1 * state1.velocity.x + mass2 * state2.velocity.x).toBeCloseTo(mass1 * velocity1 + mass2 * velocity2, 1);
    expect(kineticEnergyLost).toBeCloseTo(initialKineticEnergy - 0.5 * (mass1 + mass2) * expectedVelocity ** 2, 1);
    scenario.step(180);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'completion' }));
    expectReset(scenario, initialState);
  });

  it('scales ball speed by the wall coefficient of restitution', async () => {
    const restitution = 0.8;
    const initialVelocity = 15;
    const scenario = await createCollisionScenario('ball_vs_wall', { restitution, initialVelocity });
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
      'work_done',
      'potential_to_kinetic',
      'spring_potential',
      'elastic_collision',
      'inelastic_collision',
      'ball_vs_wall',
    ]) {
      const scenario = ['elastic_collision', 'inelastic_collision', 'ball_vs_wall'].includes(experimentId)
        ? await createCollisionScenario(experimentId)
        : await createScenario(experimentId);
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
