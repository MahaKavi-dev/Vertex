import { describe, expect, it } from 'vitest';
import { formatRunValue, calculateDelta } from '../../src/lib/comparison';

describe('RunComparison Helper Functions', () => {
  describe('formatRunValue', () => {
    it('formats numeric values with 2 decimal places and optional units', () => {
      expect(formatRunValue(12.3456, 'm/s')).toBe('12.35 m/s');
      expect(formatRunValue(45, '°')).toBe('45.00 °');
      expect(formatRunValue(0, 'm')).toBe('0.00 m');
    });

    it('handles string numbers properly', () => {
      expect(formatRunValue('9.81', 'm/s²')).toBe('9.81 m/s²');
    });

    it('returns "—" for missing, null, undefined, empty, or non-numeric values', () => {
      expect(formatRunValue(null, 'm')).toBe('—');
      expect(formatRunValue(undefined, 'm')).toBe('—');
      expect(formatRunValue('', 'm')).toBe('—');
      expect(formatRunValue('invalid', 'm')).toBe('—');
      expect(formatRunValue(NaN, 'm')).toBe('—');
    });
  });

  describe('calculateDelta', () => {
    it('calculates positive delta (direction: up)', () => {
      const delta = calculateDelta(10, 15, 'm/s');
      expect(delta.text).toBe('+5.00 m/s');
      expect(delta.direction).toBe('up');
    });

    it('calculates negative delta (direction: down)', () => {
      const delta = calculateDelta(45, 30, '°');
      expect(delta.text).toBe('-15.00 °');
      expect(delta.direction).toBe('down');
    });

    it('handles equal values (direction: neutral)', () => {
      const delta = calculateDelta(9.81, 9.81, 'm/s²');
      expect(delta.text).toBe('0.00 m/s²');
      expect(delta.direction).toBe('neutral');
    });

    it('returns "—" with direction "none" when values are missing or invalid', () => {
      expect(calculateDelta(null, 10, 'm')).toEqual({ text: '—', direction: 'none' });
      expect(calculateDelta(10, undefined, 'm')).toEqual({ text: '—', direction: 'none' });
      expect(calculateDelta('abc', 10, 'm')).toEqual({ text: '—', direction: 'none' });
    });
  });
});
