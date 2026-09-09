import type { SimulationSnapshot, TimeSeries, SimulationMeasurement, SimulationEvent } from "../types/timeSeries";
import type { ExperimentMetadata } from "../types/comparison";
import type { ProjectileMotionConfig } from "../types/experiment";
import { calculateProjectileMeasurements } from "./projectileMotion";

/**
 * M3 Simulation Analysis Module
 *
 * Extracts measurements from actual M2 simulation snapshots.
 * Complements analytical calculations by analyzing real physics simulation data.
 *
 * **Data Flow:**
 * 1. M2 generates sequence of PhysicsObjectState snapshots
 * 2. M3 converts to SimulationSnapshot format (with time, position, velocity, acceleration)
 * 3. M3 analyzes snapshot sequence to extract measurements
 * 4. M3 compares with analytical results
 * 5. M3/M4 stores comparison in ExperimentResult
 */

/**
 * Extract maximum height from simulation snapshots.
 * Finds the peak Y coordinate (height) during the trajectory.
 *
 * @param snapshots - Chronologically ordered snapshots from simulation
 * @returns Object with value (in meters) and time/index when peak occurred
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
 * Finds the largest X coordinate (horizontal distance) during the trajectory.
 * Assumes projectile lands when Y ≤ initialHeight (approximately).
 *
 * @param snapshots - Chronologically ordered snapshots from simulation
 * @param initialHeight - Starting height for comparison
 * @returns Object with value (in meters) and index when max range occurred
 */
export const extractMaximumRangeFromSimulation = (
  snapshots: readonly SimulationSnapshot[],
  initialHeight: number,
): { value: number; snapshotIndex: number } | undefined => {
  if (snapshots.length === 0) return undefined;

  let maxRange = 0;
  let rangeIndex = 0;

  // Find maximum distance before/at landing
  for (let i = 0; i < snapshots.length; i++) {
    const snapshot = snapshots[i];
    // Distance should increase until landing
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
 * Determines when the projectile lands by detecting height return to initial level.
 * Tolerance of ±0.1m allows for small floating-point variations.
 *
 * @param snapshots - Chronologically ordered snapshots from simulation
 * @param initialHeight - Starting height for comparison
 * @returns Object with flight time in seconds or undefined if projectile hasn't landed
 */
export const extractFlightTimeFromSimulation = (
  snapshots: readonly SimulationSnapshot[],
  initialHeight: number,
  events: readonly SimulationEvent[] = [],
): { value: number; occurredAt: number; snapshotIndex: number } | undefined => {
  if (snapshots.length === 0) return undefined;

  // A landing event is emitted by M2's projectile scenario at ground impact.
  // It is authoritative over sampled heights, which can miss the impact tick.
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

  // Start searching after first snapshot (need motion to detect landing)
  for (let i = 1; i < snapshots.length; i++) {
    const snapshot = snapshots[i];
    // Landing detected when height drops to or below initial height
    if (snapshot.height <= initialHeight + 0.1 && snapshot.height >= initialHeight - 0.1) {
      return {
        value: snapshot.time,
        occurredAt: snapshot.time,
        snapshotIndex: i,
      };
    }
  }

  // If we never detect landing, use final snapshot time (ongoing simulation)
  const lastSnapshot = snapshots[snapshots.length - 1];
  return {
    value: lastSnapshot.time,
    occurredAt: lastSnapshot.time,
    snapshotIndex: snapshots.length - 1,
  };
};

/**
 * Extract maximum velocity from simulation snapshots.
 * Finds the peak speed magnitude during the trajectory.
 * Speed = √(vx² + vy² + vz²)
 *
 * @param snapshots - Chronologically ordered snapshots from simulation
 * @returns Object with value (in m/s), time when peak occurred, and snapshot index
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
 * Analyze a complete time-series to extract all four measurements.
 * Returns measurements in the standard format for M4 storage.
 *
 * @param timeSeries - Complete time-series data from M2 simulation
 * @param initialHeight - Starting height of projectile
 * @returns Array of four measurements extracted from simulation
 */
export const extractMeasurementsFromSimulation = (
  timeSeries: TimeSeries,
  initialHeight: number,
): SimulationMeasurement[] => {
  const { snapshots } = timeSeries;

  const maxHeight = extractMaximumHeightFromSimulation(snapshots);
  const maxRange = extractMaximumRangeFromSimulation(snapshots, initialHeight);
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

/** Build reproducibility metadata only from supplied run data; no IDs or timestamps are invented. */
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
 * Returns true if snapshots are valid for analysis.
 *
 * @param snapshots - Snapshots to validate
 * @returns true if valid, false otherwise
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
