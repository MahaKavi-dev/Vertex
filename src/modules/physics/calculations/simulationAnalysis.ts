import type { SimulationSnapshot, TimeSeries, SimulationMeasurement, SimulationEvent } from "../types/timeSeries";
import type { ExperimentMetadata } from "../types/comparison";
import type { ProjectileMotionConfig } from "../types/experiment";
import type { GenericMeasurementResult } from "../types/genericExperiment";
import { calculateProjectileMeasurements } from "./projectileMotion";
import { calculateAnalyticalResults } from "./analyticalEngine";

/**
 * M3 Simulation Analysis Module
 *
 * Extracts measurements from actual M2 simulation snapshots.
 * Complements analytical calculations by analyzing real physics simulation data.
 */

/**
 * Extract maximum height from simulation snapshots.
 */
export const extractMaximumHeightFromSimulation = (
  snapshots: readonly SimulationSnapshot[],
): { value: number; occurredAt: number; snapshotIndex: number } | undefined => {
  if (snapshots.length === 0) return undefined;

  let maxHeight = snapshots[0].height;
  let peakIndex = 0;
  let peakTime = snapshots[0].time;

  for (let i = 1; i < snapshots.length; i++) {
    if (snapshots[i].height > maxHeight) {
      maxHeight = snapshots[i].height;
      peakIndex = i;
      peakTime = snapshots[i].time;
    }
  }

  return {
    value: maxHeight,
    occurredAt: peakTime,
    snapshotIndex: peakIndex,
  };
};

/**
 * Extract maximum horizontal range from simulation snapshots.
 */
export const extractMaximumRangeFromSimulation = (
  snapshots: readonly SimulationSnapshot[],
  initialHeight: number,
  events: readonly SimulationEvent[] = [],
): { value: number; snapshotIndex: number } | undefined => {
  if (snapshots.length === 0) return undefined;

  const landing = events.find((event) => event.type === "landing");
  if (landing) {
    const eventDistance = landing.data?.distance;
    if (typeof eventDistance === "number" && Number.isFinite(eventDistance)) {
      const snapshotIndex = snapshots.reduce((nearest, snapshot, index) =>
        Math.abs(snapshot.time - landing.time) < Math.abs(snapshots[nearest].time - landing.time) ? index : nearest, 0);
      return { value: eventDistance, snapshotIndex };
    }
    const snapshotIndex = snapshots.reduce((nearest, snapshot, index) =>
      Math.abs(snapshot.time - landing.time) < Math.abs(snapshots[nearest].time - landing.time) ? index : nearest, 0);
    return { value: snapshots[snapshotIndex].distance, snapshotIndex };
  }

  let maxRange = 0;
  let rangeIndex = 0;

  for (let i = 0; i < snapshots.length; i++) {
    const snapshot = snapshots[i];
    if (snapshot.distance > maxRange && snapshot.height >= initialHeight - 0.1) {
      maxRange = snapshot.distance;
      rangeIndex = i;
    }
  }

  return {
    value: maxRange,
    snapshotIndex: rangeIndex,
  };
};

/**
 * Extract flight time from simulation snapshots.
 */
export const extractFlightTimeFromSimulation = (
  snapshots: readonly SimulationSnapshot[],
  initialHeight: number,
  events: readonly SimulationEvent[] = [],
): { value: number; occurredAt: number; snapshotIndex: number } | undefined => {
  if (snapshots.length === 0) return undefined;

  const landing = events.find((event) => event.type === "landing" && Number.isFinite(event.time));
  if (landing) {
    const snapshotIndex = snapshots.reduce(
      (nearest, snapshot, index) =>
        Math.abs(snapshot.time - landing.time) < Math.abs(snapshots[nearest].time - landing.time)
          ? index
          : nearest,
      0,
    );
    return { value: landing.time, occurredAt: landing.time, snapshotIndex };
  }

  for (let i = 1; i < snapshots.length; i++) {
    const snapshot = snapshots[i];
    if (snapshot.height <= initialHeight + 0.1 && snapshot.height >= initialHeight - 0.1) {
      return {
        value: snapshot.time,
        occurredAt: snapshot.time,
        snapshotIndex: i,
      };
    }
  }

  const lastSnapshot = snapshots[snapshots.length - 1];
  return {
    value: lastSnapshot.time,
    occurredAt: lastSnapshot.time,
    snapshotIndex: snapshots.length - 1,
  };
};

