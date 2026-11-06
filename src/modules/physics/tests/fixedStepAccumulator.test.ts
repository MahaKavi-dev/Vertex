import { describe, expect, it } from 'vitest';
import { FixedStepAccumulator } from '../calculations/fixedStepAccumulator';

describe('FixedStepAccumulator', () => {
  it('produces the same number of physics ticks at 30, 60 and 120 render FPS', () => {
    const frameRates = [30, 60, 120];
    const tickCounts = frameRates.map((fps) => {
      const accumulator = new FixedStepAccumulator();
      let ticks = 0;
      for (let frame = 0; frame < fps; frame += 1) ticks += accumulator.advance(1 / fps);
      return ticks;
    });

    expect(tickCounts).toEqual([60, 60, 60]);
  });

  it('caps long frame stalls to avoid an unbounded catch-up spiral', () => {
    const accumulator = new FixedStepAccumulator();
    expect(accumulator.advance(2)).toBe(15);
    expect(accumulator.advance(1 / 60)).toBe(1);
  });

  it('ignores invalid or non-positive frame deltas and can reset its remainder', () => {
    const accumulator = new FixedStepAccumulator();
    expect(accumulator.advance(Number.NaN)).toBe(0);
    expect(accumulator.advance(-1)).toBe(0);
    expect(accumulator.advance(1 / 120)).toBe(0);
    accumulator.reset();
    expect(accumulator.advance(1 / 120)).toBe(0);
  });
});
