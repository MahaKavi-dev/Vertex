/** Default Rapier tick duration used by the browser sandbox. */
export const DEFAULT_FIXED_STEP_SECONDS = 1 / 60;

/** Converts variable render-frame durations into deterministic fixed physics ticks. */
export class FixedStepAccumulator {
  private accumulatedSeconds = 0;
  readonly fixedStepSeconds: number;
  readonly maxFrameDeltaSeconds: number;
  readonly maxSubsteps: number;

  constructor(
    fixedStepSeconds = DEFAULT_FIXED_STEP_SECONDS,
    maxFrameDeltaSeconds = 0.25,
    maxSubsteps = 15,
  ) {
    if (!Number.isFinite(fixedStepSeconds) || fixedStepSeconds <= 0) {
      throw new Error('fixedStepSeconds must be a finite positive number.');
    }
    if (!Number.isFinite(maxFrameDeltaSeconds) || maxFrameDeltaSeconds < fixedStepSeconds) {
      throw new Error('maxFrameDeltaSeconds must be finite and at least one fixed step.');
    }
    if (!Number.isInteger(maxSubsteps) || maxSubsteps < 1) {
      throw new Error('maxSubsteps must be a positive integer.');
    }
    this.fixedStepSeconds = fixedStepSeconds;
    this.maxFrameDeltaSeconds = maxFrameDeltaSeconds;
    this.maxSubsteps = maxSubsteps;
  }

  advance(frameDeltaSeconds: number): number {
    if (!Number.isFinite(frameDeltaSeconds) || frameDeltaSeconds <= 0) return 0;

    this.accumulatedSeconds = Math.min(
      this.accumulatedSeconds + Math.min(frameDeltaSeconds, this.maxFrameDeltaSeconds),
      this.maxFrameDeltaSeconds,
    );

    let steps = 0;
    while (this.accumulatedSeconds + Number.EPSILON >= this.fixedStepSeconds && steps < this.maxSubsteps) {
      this.accumulatedSeconds = Math.max(0, this.accumulatedSeconds - this.fixedStepSeconds);
      steps += 1;
    }
    return steps;
  }

  reset(): void {
    this.accumulatedSeconds = 0;
  }
}
