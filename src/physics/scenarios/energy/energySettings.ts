import { readNonNegativeNumber, readPositiveNumber } from '../numerical/numericalSettings';

const STEPS_PER_SECOND = 240;
const FRAME_RATE = 60;

export function fixedStepForDuration(duration: number): number {
  const maximumStep = Number.isFinite(duration) && duration > 0
    ? Math.min(1 / STEPS_PER_SECOND, duration * 0.005)
    : 1 / STEPS_PER_SECOND;
  const stepsPerFrame = Math.max(1, Math.ceil(1 / (FRAME_RATE * maximumStep)));
  return 1 / (FRAME_RATE * stepsPerFrame);
}

export function workDoneSettings(config: Record<string, unknown>) {
  const force = readNonNegativeNumber(config, 'force', 100);
  const distance = readNonNegativeNumber(config, 'distance', 10);
  const angleDegrees = readNonNegativeNumber(config, 'angle', 0);
  if (angleDegrees > 90) throw new Error('angle must be between zero and 90 degrees.');
  return {
    force,
    distance,
    angleDegrees,
    mass: readPositiveNumber(config, 'mass', 2),
  };
}

export function energyFallSettings(config: Record<string, unknown>) {
  return {
    mass: readPositiveNumber(config, 'mass', 3),
    height: readPositiveNumber(config, 'initialHeight', 15),
    gravity: readPositiveNumber(config, 'gravity', 9.81),
  };
}

export function springSettings(config: Record<string, unknown>) {
  return {
    springConstant: readPositiveNumber(config, 'springConstant', 200),
    displacement: readPositiveNumber(config, 'displacement', 0.5),
    mass: readPositiveNumber(config, 'mass', 2),
  };
}
