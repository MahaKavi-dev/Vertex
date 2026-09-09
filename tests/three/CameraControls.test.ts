import { describe, expect, it } from 'vitest';
import { useUIStore } from '../../src/stores/uiStore';
import {
  DEFAULT_CAMERA_POSITION,
  DEFAULT_CAMERA_TARGET,
} from '../../src/three/constants/camera';

describe('3D Camera Controls & Reset View Behavior', () => {
  it('1. Initializes default camera position and target values', () => {
    expect(DEFAULT_CAMERA_POSITION).toEqual([7, 4.5, 7]);
    expect(DEFAULT_CAMERA_TARGET).toEqual([3.5, 1, 0]);
  });

  it('2. Invoking resetCameraView increments cameraResetKey', () => {
    const initialKey = useUIStore.getState().cameraResetKey;
    useUIStore.getState().resetCameraView();
    expect(useUIStore.getState().cameraResetKey).toBe(initialKey + 1);
  });

  it('3. Invoking resetCameraView does NOT modify physics or simulation state', () => {
    // Setup active simulation state
    useUIStore.setState({
      simulationRunning: true,
      simulationCompleted: false,
      simulationTime: 1.25,
      simulationSnapshots: [
        {
          time: 0,
          position: { x: 0, y: 0, z: 0 },
          velocity: { x: 10, y: 10, z: 0 },
          speed: 14.14,
        },
      ],
      simulationMeasurements: [
        { label: 'Maximum Height', value: 5.1, unit: 'm' },
      ],
      projectileConfig: {
        mass: 2,
        initialVelocity: 20,
        launchAngle: 45,
        gravity: 9.81,
        initialHeight: 0,
        airResistance: 0,
      },
    });

    const resetKeyBefore = useUIStore.getState().resetKey;
    const replayKeyBefore = useUIStore.getState().replayKey;
    const snapshotsBefore = [...useUIStore.getState().simulationSnapshots];
    const measurementsBefore = [...useUIStore.getState().simulationMeasurements];

    // Reset Camera
    useUIStore.getState().resetCameraView();

    // Verify simulation state remains completely unchanged
    expect(useUIStore.getState().simulationRunning).toBe(true);
    expect(useUIStore.getState().simulationTime).toBe(1.25);
    expect(useUIStore.getState().simulationSnapshots).toEqual(snapshotsBefore);
    expect(useUIStore.getState().simulationMeasurements).toEqual(measurementsBefore);
    expect(useUIStore.getState().resetKey).toBe(resetKeyBefore);
    expect(useUIStore.getState().replayKey).toBe(replayKeyBefore);
  });
});
