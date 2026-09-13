import type { ExperimentScenario } from './ExperimentScenario';
import { ProjectileMotionScenario } from './projectileMotion';
import type { ProjectileMotionConfig } from '../../modules/physics/types/experiment';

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

experimentScenarioRegistry.register(
  'projectile_motion',
  (configuration) => new ProjectileMotionScenario(configuration as ProjectileMotionConfig),
);

export const createExperimentScenario = (
  experimentId: string,
  configuration: unknown,
): ExperimentScenario => experimentScenarioRegistry.create(experimentId, configuration);