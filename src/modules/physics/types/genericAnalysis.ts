/**
 * Generic Measurement Analyzer (Day 5 Stretch Task)
 *
 * Reusable measurement extraction logic that works for any experiment type.
 * Decoupled from projectile-motion-specific assumptions.
 *
 * **Design Principle:**
 * - Experiments define their own measurements via MeasurementDefinition[]
 * - This module provides analysis functions experiments can use
 * - No hard-coding of projectile motion logic
 * - Experiments call the analysis functions they need
 */

import type { SimulationSnapshot } from "./timeSeries";
import type { GenericMeasurementResult } from "./genericExperiment";

/**
 * Analysis Results from Time-Series Data
 * Generic structure for any measurement extraction
 */
export interface AnalysisResult<TId extends string = string> {
  measurementId: TId;
  value: number;
  occurredAt?: number;
  snapshotIndex?: number;
}

/**
 * **Generic Analysis Functions**
 *
 * Experiments can use these to extract common measurement types
 * without reimplementing the logic.
 */

/**
 * Find the maximum value of a property across all snapshots.
 * Useful for: maximum height, maximum velocity, maximum distance, etc.
 *
 * @param snapshots - Time-series snapshots to analyze
 * @param accessor - Function to extract the value to analyze from each snapshot
 * @param measurementId - ID of the measurement being extracted
 * @returns Maximum value with time/index metadata
 */
export function findMaximumInTimeSeries<TId extends string>(
  snapshots: readonly SimulationSnapshot[],
  accessor: (snapshot: SimulationSnapshot) => number,
  measurementId: TId,
): AnalysisResult<TId> | undefined {
  if (snapshots.length === 0) return undefined;

  let maxValue = accessor(snapshots[0]);
  let maxIndex = 0;
  let maxTime = snapshots[0].time;

  for (let i = 1; i < snapshots.length; i++) {
    const value = accessor(snapshots[i]);
    if (value > maxValue) {
      maxValue = value;
      maxIndex = i;
      maxTime = snapshots[i].time;
    }
  }

  return {
    measurementId,
    value: maxValue,
    occurredAt: maxTime,
    snapshotIndex: maxIndex,
  };
}

/**
 * Find the minimum value of a property across all snapshots.
 * Useful for measurements that have a minimum (e.g., minimum velocity after impact).
 *
 * @param snapshots - Time-series snapshots to analyze
 * @param accessor - Function to extract the value to analyze from each snapshot
 * @param measurementId - ID of the measurement being extracted
 * @returns Minimum value with time/index metadata
 */
export function findMinimumInTimeSeries<TId extends string>(
  snapshots: readonly SimulationSnapshot[],
  accessor: (snapshot: SimulationSnapshot) => number,
  measurementId: TId,
): AnalysisResult<TId> | undefined {
  if (snapshots.length === 0) return undefined;

  let minValue = accessor(snapshots[0]);
  let minIndex = 0;
  let minTime = snapshots[0].time;

  for (let i = 1; i < snapshots.length; i++) {
    const value = accessor(snapshots[i]);
    if (value < minValue) {
      minValue = value;
      minIndex = i;
      minTime = snapshots[i].time;
    }
  }

  return {
    measurementId,
    value: minValue,
    occurredAt: minTime,
    snapshotIndex: minIndex,
  };
}

/**
 * Find when a property crosses a threshold (e.g., lands at initial height).
 * Useful for detecting events: landing, collision, peak detection.
 *
 * @param snapshots - Time-series snapshots to analyze
 * @param accessor - Function to extract the value to check from each snapshot
 * @param threshold - Target value to detect
 * @param measurementId - ID of the measurement being extracted
 * @param tolerance - Tolerance for threshold detection (default 0.01)
 * @returns When threshold was crossed, or last snapshot if never reached
 */
export function findThresholdCrossing<TId extends string>(
  snapshots: readonly SimulationSnapshot[],
  accessor: (snapshot: SimulationSnapshot) => number,
  threshold: number,
  measurementId: TId,
  tolerance: number = 0.01,
): AnalysisResult<TId> | undefined {
  if (snapshots.length === 0) return undefined;

  // Search for threshold crossing (within tolerance)
  for (let i = 1; i < snapshots.length; i++) {
    const value = accessor(snapshots[i]);
    const absDeviation = Math.abs(value - threshold);

    if (absDeviation <= tolerance) {
      return {
        measurementId,
        value: snapshots[i].time,
        occurredAt: snapshots[i].time,
        snapshotIndex: i,
      };
    }
  }

  // If never crosses, use final snapshot
  const lastSnapshot = snapshots[snapshots.length - 1];
  return {
    measurementId,
    value: lastSnapshot.time,
    occurredAt: lastSnapshot.time,
    snapshotIndex: snapshots.length - 1,
  };
}

/**
 * Compute a derived value from snapshots (e.g., distance traveled, total energy).
 * Useful for measurements that require calculation across snapshots.
 *
 * @param snapshots - Time-series snapshots to analyze
 * @param calculator - Function to compute the measurement from all snapshots
 * @param measurementId - ID of the measurement being extracted
 * @returns Computed measurement value
 */
export function computeFromTimeSeries<TId extends string>(
  snapshots: readonly SimulationSnapshot[],
  calculator: (snapshots: readonly SimulationSnapshot[]) => number,
  measurementId: TId,
): AnalysisResult<TId> | undefined {
  if (snapshots.length === 0) return undefined;

  const value = calculator(snapshots);

  return {
    measurementId,
    value,
    occurredAt: snapshots[snapshots.length - 1].time,
    snapshotIndex: snapshots.length - 1,
  };
}

/**
 * Convert analysis results to GenericMeasurementResult format.
 * Bridges from analysis functions to result storage.
 *
 * @param analysisResults - Analysis results to convert
 * @param definitionMap - Map of measurement ID to definition for labels/units
 * @returns Formatted measurement results ready for storage
 */
export function formatAnalysisResults<TId extends string>(
  analysisResults: (AnalysisResult<TId> | undefined)[],
  definitionMap: Map<TId, { label: string; unit: string }>,
): GenericMeasurementResult<TId>[] {
  return analysisResults
    .filter((r) => r !== undefined)
    .map((result) => {
      const definition = definitionMap.get(result!.measurementId);
      return {
        id: result!.measurementId,
        label: definition?.label ?? result!.measurementId,
        unit: definition?.unit ?? "?",
        value: result!.value,
        occurredAt: result!.occurredAt,
        snapshotIndex: result!.snapshotIndex,
      };
    });
}
