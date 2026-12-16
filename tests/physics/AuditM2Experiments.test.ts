import { describe, expect, it } from 'vitest';
import {
  createExperimentScenario,
  ForceAndInclineScenario,
  FORCE_PRIMARY_OBJECT_ID,
  FORCE_SECONDARY_OBJECT_ID,
  GenericPhysicsScenario,
  INCLINE_BLOCK_ID,
  PRIMARY_OBJECT_ID,
  PROJECTILE_OBJECT_ID,
  ProjectileMotionScenario,
  SECONDARY_OBJECT_ID,
  type ExperimentScenario,
  type PhysicsObjectState,
  type PhysicsTrajectorySample,
} from '../../src/physics';
import {
  EXPERIMENT_CONFIG_SCHEMAS,
  getDefaultConfigForExperiment,
} from '../../src/modules/experiments/experimentConfigSchemas';
import { calculateAnalyticalResults } from '../../src/modules/physics/calculations/analyticalEngine';
import { experimentSpecs } from '../../src/modules/physics/experimentSpecs';

const EXPERIMENT_IDS = [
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

type ExperimentId = (typeof EXPERIMENT_IDS)[number];
type MeasurementId = string;
type RunResult = {
  experimentId: ExperimentId;
  config: Record<string, number | boolean>;
  lifecycle: string;
  simulationTime: number;
  initialObjects: PhysicsObjectState[];
  finalObjects: PhysicsObjectState[];
  trajectory: PhysicsTrajectorySample[];
  events: ReturnType<ExperimentScenario['drainEvents']>;
  measurements: Map<MeasurementId, number>;
};

const LANDING_RADII: Record<string, number> = {
  [PROJECTILE_OBJECT_ID]: 0.18,
  [FORCE_PRIMARY_OBJECT_ID]: 0.05,
  [FORCE_SECONDARY_OBJECT_ID]: 0.05,
  [INCLINE_BLOCK_ID]: 0.05,
  [PRIMARY_OBJECT_ID]: 0.2,
  [SECONDARY_OBJECT_ID]: 0.2,
};

const finiteNumber = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

const magnitude = (vector: { x: number; y: number; z: number }): number =>
  Math.hypot(vector.x, vector.y, vector.z);

function findObject(objects: PhysicsObjectState[], objectId: string): PhysicsObjectState | undefined {
  return objects.find((object) => object.objectId === objectId);
}

function trajectoryFor(samples: PhysicsTrajectorySample[], objectId: string): PhysicsTrajectorySample[] {
  return samples.filter((sample) => sample.objectId === objectId);
}

function maxOf(values: number[]): number | undefined {
  return values.length > 0 ? Math.max(...values) : undefined;
}

function inferMeasurements(
  experimentId: ExperimentId,
  config: Record<string, number | boolean>,
  scenario: ExperimentScenario,
  initialObjects: PhysicsObjectState[],
  finalObjects: PhysicsObjectState[],
  trajectory: PhysicsTrajectorySample[],
  events: RunResult['events'],
): Map<MeasurementId, number> {
  const measurements = new Map<MeasurementId, number>();
  const landingEvents = events.filter((event) => event.type === 'landing');
  const firstLandingTime = landingEvents[0]?.simulationTime;
  const put = (id: string, value: number | undefined): void => {
    if (value !== undefined && Number.isFinite(value)) measurements.set(id, value);
  };
  const pathFor = (id: string): PhysicsTrajectorySample[] => trajectoryFor(trajectory, id);
  const start = (id: string): PhysicsObjectState | undefined => findObject(initialObjects, id);
  const end = (id: string): PhysicsObjectState | undefined => findObject(finalObjects, id);
  const initialVelocity = (id: string): PhysicsObjectState['velocity'] | undefined => start(id)?.velocity;
  const finalVelocity = (id: string): PhysicsObjectState['velocity'] | undefined => end(id)?.velocity;

  if (scenario instanceof ProjectileMotionScenario) {
    const samples = pathFor(PROJECTILE_OBJECT_ID);
    const radius = LANDING_RADII[PROJECTILE_OBJECT_ID];
    put('maximum_height', maxOf(samples.map((sample) => sample.position.y - radius)));
    put('maximum_range', end(PROJECTILE_OBJECT_ID)?.position.x - (start(PROJECTILE_OBJECT_ID)?.position.x ?? 0));
    put('flight_time', firstLandingTime);
    put('maximum_velocity', maxOf(samples.map((sample) => magnitude(sample.velocity))));
    return measurements;
  }

  if (experimentId === 'falling_object' || experimentId === 'different_masses') {
    const objectIds = experimentId === 'falling_object'
      ? [FORCE_PRIMARY_OBJECT_ID]
      : [FORCE_PRIMARY_OBJECT_ID, FORCE_SECONDARY_OBJECT_ID];
    const landingTimes = objectIds.map((id) =>
      landingEvents.find((event) => event.objectAId === id || event.objectId === id)?.simulationTime,
    );
    const impactSpeeds = objectIds.map((id) => maxOf(
      pathFor(id)
        .filter((sample) => sample.velocity.y < 0 && sample.position.y > LANDING_RADII[id] + 0.001)
        .map((sample) => -sample.velocity.y),
    ));
    const accelerations = objectIds.map((id) => {
      const sample = pathFor(id).find((item) => item.simulationTime > 0 && item.velocity.y < 0);
      return sample ? -sample.acceleration.y : undefined;
    });

    put(experimentId === 'falling_object' ? 'flight_time' : 'fall_time', maxOf(landingTimes.filter(
      (time): time is number => time !== undefined,
    )));
    put(experimentId === 'falling_object' ? 'impact_velocity' : 'impact_speed', maxOf(
      impactSpeeds.filter((speed): speed is number => speed !== undefined),
    ));
    put('acceleration', maxOf(accelerations.filter((value): value is number => value !== undefined)));
    if (experimentId === 'different_masses') {
      const momentum = objectIds.reduce((sum, id) => {
        const mass = finiteNumber(config[id === FORCE_PRIMARY_OBJECT_ID ? 'mass1' : 'mass2']);
        const velocity = finalVelocity(id);
        return sum + (mass !== undefined && velocity ? mass * velocity.y : 0);
      }, 0);
      put('impact_momentum', momentum);
    }
    return measurements;
  }

  if (experimentId === 'constant_force' || experimentId === 'opposing_forces') {
    const startState = start(FORCE_PRIMARY_OBJECT_ID);
    const endState = end(FORCE_PRIMARY_OBJECT_ID);
    const firstSample = pathFor(FORCE_PRIMARY_OBJECT_ID).find((sample) => sample.simulationTime > 0);
    if (!startState || !endState) return measurements;

    const acceleration = firstSample?.acceleration.x;
    const distance = endState.position.x - startState.position.x;
    const netForce = endState.force.x;
    put('acceleration', acceleration);
    put('net_force', netStateForce(experimentId, netForce));
    put('final_velocity', endState.velocity.x);
    put('distance_traveled', Math.abs(distance));
    put('work_done', netForce * distance);
    return measurements;
  }

  if (experimentId === 'frictionless_incline' || experimentId === 'incline_with_friction') {
    const initial = start(INCLINE_BLOCK_ID);
    const final = end(INCLINE_BLOCK_ID);
    const angle = finiteNumber(config.angle);
    if (!initial || !final || angle === undefined) return measurements;
    const radians = angle * Math.PI / 180;
    const direction = { x: Math.cos(radians), y: -Math.sin(radians) };
    const projection = (vector: { x: number; y: number }): number =>
      vector.x * direction.x + vector.y * direction.y;
    const firstSample = pathFor(INCLINE_BLOCK_ID).find((sample) => sample.simulationTime > 0);
    const distance = projection({
      x: final.position.x - initial.position.x,
      y: final.position.y - initial.position.y,
    });
    put('acceleration', firstSample ? projection(firstSample.acceleration) : undefined);
    put('final_velocity', final.velocity.x * direction.x + final.velocity.y * direction.y);
    put('time_to_bottom', firstLandingTime);
    put('distance_traveled', Math.max(0, distance));
    return measurements;
  }

  if (experimentId === 'critical_angle') {
    const initial = start(INCLINE_BLOCK_ID);
    const final = end(INCLINE_BLOCK_ID);
    if (initial && final) {
      const distance = Math.hypot(
        final.position.x - initial.position.x,
        final.position.y - initial.position.y,
      );
      put('sliding_state', distance > 0.001 ? 1 : 0);
    }
    return measurements;
  }

  if (experimentId === 'elastic_collision' || experimentId === 'inelastic_collision') {
    const initial1 = initialVelocity(PRIMARY_OBJECT_ID);
    const initial2 = initialVelocity(SECONDARY_OBJECT_ID);
    const final1 = finalVelocity(PRIMARY_OBJECT_ID);
    const final2 = finalVelocity(SECONDARY_OBJECT_ID);
    const mass1 = finiteNumber(config.mass1);
    const mass2 = finiteNumber(config.mass2);
    if (!initial1 || !initial2 || !final1 || !final2 || mass1 === undefined || mass2 === undefined) {
      return measurements;
    }
    const finalMomentum = mass1 * final1.x + mass2 * final2.x;
    const finalEnergy = 0.5 * mass1 * final1.x ** 2 + 0.5 * mass2 * final2.x ** 2;
    put('final_velocity_1', final1.x);
    put('final_velocity_2', final2.x);
    if (experimentId === 'elastic_collision') {
      put('total_momentum', finalMomentum);
      put('total_kinetic_energy', finalEnergy);
    } else {
      const initialEnergy = 0.5 * mass1 * initial1.x ** 2 + 0.5 * mass2 * initial2.x ** 2;
      put('energy_lost', initialEnergy - finalEnergy);
    }
    return measurements;
  }

  const initial = initialVelocity(PRIMARY_OBJECT_ID);
  const final = finalVelocity(PRIMARY_OBJECT_ID);
  const mass = finiteNumber(config.mass);
  if (initial && final && mass !== undefined) {
    put('rebound_velocity', final.x);
    put('impulse', mass * (final.x - initial.x));
  }
  return measurements;
}

function netStateForce(experimentId: ExperimentId, force: number): number | undefined {
  return experimentId === 'opposing_forces' || experimentId === 'constant_force'
    ? force
    : undefined;
}

async function runExperiment(
  experimentId: ExperimentId,
  config: Record<string, number | boolean>,
): Promise<RunResult> {
  const scenario = createExperimentScenario(experimentId, config);
  if (
    experimentId === 'horizontal_projectile' ||
    experimentId === 'angled_projectile' ||
    experimentId === 'vertical_throw' ||
    experimentId === 'elevated_projectile'
  ) {
    if (!(scenario instanceof ProjectileMotionScenario)) {
      throw new Error(`${experimentId} did not create a ProjectileMotionScenario.`);
    }
  } else if (
    experimentId === 'falling_object' ||
    experimentId === 'constant_force' ||
    experimentId === 'different_masses' ||
    experimentId === 'opposing_forces' ||
    experimentId === 'frictionless_incline' ||
    experimentId === 'incline_with_friction' ||
    experimentId === 'critical_angle'
  ) {
    if (!(scenario instanceof ForceAndInclineScenario)) {
      throw new Error(`${experimentId} did not create a ForceAndInclineScenario.`);
    }
  } else if (!(scenario instanceof GenericPhysicsScenario)) {
    throw new Error(`${experimentId} did not create a GenericPhysicsScenario.`);
  }

  try {
    await scenario.initialize();
    const initialObjects = scenario.getState().objects;
    scenario.start();
    let remainingSteps = 100_000;
    while (scenario.lifecycle === 'RUNNING' && remainingSteps > 0) {
      const stepCount = Math.min(600, remainingSteps);
      scenario.step(stepCount);
      remainingSteps -= stepCount;
    }

    const finalState = scenario.getState();
    const trajectory = scenario.getTrajectory();
    const events = scenario.drainEvents();
    const measurements = inferMeasurements(
      experimentId,
      config,
      scenario,
      initialObjects,
      finalState.objects,
      trajectory,
      events,
    );
    return {
      experimentId,
      config,
      lifecycle: scenario.lifecycle,
      simulationTime: finalState.simulationTime,
      initialObjects,
      finalObjects: finalState.objects,
      trajectory,
      events,
      measurements,
    };
  } finally {
    scenario.dispose();
  }
}

function formatNumber(value: number | undefined): string {
  return value === undefined ? 'unavailable' : value.toFixed(4);
}

function formatYVsGround(run: RunResult): string {
  const isIncline = run.experimentId === 'frictionless_incline'
    || run.experimentId === 'incline_with_friction'
    || run.experimentId === 'critical_angle';

  return run.finalObjects
    .filter((object) => object.objectId !== 'ground' && object.objectId !== 'incline')
    .map((object) => {
      const centerY = object.position.y;
      if (isIncline && object.objectId === INCLINE_BLOCK_ID) {
        return `${object.objectId}: center y=${formatNumber(centerY)} m (not a ground landing)`;
      }
      const radius = LANDING_RADII[object.objectId];
      return radius === undefined
        ? `${object.objectId}: center y=${formatNumber(centerY)} m`
        : `${object.objectId}: center y=${formatNumber(centerY)} m; bottom-ground=${formatNumber(centerY - radius)} m`;
    })
    .join('; ');
}

function formatMeasurementErrors(run: RunResult): string {
  const theory = calculateAnalyticalResults(run.experimentId, run.config);
  if (theory.length === 0) return 'no analytical measurements';
  return theory.map((measurement) => {
    const simulationValue = run.measurements.get(measurement.id);
    if (simulationValue === undefined) return `${measurement.id}: unavailable`;
    const error = Math.abs(simulationValue - measurement.value);
    const relativeError = measurement.value === 0
      ? undefined
      : error / Math.abs(measurement.value) * 100;
    const errorText = relativeError === undefined
      ? `abs ${formatNumber(error)} ${measurement.unit}`
      : `${formatNumber(relativeError)}%`;
    return `${measurement.id}: sim ${formatNumber(simulationValue)}, theory ${formatNumber(measurement.value)} (${errorText})`;
  }).join('; ');
}

function resultFingerprint(run: RunResult): number[] {
  const stateValues = run.finalObjects
    .filter((object) => object.objectId !== 'ground')
    .flatMap((object) => [
      object.position.x,
      object.position.y,
      object.position.z,
      object.velocity.x,
      object.velocity.y,
      object.velocity.z,
    ]);
  return [
    run.simulationTime,
    ...stateValues,
    ...[...run.measurements.values()],
  ];
}

function changedBetween(low: RunResult, high: RunResult): boolean {
  const lowValues = resultFingerprint(low);
  const highValues = resultFingerprint(high);
  return lowValues.length !== highValues.length
    || lowValues.some((value, index) => Math.abs(value - (highValues[index] ?? 0)) > 1e-5);
}

async function auditAffectingSettings(experimentId: ExperimentId): Promise<string> {
  const schema = EXPERIMENT_CONFIG_SCHEMAS[experimentId];
  const affectingSettings = experimentSpecs[experimentId].settings.filter(
    (setting) => setting.classification === 'affects',
  );
  const checks: string[] = [];

  for (const setting of affectingSettings) {
    const field = schema.fields.find((item) => item.name === setting.name);
    if (!field || typeof field.min !== 'number' || typeof field.max !== 'number') {
      checks.push(`${setting.name}: bounds unavailable`);
      continue;
    }

    const lowConfig = { ...getDefaultConfigForExperiment(experimentId), [setting.name]: field.min };
    const highConfig = { ...getDefaultConfigForExperiment(experimentId), [setting.name]: field.max };
    const [lowRun, highRun] = await Promise.all([
      runExperiment(experimentId, lowConfig),
      runExperiment(experimentId, highConfig),
    ]);
    checks.push(`${setting.name} ${field.min}→${field.max}: ${changedBetween(lowRun, highRun) ? 'changed' : 'unchanged'}`);
  }

  return checks.length > 0 ? checks.join('; ') : 'no settings classified affects';
}

describe('M2 experiment audit (Part 0)', () => {
  it('runs all 14 experiments and prints completion, ground, theory-error, and setting-sensitivity results', async () => {
    const rows: Array<Record<string, string>> = [];

    for (const experimentId of EXPERIMENT_IDS) {
      const config = getDefaultConfigForExperiment(experimentId);
      const run = await runExperiment(experimentId, config);
      const landingEvents = run.events.filter((event) => event.type === 'landing');
      const hasPreImpact = landingEvents.some((event) => {
        const payload = event.data?.preImpact;
        return typeof payload === 'object' && payload !== null;
      });
      const hasSlipStart = run.events.some((event) => event.type === 'slip_start');
      let slipProbeResult = '';
      if (experimentId === 'critical_angle') {
        const staticFriction = finiteNumber(config.staticFriction);
        if (staticFriction !== undefined) {
          const aboveThresholdConfig = {
            ...config,
            angle: Math.atan(staticFriction) * 180 / Math.PI + 2,
          };
          const aboveThresholdRun = await runExperiment(experimentId, aboveThresholdConfig);
          const emitsSlipStart = aboveThresholdRun.events.some((event) => event.type === 'slip_start');
          slipProbeResult = `; +2° threshold probe slip_start=${emitsSlipStart ? 'yes' : 'no'}`;
        }
      }
      const affectingSettings = await auditAffectingSettings(experimentId);

      rows.push({
        experiment: experimentId,
        finished: run.lifecycle === 'COMPLETED' ? 'yes' : `no (${run.lifecycle})`,
        finalYvsGround: formatYVsGround(run),
        simulationVsTheory: formatMeasurementErrors(run),
        affectsLowToHigh: affectingSettings,
        events: `landings=${landingEvents.length}; landing preImpact=${hasPreImpact ? 'yes' : 'no'}; slip_start=${hasSlipStart ? 'yes' : 'no'}${slipProbeResult}`,
      });
    }

    console.log('\nM2 Part 0 experiment audit');
    console.table(rows);
    expect(rows).toHaveLength(EXPERIMENT_IDS.length);
  }, 60_000);
});
