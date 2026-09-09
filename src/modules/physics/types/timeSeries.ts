import type { Vector3 } from "../../../physics/types";

/**
 * **M2 → M3 Time-Series Snapshot**
 *
 * Captures a single frame of simulation state from M2 (Rapier physics engine).
 * Time-series array of these snapshots enables measurement analysis.
 *
 * **Physics Meaning:**
 * - position: 3D coordinates in meters [x, y, z]
 * - velocity: Rate of position change in m/s [vx, vy, vz]
 * - acceleration: Rate of velocity change in m/s² [ax, ay, az]
 * - time: Elapsed simulation time in seconds
 * - height: experiment/reference height in metres. When the M2 projectile has
 *   a ball collider, this is its bottom height (center Y minus its radius).
 * - distance: X-coordinate (horizontal range) in meters
 */
export interface SimulationSnapshot {
  /** Simulation time in seconds */
  time: number;

  /** Object position in meters [x, y, z] */
  position: Vector3;

  /** Object velocity in m/s [vx, vy, vz] */
  velocity: Vector3;

  /** Object acceleration in m/s² [ax, ay, az] */
  acceleration: Vector3;

  /** Experiment/reference height above ground in metres (not necessarily center Y). */
  height: number;

  /** Horizontal distance traveled (X coordinate) in meters */
  distance: number;

  /** Speed magnitude in m/s */
  speed: number;
}

/**
 * **Event Marker in Time Series**
 *
 * Marks significant events during simulation (landing, collision, etc.)
 * Helps identify key measurement points.
 */
export interface SimulationEvent {
  /** Event type (e.g., "landing", "collision", "peak_height") */
  type: "landing" | "collision" | "peak_height";

  /** Time when event occurred in seconds */
  time: number;

  /** Optional data associated with the event */
  data?: Record<string, unknown>;
}

/** How raw M2 positions should be interpreted when converted for M3. */
export interface SimulationHeightReference {
  /**
   * Ball-collider radius in metres. Omit only when M2 position.y is already
   * the experiment/reference height; otherwise M3 subtracts it from center Y.
   */
  colliderRadius?: number;
}

/**
 * **Complete Time-Series Analysis Data**
 *
 * Contains the full sequence of snapshots from M2 simulation.
 * Ready for M3 measurement extraction and analysis.
 *
 * **Usage:**
 * 1. M2 simulation runs and generates snapshots
 * 2. M3 receives TimeSeries with snapshots array
 * 3. M3 analyzes to extract measurements
 * 4. M3 compares with analytical results
 */
export interface TimeSeries {
  /** Array of snapshots in chronological order */
  snapshots: SimulationSnapshot[];

  /** Significant events during the run */
  events: SimulationEvent[];

  /** Start time of simulation */
  startTime: number;

  /** End time of simulation */
  endTime: number;

  /** Total simulation duration */
  duration: number;

  /** Number of snapshots captured */
  sampleCount: number;
}

/**
 * **Measurement Extracted from Simulation**
 *
 * Extends analytical MeasurementResult with simulation-derived source data.
 */
export interface SimulationMeasurement {
  /** Standard measurement ID */
  id: "maximum_height" | "maximum_range" | "flight_time" | "maximum_velocity";

  /** Human-readable label */
  label: string;

  /** SI unit */
  unit: string;

  /** Value extracted from simulation */
  value: number;

  /** Optional: Time when this measurement occurred (e.g., landing time for flight_time) */
  occurredAt?: number;

  /** Optional: Which snapshot index provided this measurement */
  snapshotIndex?: number;
}
