import type { SimulationSnapshot } from "../../modules/physics/types/timeSeries";

export const SCALE = 0.08;
export const GROUND_Y = 0.3;

/**
 * Finds the snapshot corresponding to the maximum height.
 * Uses the measured targetHeight if available to find the closest snapshot,
 * or falls back to the snapshot with highest position.y.
 */
export function findMaxHeightSnapshot(
  snapshots: SimulationSnapshot[],
  targetHeight?: number
): SimulationSnapshot | null {
  if (!snapshots || snapshots.length === 0) return null;

  if (targetHeight !== undefined && !isNaN(targetHeight)) {
    let closest = snapshots[0];
    let minDiff = Math.abs(closest.position.y - targetHeight);

    for (let i = 1; i < snapshots.length; i++) {
      const diff = Math.abs(snapshots[i].position.y - targetHeight);
      if (diff < minDiff) {
        minDiff = diff;
        closest = snapshots[i];
      }
    }
    return closest;
  }

  return snapshots.reduce((max, s) => (s.position.y > max.position.y ? s : max), snapshots[0]);
}

/**
 * Finds the snapshot corresponding to the landing range endpoint.
 * Uses the measured targetRange if available to find the closest snapshot,
 * or falls back to the final snapshot.
 */
export function findLandingSnapshot(
  snapshots: SimulationSnapshot[],
  targetRange?: number
): SimulationSnapshot | null {
  if (!snapshots || snapshots.length === 0) return null;

  if (targetRange !== undefined && !isNaN(targetRange)) {
    let closest = snapshots[snapshots.length - 1];
    let minDiff = Math.abs(closest.position.x - targetRange);

    for (let i = 0; i < snapshots.length; i++) {
      const diff = Math.abs(snapshots[i].position.x - targetRange);
      if (diff < minDiff) {
        minDiff = diff;
        closest = snapshots[i];
      }
    }
    return closest;
  }

  return snapshots[snapshots.length - 1];
}
