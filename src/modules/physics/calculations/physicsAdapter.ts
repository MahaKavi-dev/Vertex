import type { PhysicsObjectState, Vector3 } from "../../../physics/types";
import type { SimulationSnapshot, TimeSeries } from "../types/timeSeries";

/**
 * Convert M2 PhysicsObjectState to M3 SimulationSnapshot.
 *
 * **M2 → M3 Conversion:**
 * - M2 provides: position (Vector3), velocity (Vector3), acceleration (Vector3), simulationTime
 * - M3 extracts: height (Y), distance (X), speed magnitude
 * - M3 enriches: adds derived fields for analysis
 *
 * **Coordinate System:**
 * - X: horizontal range (forward direction)
 * - Y: height (vertical, up is positive)
 * - Z: lateral (usually 0 for 2D projectile)
 *
 * @param state - Physics object state from M2 Rapier
 * @param _initialHeight - Starting height for relative height calculation (reserved for future use)
 * @returns SimulationSnapshot ready for M3 analysis
 */
export const convertPhysicsStateToSnapshot = (
  state: PhysicsObjectState,
  _initialHeight: number = 0,
): SimulationSnapshot => {
  void _initialHeight;
  const { position, velocity, acceleration, simulationTime } = state;

  // Calculate speed magnitude: √(vx² + vy² + vz²)
  const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2);

  return {
    time: simulationTime,
    position,
    velocity,
    acceleration,
    height: position.y,
    distance: Math.abs(position.x), // Horizontal range (absolute value)
    speed,
  };
};

/**
 * Convert array of M2 PhysicsObjectState to M3 TimeSeries.
 *
 * @param states - Array of physics states from M2 simulation (in chronological order)
 * @param initialHeight - Starting height of projectile
 * @returns TimeSeries ready for M3 measurement analysis
 */
export const convertPhysicsStatesToTimeSeries = (
  states: readonly PhysicsObjectState[],
  initialHeight: number = 0,
): TimeSeries => {
  if (states.length === 0) {
    return {
      snapshots: [],
      events: [],
      startTime: 0,
      endTime: 0,
      duration: 0,
      sampleCount: 0,
    };
  }

  const snapshots = states.map((state) => convertPhysicsStateToSnapshot(state, initialHeight));

  const startTime = snapshots[0].time;
  const endTime = snapshots[snapshots.length - 1].time;
  const duration = endTime - startTime;

  return {
    snapshots,
    events: [], // Events would be added separately if available
    startTime,
    endTime,
    duration,
    sampleCount: snapshots.length,
  };
};

/**
 * Validate that M2 physics object state is usable for M3 analysis.
 *
 * @param state - Object to validate
 * @returns true if valid PhysicsObjectState, false otherwise
 */
export const isValidPhysicsObjectState = (
  state: unknown,
): state is PhysicsObjectState => {
  if (typeof state !== "object" || state === null) return false;

  const s = state as Record<string, unknown>;

  return (
    typeof s.objectId === "string" &&
    typeof s.simulationTime === "number" &&
    typeof s.lifecycle === "string" &&
    isVector3(s.position) &&
    isVector3(s.velocity) &&
    isVector3(s.acceleration)
  );
};

/**
 * Check if object is a valid Vector3.
 */
function isVector3(obj: unknown): obj is Vector3 {
  if (typeof obj !== "object" || obj === null) return false;

  const v = obj as Record<string, unknown>;
  return (
    typeof v.x === "number" &&
    typeof v.y === "number" &&
    typeof v.z === "number" &&
    Number.isFinite(v.x) &&
    Number.isFinite(v.y) &&
    Number.isFinite(v.z)
  );
}

/**
 * Extract measurement analysis-friendly time-series from raw physics states.
 * Safe wrapper that validates input before conversion.
 *
 * @param states - Raw physics states (unvalidated)
 * @param initialHeight - Starting height
 * @returns TimeSeries or undefined if input is invalid
 */
export const createTimeSeriesFromPhysicsStates = (
  states: unknown,
  initialHeight: number = 0,
): TimeSeries | undefined => {
  if (!Array.isArray(states)) return undefined;

  const validStates = states.filter(isValidPhysicsObjectState);
  if (validStates.length === 0) return undefined;

  return convertPhysicsStatesToTimeSeries(validStates, initialHeight);
};
