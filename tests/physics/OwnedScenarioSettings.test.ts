import { afterEach, describe, expect, it } from 'vitest';
import {
  COLLISION_PRIMARY_OBJECT_ID,
  COLLISION_SECONDARY_OBJECT_ID,
  FORCE_PRIMARY_OBJECT_ID,
  FORCE_SECONDARY_OBJECT_ID,
  INCLINE_BLOCK_ID,
  PROJECTILE_OBJECT_ID,
  createExperimentScenario,
} from '../../src/physics';
import type { ExperimentScenario } from '../../src/physics/scenarios/ExperimentScenario';
import {
  EXPERIMENT_CONFIG_SCHEMAS,
  getDefaultConfigForExperiment,
} from '../../src/modules/experiments/experimentConfigSchemas';

const ownedExperimentIds = [
  'horizontal_projectile',
  'angled_projectile',
  'vertical_throw',
  'elevated_projectile',
  'falling_object',
  'constant_force',
  'different_masses',
  'opposing_forces',
  'frictionless_incline',
  'incline_with_friction',
  'critical_angle',
  'elastic_collision',
  'inelastic_collision',
  'ball_vs_wall',
] as const;

const ownedDynamicObjectIds = new Set([
  PROJECTILE_OBJECT_ID,
  FORCE_PRIMARY_OBJECT_ID,
  FORCE_SECONDARY_OBJECT_ID,
  INCLINE_BLOCK_ID,
  COLLISION_PRIMARY_OBJECT_ID,
  COLLISION_SECONDARY_OBJECT_ID,
]);

const scenarios: ExperimentScenario[] = [];

const settingBoundaryCases = ownedExperimentIds.flatMap((experimentId) => {
  const schema = EXPERIMENT_CONFIG_SCHEMAS[experimentId];
  return schema.fields.flatMap((field) => {
    if (field.type !== 'number' || field.min === undefined || field.max === undefined) return [];
    return [
      { experimentId, field: field.name, bound: 'minimum', value: field.min },
      { experimentId, field: field.name, bound: 'maximum', value: field.max },
    ];
  });
});

afterEach(() => scenarios.splice(0).forEach((scenario) => scenario.dispose()));

const runToCompletion = async (
  experimentId: string,
  overrides: Record<string, number> = {},
): Promise<{ scenario: ExperimentScenario; events: ReturnType<ExperimentScenario['drainEvents']> }> => {
  const configuration = { ...getDefaultConfigForExperiment(experimentId), ...overrides };
  const scenario = createExperimentScenario(experimentId, configuration);
  scenarios.push(scenario);
  await scenario.initialize();
  scenario.start();

  for (let steps = 0; scenario.lifecycle === 'RUNNING' && steps < 216_000; steps += 240) {
    scenario.step(240);
  }
  expect(scenario.lifecycle, `${experimentId} should complete within one simulated hour`).toBe('COMPLETED');
  return { scenario, events: scenario.drainEvents() };
};

const expectFiniteSnapshot = (scenario: ExperimentScenario): void => {
  const snapshot = scenario.getState();
  expect(Number.isFinite(snapshot.simulationTime)).toBe(true);
  for (const object of snapshot.objects) {
    const values = [
      object.position.x, object.position.y, object.position.z,
      object.velocity.x, object.velocity.y, object.velocity.z,
      object.acceleration.x, object.acceleration.y, object.acceleration.z,
      object.force.x, object.force.y, object.force.z,
      object.mass,
    ];
    expect(values.every((value) => value === undefined || Number.isFinite(value))).toBe(true);
  }
};

const getExpectedImpactSpeed = (
  experimentId: string,
  config: Record<string, number | boolean>,
): number => {
  const gravity = config.gravity;
  const height = config.initialHeight;
  if (typeof gravity !== 'number' || typeof height !== 'number') {
    throw new Error(`${experimentId} requires numeric gravity and initialHeight settings.`);
  }
  const initialSpeed = experimentId === 'falling_object'
    ? config.initialVelocity
    : experimentId === 'different_masses'
      ? 0
      : config.initialVelocity;
  if (typeof initialSpeed !== 'number') throw new Error(`${experimentId} requires initialVelocity.`);
  return Math.sqrt(initialSpeed ** 2 + 2 * gravity * height);
};

describe('owned scenario setting bounds', () => {
  it('supports real-time advancement and the full lifecycle for every owned scenario', async () => {
    for (const experimentId of ownedExperimentIds) {
      const scenario = createExperimentScenario(
        experimentId,
        getDefaultConfigForExperiment(experimentId),
      );
      scenarios.push(scenario);
      await scenario.initialize();
      scenario.start();

      const advanced = scenario.advance(1 / 30);
      expect(advanced.simulationTime).toBeGreaterThan(0);

      scenario.pause();
      const pausedTime = scenario.getState().simulationTime;
      scenario.advance(1 / 30);
      expect(scenario.getState().simulationTime).toBe(pausedTime);

      scenario.resume();
      scenario.advance(1 / 30);
      expect(scenario.getState().simulationTime).toBeGreaterThan(pausedTime);

      scenario.reset();
      expect(scenario.lifecycle).toBe('READY');
      expect(scenario.getState().simulationTime).toBe(0);
    }
  });

  it.each(settingBoundaryCases)(
    '$experimentId completes with $field at its $bound ($value)',
    async ({ experimentId, field, value }) => {
      const { scenario, events } = await runToCompletion(experimentId, { [field]: value });
      expectFiniteSnapshot(scenario);
      expect(events.filter((event) => event.type === 'completion')).toHaveLength(1);
      for (const body of scenario.getState().objects) {
        if (ownedDynamicObjectIds.has(body.objectId)) {
          expect(body.position.y, `${experimentId} ${field} ${value} body height`)
            .toBeGreaterThanOrEqual(-1e-4);
        }
      }

      if ([
        'horizontal_projectile',
        'angled_projectile',
        'vertical_throw',
        'elevated_projectile',
        'falling_object',
        'different_masses',
      ].includes(experimentId)) {
        const expectedLandings = experimentId === 'different_masses' ? 2 : 1;
        const landings = events.filter((event) => event.type === 'landing');
        expect(landings).toHaveLength(expectedLandings);
        for (const landing of landings) {
          expect(landing.preImpact).toBeDefined();
          expect(Number.isFinite(landing.preImpact!.simulationTime)).toBe(true);
          const impactSpeed = Math.hypot(
            landing.preImpact!.velocity.x,
            landing.preImpact!.velocity.y,
            landing.preImpact!.velocity.z,
          );
          const targetSpeed = getExpectedImpactSpeed(
            experimentId,
            { ...getDefaultConfigForExperiment(experimentId), [field]: value },
          );
          expect(Math.abs(impactSpeed - targetSpeed) / Math.max(targetSpeed, 1e-9))
            .toBeLessThanOrEqual(0.02);
        }

      }

      if (['elastic_collision', 'inelastic_collision'].includes(experimentId)) {
        expect(
          scenario.getState().objects.some((object) => object.objectId === COLLISION_PRIMARY_OBJECT_ID),
        ).toBe(true);
        expect(
          scenario.getState().objects.some((object) => object.objectId === COLLISION_SECONDARY_OBJECT_ID),
        ).toBe(true);
      }
    },
  );
});