/**
 * Extract maximum velocity from simulation snapshots.
 */
export const extractMaximumVelocityFromSimulation = (
  snapshots: readonly SimulationSnapshot[],
): { value: number; occurredAt: number; snapshotIndex: number } | undefined => {
  if (snapshots.length === 0) return undefined;

  let maxSpeed = snapshots[0].speed;
  let maxIndex = 0;
  let maxTime = snapshots[0].time;

  for (let i = 1; i < snapshots.length; i++) {
    if (snapshots[i].speed > maxSpeed) {
      maxSpeed = snapshots[i].speed;
      maxIndex = i;
      maxTime = snapshots[i].time;
    }
  }

  return {
    value: maxSpeed,
    occurredAt: maxTime,
    snapshotIndex: maxIndex,
  };
};

/**
 * Extract maximum acceleration magnitude from simulation snapshots.
 */
export const extractMaximumAccelerationFromSimulation = (
  snapshots: readonly SimulationSnapshot[],
): { value: number; occurredAt: number; snapshotIndex: number } | undefined => {
  if (snapshots.length === 0) return undefined;

  let maxAccel = 0;
  let maxIndex = 0;
  let maxTime = snapshots[0].time;

  for (let i = 0; i < snapshots.length; i++) {
    const acc = snapshots[i].acceleration;
    const mag = Math.sqrt(acc.x * acc.x + acc.y * acc.y + acc.z * acc.z);
    if (mag >= maxAccel) {
      maxAccel = mag;
      maxIndex = i;
      maxTime = snapshots[i].time;
    }
  }

  return {
    value: maxAccel,
    occurredAt: maxTime,
    snapshotIndex: maxIndex,
  };
};

/**
 * Extract measurements for Projectile Motion scenario.
 */
export const extractMeasurementsFromSimulation = (
  timeSeries: TimeSeries,
  initialHeight: number,
): SimulationMeasurement[] => {
  const { snapshots } = timeSeries;

  const maxHeight = extractMaximumHeightFromSimulation(snapshots);
  const maxRange = extractMaximumRangeFromSimulation(snapshots, initialHeight, timeSeries.events);
  const flightTime = extractFlightTimeFromSimulation(snapshots, initialHeight, timeSeries.events);
  const maxVelocity = extractMaximumVelocityFromSimulation(snapshots);

  return [
    {
      id: "maximum_height",
      label: "Maximum Height",
      unit: "m",
      value: maxHeight?.value ?? 0,
      occurredAt: maxHeight?.occurredAt,
      snapshotIndex: maxHeight?.snapshotIndex,
    },
    {
      id: "maximum_range",
      label: "Maximum Range",
      unit: "m",
      value: maxRange?.value ?? 0,
      snapshotIndex: maxRange?.snapshotIndex,
    },
    {
      id: "flight_time",
      label: "Flight Time",
      unit: "s",
      value: flightTime?.value ?? 0,
      occurredAt: flightTime?.occurredAt,
      snapshotIndex: flightTime?.snapshotIndex,
    },
    {
      id: "maximum_velocity",
      label: "Maximum Velocity",
      unit: "m/s",
      value: maxVelocity?.value ?? 0,
      occurredAt: maxVelocity?.occurredAt,
      snapshotIndex: maxVelocity?.snapshotIndex,
    },
  ];
};

/**
 * Generic simulation measurement extractor for any of the 25 experiments.
 */
