import { describe, expect, it } from 'vitest';
import {
  findMaxHeightSnapshot,
  findLandingSnapshot,
  SCALE,
  GROUND_Y,
} from '../../src/three/utils/measurementMapping';
import { useUIStore } from '../../src/stores/uiStore';
import type { SimulationSnapshot } from '../../src/modules/physics/types/timeSeries';

describe('MeasurementMarkers Trajectory Mapping & Lifecycle', () => {
  const sampleSnapshots: SimulationSnapshot[] = [
    {
      time: 0,
      position: { x: 0, y: 0, z: 0 },
      velocity: { x: 14.14, y: 14.14, z: 0 },
      speed: 20,
    },
    {
      time: 0.72,
      position: { x: 10.18, y: 7.64, z: 0 },
      velocity: { x: 14.14, y: 7.07, z: 0 },
      speed: 15.81,
    },
    {
      time: 1.44,
      position: { x: 20.36, y: 10.19, z: 0 }, // Peak height
      velocity: { x: 14.14, y: 0, z: 0 },
      speed: 14.14,
    },
    {
      time: 2.16,
      position: { x: 30.54, y: 7.64, z: 0 },
      velocity: { x: 14.14, y: -7.07, z: 0 },
      speed: 15.81,
    },
    {
      time: 2.88,
      position: { x: 40.72, y: 0.01, z: 0 }, // Landing endpoint
      velocity: { x: 14.14, y: -14.14, z: 0 },
      speed: 20,
    },
  ];

  it('1. Returns null when snapshots array is empty or undefined', () => {
    expect(findMaxHeightSnapshot([])).toBeNull();
    expect(findLandingSnapshot([])).toBeNull();
    expect(findMaxHeightSnapshot(null as unknown as SimulationSnapshot[])).toBeNull();
    expect(findLandingSnapshot(null as unknown as SimulationSnapshot[])).toBeNull();
  });

  it('2. Maximum height marker uses actual simulation data to find peak snapshot', () => {
    const peakSnapshot = findMaxHeightSnapshot(sampleSnapshots, 10.19);
    expect(peakSnapshot).not.toBeNull();
    expect(peakSnapshot?.position.y).toBeCloseTo(10.19, 2);
    expect(peakSnapshot?.position.x).toBeCloseTo(20.36, 2);

    // Verify 3D coordinate calculation matching Trajectory.tsx
    const x3D = peakSnapshot!.position.x * SCALE;
    const y3D = GROUND_Y + peakSnapshot!.position.y * SCALE;
    expect(x3D).toBeCloseTo(20.36 * 0.08, 4);
    expect(y3D).toBeCloseTo(0.3 + 10.19 * 0.08, 4);
  });

  it('3. Range marker uses actual landing endpoint simulation data', () => {
    const landingSnapshot = findLandingSnapshot(sampleSnapshots, 40.77);
    expect(landingSnapshot).not.toBeNull();
    expect(landingSnapshot?.position.x).toBeCloseTo(40.72, 2);

    const x3D = landingSnapshot!.position.x * SCALE;
    expect(x3D).toBeCloseTo(40.72 * 0.08, 4);
  });

  it('4. Missing target measurement does not crash and falls back gracefully', () => {
    expect(() => findMaxHeightSnapshot(sampleSnapshots, undefined)).not.toThrow();
    expect(() => findLandingSnapshot(sampleSnapshots, undefined)).not.toThrow();

    const fallbackPeak = findMaxHeightSnapshot(sampleSnapshots);
    expect(fallbackPeak?.position.y).toBe(10.19);

    const fallbackLanding = findLandingSnapshot(sampleSnapshots);
    expect(fallbackLanding?.position.x).toBe(40.72);
  });

  it('5. Reset clears marker source state in Zustand store', () => {
    useUIStore.setState({
      simulationSnapshots: sampleSnapshots,
      simulationMeasurements: [
        { label: 'Maximum Height', value: 10.19, unit: 'm' },
        { label: 'Maximum Range', value: 40.77, unit: 'm' },
      ],
    });

    expect(useUIStore.getState().simulationSnapshots.length).toBe(5);

    // Reset simulation
    useUIStore.getState().resetSimulation();

    // Verify snapshots and measurements are cleared
    expect(useUIStore.getState().simulationSnapshots.length).toBe(0);
    expect(useUIStore.getState().simulationMeasurements.length).toBe(0);
    expect(findMaxHeightSnapshot(useUIStore.getState().simulationSnapshots)).toBeNull();
  });

  it('6. New run replaces old marker data', () => {
    const newSnapshots: SimulationSnapshot[] = [
      {
        time: 0,
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 10, y: 10, z: 0 },
        speed: 14.14,
      },
      {
        time: 1.0,
        position: { x: 10, y: 5, z: 0 }, // New peak
        velocity: { x: 10, y: 0, z: 0 },
        speed: 10,
      },
      {
        time: 2.0,
        position: { x: 20, y: 0, z: 0 }, // New landing
        velocity: { x: 10, y: -10, z: 0 },
        speed: 14.14,
      },
    ];

    useUIStore.setState({
      simulationSnapshots: newSnapshots,
      simulationMeasurements: [
        { label: 'Maximum Height', value: 5.0, unit: 'm' },
        { label: 'Maximum Range', value: 20.0, unit: 'm' },
      ],
    });

    const newPeak = findMaxHeightSnapshot(useUIStore.getState().simulationSnapshots, 5.0);
    const newLanding = findLandingSnapshot(useUIStore.getState().simulationSnapshots, 20.0);

    expect(newPeak?.position.y).toBe(5);
    expect(newLanding?.position.x).toBe(20);
  });
});
