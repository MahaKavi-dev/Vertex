import type { ExperimentScenario } from './ExperimentScenario';
import { ProjectileMotionScenario } from './projectileMotion';
import type { ProjectileMotionConfig } from '../../modules/physics/types/experiment';
import {
  ForceAndInclineScenario,
  type ForceAndInclineExperimentId,
} from './forceAndInclineScenarios';
import { GenericPhysicsScenario } from './genericPhysicsScenario';
import { SandboxScenario } from './sandbox';
import {
  createM4Scenario,
  M4_EXPERIMENT_IDS,
  type M4ExperimentId,
} from './numerical';
import {
  createEnergyScenario,
  type EnergyExperimentId,
} from './energy';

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

const forceAndInclineScenarioIds: readonly ForceAndInclineExperimentId[] = [
  'falling_object',
  'constant_force',
  'different_masses',
  'opposing_forces',
  'frictionless_incline',
  'incline_with_friction',
  'critical_angle',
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
  'elastic_collision',
  'inelastic_collision',
  'ball_vs_wall',
];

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
      if (M4_EXPERIMENT_IDS.includes(experimentId as M4ExperimentId)) {
        if (configuration === null || typeof configuration !== 'object' || Array.isArray(configuration)) {
          throw new Error(`Invalid ${experimentId} configuration: expected an object.`);
        }
        return createM4Scenario(experimentId as M4ExperimentId, configuration as Record<string, unknown>);
      }
      if (experimentId === 'work_done' || experimentId === 'potential_to_kinetic' || experimentId === 'spring_potential') {
        if (configuration === null || typeof configuration !== 'object' || Array.isArray(configuration)) {
          throw new Error(`Invalid ${experimentId} configuration: expected an object.`);
        }
        return createEnergyScenario(
          experimentId as EnergyExperimentId,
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
