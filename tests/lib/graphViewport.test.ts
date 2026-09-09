import { describe, expect, it } from 'vitest';
import {
  getFullDomain,
  zoomIn,
  zoomOut,
  panLeft,
  panRight,
  type ViewportDomain,
} from '../../src/lib/graphViewport';

describe('graphViewport Utility Module', () => {
  const sampleSnapshots = [
    { time: 0 },
    { time: 1.0 },
    { time: 2.0 },
    { time: 3.0 },
    { time: 4.0 },
  ];

  it('1. Calculates full-range domain correctly', () => {
    const full = getFullDomain(sampleSnapshots);
    expect(full).toEqual({ min: 0, max: 4.0 });
  });

  it('2. Zoom in reduces time window around domain center', () => {
    const full = getFullDomain(sampleSnapshots); // { min: 0, max: 4 }
    const zoomed = zoomIn(full, full, 0.5); // Window size 2.0, center 2.0

    expect(zoomed.min).toBe(1.0);
    expect(zoomed.max).toBe(3.0);
    expect(zoomed.max - zoomed.min).toBeLessThan(full.max - full.min);
  });

  it('3. Zoom out expands time window up to full domain limit', () => {
    const full = getFullDomain(sampleSnapshots); // { min: 0, max: 4 }
    const current: ViewportDomain = { min: 1.0, max: 3.0 }; // window = 2.0
    const zoomedOut = zoomOut(current, full, 1.5); // window = 3.0, center 2.0

    expect(zoomedOut.min).toBe(0.5);
    expect(zoomedOut.max).toBe(3.5);

    // Zooming out beyond full range resets to full domain
    const maxZoomedOut = zoomOut(zoomedOut, full, 2.0);
    expect(maxZoomedOut).toEqual(full);
  });

  it('4. Reset returns to full domain', () => {
    const full = getFullDomain(sampleSnapshots);
    const custom: ViewportDomain = { min: 1.5, max: 2.5 };
    const reset = getFullDomain(sampleSnapshots);

    expect(reset).toEqual(full);
    expect(reset).not.toEqual(custom);
  });

  it('5. Pan left shifts visible domain left without changing window size', () => {
    const full = getFullDomain(sampleSnapshots); // [0, 4]
    const current: ViewportDomain = { min: 2.0, max: 3.0 }; // window = 1.0
    const panned = panLeft(current, full, 0.5); // shift 0.5 left

    expect(panned.min).toBe(1.5);
    expect(panned.max).toBe(2.5);
    expect(panned.max - panned.min).toBe(1.0);
  });

  it('6. Pan right shifts visible domain right without changing window size', () => {
    const full = getFullDomain(sampleSnapshots); // [0, 4]
    const current: ViewportDomain = { min: 1.0, max: 2.0 }; // window = 1.0
    const panned = panRight(current, full, 0.5); // shift 0.5 right

    expect(panned.min).toBe(1.5);
    expect(panned.max).toBe(2.5);
    expect(panned.max - panned.min).toBe(1.0);
  });

  it('7. Bounds prevent going outside available simulation data', () => {
    const full = getFullDomain(sampleSnapshots); // [0, 4]
    const nearLeft: ViewportDomain = { min: 0.1, max: 1.1 };
    const pannedFarLeft = panLeft(nearLeft, full, 1.0);

    expect(pannedFarLeft.min).toBe(0);
    expect(pannedFarLeft.max).toBe(1.0);

    const nearRight: ViewportDomain = { min: 2.9, max: 3.9 };
    const pannedFarRight = panRight(nearRight, full, 1.0);

    expect(pannedFarRight.min).toBe(3.0);
    expect(pannedFarRight.max).toBe(4.0);
  });

  it('8. Handles very small datasets gracefully', () => {
    const smallSnapshots = [{ time: 0 }, { time: 0.05 }];
    const full = getFullDomain(smallSnapshots);

    expect(full.min).toBe(0);
    expect(full.max).toBeGreaterThan(0);
    expect(() => zoomIn(full, full)).not.toThrow();
    expect(() => zoomOut(full, full)).not.toThrow();
  });

  it('9. Handles empty datasets without crashing', () => {
    const emptyDomain = getFullDomain([]);

    expect(emptyDomain).toEqual({ min: 0, max: 0 });
    expect(() => zoomIn(emptyDomain, emptyDomain)).not.toThrow();
    expect(() => zoomOut(emptyDomain, emptyDomain)).not.toThrow();
    expect(() => panLeft(emptyDomain, emptyDomain)).not.toThrow();
    expect(() => panRight(emptyDomain, emptyDomain)).not.toThrow();
  });
});