export function extractGenericMeasurementsFromSimulation(
  experimentId: string,
  timeSeries: TimeSeries,
  config: Record<string, unknown>,
): GenericMeasurementResult[] {
  const analytical = calculateAnalyticalResults(experimentId, config);
  const snapshots = timeSeries.snapshots;

  if (snapshots.length === 0) {
    return analytical.map((item) => ({
      id: item.id,
      label: item.label,
      value: item.value,
      unit: item.unit,
    }));
  }

  const initialHeight = (config.initialHeight as number) ?? 0;
  const maxHeight = extractMaximumHeightFromSimulation(snapshots);
  const maxRange = extractMaximumRangeFromSimulation(snapshots, initialHeight, timeSeries.events);
  const flightTime = extractFlightTimeFromSimulation(snapshots, initialHeight, timeSeries.events);
  const maxVelocity = extractMaximumVelocityFromSimulation(snapshots);
  const maxAccel = extractMaximumAccelerationFromSimulation(snapshots);
  const lastSnapshot = snapshots[snapshots.length - 1];

  return analytical.map((item) => {
    let simValue: number | undefined;
    let occurredAt = lastSnapshot.time;
    let snapshotIndex = snapshots.length - 1;

    switch (item.id) {
      case "maximum_height":
      case "initialHeight":
        if (maxHeight) { simValue = maxHeight.value; occurredAt = maxHeight.occurredAt; snapshotIndex = maxHeight.snapshotIndex; }
        break;

      case "maximum_range":
      case "distance_traveled":
      case "displacement":
        if (maxRange && maxRange.value > 0) { simValue = maxRange.value; snapshotIndex = maxRange.snapshotIndex; }
        else { simValue = lastSnapshot.distance; }
        break;

      case "flight_time":
      case "time_to_bottom":
      case "fall_time":
        if (flightTime) { simValue = flightTime.value; occurredAt = flightTime.occurredAt; snapshotIndex = flightTime.snapshotIndex; }
        break;

      case "maximum_velocity":
      case "impact_velocity":
      case "final_velocity":
      case "impact_speed":
        if (maxVelocity) { simValue = maxVelocity.value; occurredAt = maxVelocity.occurredAt; snapshotIndex = maxVelocity.snapshotIndex; }
        break;

      case "acceleration":
      case "centripetal_acceleration":
        if (maxAccel && maxAccel.value > 0) { simValue = maxAccel.value; }
        break;

      default:
        simValue = undefined;
        break;
    }

    return {
      id: item.id,
      label: item.label,
      value: simValue ?? Number.NaN,
      unit: item.unit,
      occurredAt,
      snapshotIndex,
    };
  });
}

/** Build reproducibility metadata */
export const createExperimentMetadataFromSimulation = (
  config: ProjectileMotionConfig,
  timeSeries: TimeSeries,
  run: { runId?: string; timestamp?: string; fixedTimeStep?: number; notes?: string } = {},
): ExperimentMetadata => ({
  ...(run.runId === undefined ? {} : { runId: run.runId }),
  ...(run.timestamp === undefined ? {} : { timestamp: run.timestamp }),
  configuration: { ...config },
  simulationInfo: {
    duration: timeSeries.duration,
    snapshotCount: timeSeries.sampleCount,
    ...(run.fixedTimeStep === undefined ? {} : { fixedTimeStep: run.fixedTimeStep }),
  },
  analyticalMeasurements: calculateProjectileMeasurements(config),
  ...(run.notes === undefined ? {} : { notes: run.notes }),
});

/**
 * Validate that simulation snapshots have required fields and are usable.
 */
export const isValidSimulationSnapshots = (
  snapshots: unknown,
): snapshots is readonly SimulationSnapshot[] => {
  if (!Array.isArray(snapshots)) return false;
  if (snapshots.length === 0) return false;

  return snapshots.every((snapshot) => {
    const s = snapshot as Record<string, unknown>;
    return (
      typeof s.time === "number" &&
      typeof s.height === "number" &&
      typeof s.distance === "number" &&
      typeof s.speed === "number" &&
      s.position && typeof s.position === "object" &&
      s.velocity && typeof s.velocity === "object" &&
      s.acceleration && typeof s.acceleration === "object"
    );
  });
};
