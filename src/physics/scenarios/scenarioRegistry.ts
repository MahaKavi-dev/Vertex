import type { ExperimentScenario } from './ExperimentScenario';
import { ProjectileMotionScenario } from './projectileMotion';
import type { ProjectileMotionConfig } from '../../modules/physics/types/experiment';
import { DynamicsScenario, type DynamicsExperimentId } from './dynamicsScenarios';
import { InclineScenario, type InclineExperimentId } from './inclineScenarios';
import { CollisionScenario, type CollisionExperimentId } from './collisionScenarios';
import { GenericPhysicsScenario } from './genericPhysicsScenario';
import { SandboxScenario } from './sandbox';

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

  get ids(): string[] {
    return [...this.builders.keys()];
  }

  create(experimentId: string, configuration: unknown): ExperimentScenario {
    const builder = this.builders.get(experimentId);
    if (!builder) throw new Error(`Unsupported physics scenario: ${experimentId}`);
    return builder(configuration);
  }
}

export const experimentScenarioRegistry = new ExperimentScenarioRegistry();

const dynamicsScenarioIds: readonly DynamicsExperimentId[] = [
  'falling_object',
  'constant_force',
  'different_masses',
  'opposing_forces',
];

const inclineScenarioIds: readonly InclineExperimentId[] = [
  'frictionless_incline',
  'incline_with_friction',
  'critical_angle',
];

const collisionScenarioIds: readonly CollisionExperimentId[] = [
  'elastic_collision',
  'inelastic_collision',
  'ball_vs_wall',
];

experimentScenarioRegistry.register('sandbox', (configuration) => new SandboxScenario(configuration as import('../../modules/physics/types/scene').SceneDocument));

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
  'projectile_motion',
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
] as const;

const genericScenarioIds: readonly string[] = [
  'work_done',
  'potential_to_kinetic',
  'spring_potential',
  'uniform_circular_motion',
  'rotational_motion',
  'torque_and_balance',
  'lever_experiment',
  'spring_mass_oscillator',
  'simple_pendulum',
  'damped_oscillation',
  'wave_motion',
];

for (const experimentId of scenarioIds) {
  experimentScenarioRegistry.register(
    experimentId,
    (configuration) => {
      if (experimentId === 'projectile_motion' || experimentId === 'horizontal_projectile' || experimentId === 'angled_projectile' || experimentId === 'vertical_throw' || experimentId === 'elevated_projectile') {
        const options = experimentId === 'elevated_projectile'
          ? { fixedTimeStep: 1 / 120, experimentId }
          : { experimentId };
        return new ProjectileMotionScenario(configuration as ProjectileMotionConfig, undefined, options);
      }
      if (dynamicsScenarioIds.includes(experimentId as DynamicsExperimentId)) {
        if (configuration === null || typeof configuration !== 'object' || Array.isArray(configuration)) {
          throw new Error(`Invalid ${experimentId} configuration: expected an object.`);
        }
        return new DynamicsScenario(
          experimentId as DynamicsExperimentId,
          configuration as Record<string, unknown>,
        );
      }
      if (inclineScenarioIds.includes(experimentId as InclineExperimentId)) {
        if (configuration === null || typeof configuration !== 'object' || Array.isArray(configuration)) {
          throw new Error(`Invalid ${experimentId} configuration: expected an object.`);
        }
        return new InclineScenario(
          experimentId as InclineExperimentId,
          configuration as Record<string, unknown>,
        );
      }
      if (collisionScenarioIds.includes(experimentId as CollisionExperimentId)) {
        if (configuration === null || typeof configuration !== 'object' || Array.isArray(configuration)) {
          throw new Error(`Invalid ${experimentId} configuration: expected an object.`);
        }
        return new CollisionScenario(
          experimentId as CollisionExperimentId,
          configuration as Record<string, unknown>,
        );
      }
      if (genericScenarioIds.includes(experimentId)) {
        if (configuration === null || typeof configuration !== 'object' || Array.isArray(configuration)) {
          throw new Error(`Invalid ${experimentId} configuration: expected an object.`);
        }
        return new GenericPhysicsScenario(experimentId, configuration as Record<string, unknown>);
      }
      throw new Error(`Unsupported physics scenario: ${experimentId}`);
    },
  );
}

export const createExperimentScenario = (
  experimentId: string,
  configuration: unknown,
): ExperimentScenario => experimentScenarioRegistry.create(experimentId, configuration);
