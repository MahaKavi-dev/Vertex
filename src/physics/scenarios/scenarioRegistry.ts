import type { ExperimentScenario } from './ExperimentScenario';
import { GenericPhysicsScenario } from './genericPhysicsScenario';
import { ProjectileMotionScenario } from './projectileMotion';
import type { ProjectileMotionConfig } from '../../modules/physics/types/experiment';
import {
  ForceAndInclineScenario,
  type ForceAndInclineExperimentId,
} from './forceAndInclineScenarios';

export type ScenarioBuilder = (configuration: unknown) => ExperimentScenario;

/** Registry boundary between M3 configuration and M2 scenario construction. */
export class ExperimentScenarioRegistry {
  private readonly builders = new Map<string, ScenarioBuilder>();

  register(experimentId: string, builder: ScenarioBuilder): void {
    if (this.builders.has(experimentId)) {
      throw new Error(`Scenario already registered: ${experimentId}`);
    }
    this.builders.set(experimentId, builder);
  }

  has(experimentId: string): boolean {
    return this.builders.has(experimentId);
  }

  create(experimentId: string, configuration: unknown): ExperimentScenario {
    const builder = this.builders.get(experimentId);
    if (!builder) throw new Error(`Unsupported physics scenario: ${experimentId}`);
    return builder(configuration);
  }
}

export const experimentScenarioRegistry = new ExperimentScenarioRegistry();

const forceAndInclineScenarioIds: readonly ForceAndInclineExperimentId[] = [
  'falling_object',
  'constant_force',
  'different_masses',
  'opposing_forces',
  'frictionless_incline',
  'incline_with_friction',
  'critical_angle',
];

const scenarioIds = [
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
  'work_done',
  'potential_to_kinetic',
  'spring_potential',
  'elastic_collision',
  'inelastic_collision',
  'ball_vs_wall',
  'uniform_circular_motion',
  'rotational_motion',
  'torque_and_balance',
  'lever_experiment',
  'spring_mass_oscillator',
  'simple_pendulum',
  'damped_oscillation',
  'wave_motion',
  'projectile_motion',
  'inclined_plane',
] as const;

for (const experimentId of scenarioIds) {
  experimentScenarioRegistry.register(
    experimentId,
    (configuration) => {
      if (experimentId === 'projectile_motion' || experimentId === 'horizontal_projectile' || experimentId === 'angled_projectile' || experimentId === 'vertical_throw' || experimentId === 'elevated_projectile') {
        return new ProjectileMotionScenario(configuration as ProjectileMotionConfig);
      }
      if (forceAndInclineScenarioIds.includes(experimentId as ForceAndInclineExperimentId)) {
        if (configuration === null || typeof configuration !== 'object' || Array.isArray(configuration)) {
          throw new Error(`Invalid ${experimentId} configuration: expected an object.`);
        }
        return new ForceAndInclineScenario(
          experimentId as ForceAndInclineExperimentId,
          configuration as Record<string, unknown>,
        );
      }
      return new GenericPhysicsScenario(experimentId, (configuration ?? {}) as Record<string, unknown>);
    },
  );
}

export const createExperimentScenario = (
  experimentId: string,
  configuration: unknown,
): ExperimentScenario => experimentScenarioRegistry.create(experimentId, configuration);