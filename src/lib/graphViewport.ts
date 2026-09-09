export interface ViewportDomain {
  min: number;
  max: number;
}

/**
 * Calculates full time domain from simulation snapshots.
 */
export function getFullDomain(snapshots: Array<{ time: number }>): ViewportDomain {
  if (!snapshots || snapshots.length === 0) {
    return { min: 0, max: 0 };
  }
  const fullMin = Number(snapshots[0].time.toFixed(3));
  const lastTime = snapshots[snapshots.length - 1].time;
  const fullMax = Number(Math.max(fullMin + 0.1, lastTime).toFixed(3));
  return { min: fullMin, max: fullMax };
}

/**
 * Reduces visible time range around domain center.
 */
export function zoomIn(
  currentDomain: ViewportDomain,
  fullDomain: ViewportDomain,
  factor = 0.75
): ViewportDomain {
  const currentWindow = currentDomain.max - currentDomain.min;
  const minWindow = 0.2; // Minimum visible window in seconds
  const newWindow = Math.max(minWindow, currentWindow * factor);
  const center = (currentDomain.min + currentDomain.max) / 2;

  let newMin = center - newWindow / 2;
  let newMax = center + newWindow / 2;

  if (newMin < fullDomain.min) {
    newMin = fullDomain.min;
    newMax = Math.min(fullDomain.max, newMin + newWindow);
  }
  if (newMax > fullDomain.max) {
    newMax = fullDomain.max;
    newMin = Math.max(fullDomain.min, newMax - newWindow);
  }

  return {
    min: Number(Math.max(fullDomain.min, newMin).toFixed(3)),
    max: Number(Math.min(fullDomain.max, newMax).toFixed(3)),
  };
}

/**
 * Expands visible time range around domain center.
 */
export function zoomOut(
  currentDomain: ViewportDomain,
  fullDomain: ViewportDomain,
  factor = 1.333
): ViewportDomain {
  const currentWindow = currentDomain.max - currentDomain.min;
  const fullWindow = fullDomain.max - fullDomain.min;
  const newWindow = currentWindow * factor;

  if (newWindow >= fullWindow) {
    return { min: fullDomain.min, max: fullDomain.max };
  }

  const center = (currentDomain.min + currentDomain.max) / 2;
  let newMin = center - newWindow / 2;
  let newMax = center + newWindow / 2;

  if (newMin < fullDomain.min) {
    newMin = fullDomain.min;
    newMax = Math.min(fullDomain.max, newMin + newWindow);
  }
  if (newMax > fullDomain.max) {
    newMax = fullDomain.max;
    newMin = Math.max(fullDomain.min, newMax - newWindow);
  }

  return {
    min: Number(Math.max(fullDomain.min, newMin).toFixed(3)),
    max: Number(Math.min(fullDomain.max, newMax).toFixed(3)),
  };
}

/**
 * Shifts visible time range left without changing window size.
 */
export function panLeft(
  currentDomain: ViewportDomain,
  fullDomain: ViewportDomain,
  shiftFraction = 0.25
): ViewportDomain {
  const windowSize = currentDomain.max - currentDomain.min;
  const shift = windowSize * shiftFraction;

  let newMin = Math.max(fullDomain.min, currentDomain.min - shift);
  let newMax = newMin + windowSize;

  if (newMax > fullDomain.max) {
    newMax = fullDomain.max;
    newMin = Math.max(fullDomain.min, newMax - windowSize);
  }

  return {
    min: Number(newMin.toFixed(3)),
    max: Number(newMax.toFixed(3)),
  };
}

/**
 * Shifts visible time range right without changing window size.
 */
export function panRight(
  currentDomain: ViewportDomain,
  fullDomain: ViewportDomain,
  shiftFraction = 0.25
): ViewportDomain {
  const windowSize = currentDomain.max - currentDomain.min;
  const shift = windowSize * shiftFraction;

  let newMax = Math.min(fullDomain.max, currentDomain.max + shift);
  let newMin = newMax - windowSize;

  if (newMin < fullDomain.min) {
    newMin = fullDomain.min;
    newMax = Math.min(fullDomain.max, newMin + windowSize);
  }

  return {
    min: Number(newMin.toFixed(3)),
    max: Number(newMax.toFixed(3)),
  };
}
