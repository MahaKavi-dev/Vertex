import { describe, expect, it } from 'vitest';
import {
  generateRunJSON,
  generateRunJSONString,
  generateRunCSVString,
  escapeCSVField,
} from '../../src/lib/runExport';
import type { SavedRun } from '../../src/lib/runs';
import type { SavedExperiment } from '../../src/lib/experiments';

describe('runExport Utility Module', () => {
  const sampleExperiment: SavedExperiment = {
    id: 'exp-12345678',
    user_id: 'user-001',
    name: 'Projectile Motion Lab 1',
    description: 'Testing 45 degree launch angle',
    experiment_type: 'projectile_motion',
    configuration: {
      initialVelocity: 20,
      launchAngle: 45,
      initialHeight: 0,
      gravity: 9.81,
      mass: 1,
    },
    created_at: '2026-09-09T10:00:00Z',
    updated_at: '2026-09-09T10:00:00Z',
  };

  const sampleRun: SavedRun = {
    id: 'run-87654321',
    experiment_id: 'exp-12345678',
    status: 'completed',
    input_data: {
      initialVelocity: 20,
      launchAngle: 45,
      initialHeight: 0,
      gravity: 9.81,
      mass: 1,
    },
    result_data: {
      measurements: [
        { label: 'Maximum Height', value: 10.19, unit: 'm' },
        { label: 'Maximum Range', value: 40.77, unit: 'm' },
        { label: 'Flight Time', value: 2.88, unit: 's' },
        { label: 'Maximum Velocity', value: 20.00, unit: 'm/s' },
      ],
    },
    created_at: '2026-09-09T10:05:00Z',
  };

  describe('generateRunJSON & generateRunJSONString', () => {
    it('1. JSON contains actual saved run data and experiment details', () => {
      const jsonObj = generateRunJSON(sampleRun, sampleExperiment);

      expect(jsonObj.run.id).toBe('run-87654321');
      expect(jsonObj.run.status).toBe('completed');
      expect(jsonObj.configuration).toEqual(sampleRun.input_data);
      expect(jsonObj.results).toEqual(sampleRun.result_data);
      expect(jsonObj.experiment?.name).toBe('Projectile Motion Lab 1');
      expect(jsonObj.experiment?.experiment_type).toBe('projectile_motion');
    });

    it('2. JSON is valid JSON string format', () => {
      const jsonStr = generateRunJSONString(sampleRun, sampleExperiment);
      const parsed = JSON.parse(jsonStr);

      expect(parsed.run.id).toBe('run-87654321');
      expect(parsed.configuration.initialVelocity).toBe(20);
      expect(parsed.results.measurements).toHaveLength(4);
    });
  });

  describe('generateRunCSVString', () => {
    it('3. CSV contains expected configuration values', () => {
      const csvStr = generateRunCSVString(sampleRun, sampleExperiment);

      expect(csvStr).toContain('Configuration,Initial Velocity,20.00 m/s');
      expect(csvStr).toContain('Configuration,Launch Angle,45.00 °');
      expect(csvStr).toContain('Configuration,Gravity,9.81 m/s²');
      expect(csvStr).toContain('Configuration,Mass,1.00 kg');
    });

    it('4. CSV contains expected measurements', () => {
      const csvStr = generateRunCSVString(sampleRun, sampleExperiment);

      expect(csvStr).toContain('Result,Maximum Height,10.19 m');
      expect(csvStr).toContain('Result,Maximum Range,40.77 m');
      expect(csvStr).toContain('Result,Flight Time,2.88 s');
      expect(csvStr).toContain('Result,Maximum Velocity,20.00 m/s');
    });

    it('5. CSV correctly escapes commas', () => {
      const escaped = escapeCSVField('Velocity, High');
      expect(escaped).toBe('"Velocity, High"');

      const expWithComma: SavedExperiment = {
        ...sampleExperiment,
        name: 'Trial 1, High Speed',
      };
      const csvStr = generateRunCSVString(sampleRun, expWithComma);
      expect(csvStr).toContain('Metadata,Experiment Name,"Trial 1, High Speed"');
    });

    it('6. CSV correctly escapes quotes', () => {
      const escaped = escapeCSVField('Say "Hello"');
      expect(escaped).toBe('"Say ""Hello"""');

      const expWithQuote: SavedExperiment = {
        ...sampleExperiment,
        name: 'Experiment "Alpha"',
      };
      const csvStr = generateRunCSVString(sampleRun, expWithQuote);
      expect(csvStr).toContain('Metadata,Experiment Name,"Experiment ""Alpha"""');
    });

    it('7. CSV correctly handles newlines', () => {
      const escaped = escapeCSVField('Line 1\nLine 2');
      expect(escaped).toBe('"Line 1\nLine 2"');

      const expWithNewline: SavedExperiment = {
        ...sampleExperiment,
        name: 'Line1\nLine2',
      };
      const csvStr = generateRunCSVString(sampleRun, expWithNewline);
      expect(csvStr).toContain('Metadata,Experiment Name,"Line1\nLine2"');
    });

    it('8. Missing/null values are handled safely', () => {
      const nullRun: SavedRun = {
        id: 'run-null-test',
        experiment_id: 'exp-123',
        status: 'completed',
        input_data: {},
        result_data: null,
        created_at: '2026-09-09T10:00:00Z',
      };

      const jsonObj = generateRunJSON(nullRun);
      expect(jsonObj.results).toBeNull();

      expect(() => generateRunCSVString(nullRun)).not.toThrow();
      const csvStr = generateRunCSVString(nullRun);
      expect(csvStr).toContain('Metadata,Run ID,run-null-test');
    });

    it('9. Invalid numeric values do not crash export', () => {
      const invalidRun: SavedRun = {
        id: 'run-invalid-nums',
        experiment_id: 'exp-123',
        status: 'completed',
        input_data: {
          initialVelocity: NaN,
          launchAngle: 'invalid_number',
          initialHeight: null,
        },
        result_data: {
          measurements: [
            { label: 'Maximum Height', value: NaN, unit: 'm' },
            { label: 'Maximum Range', value: (null as unknown as number), unit: 'm' },
          ],
        },
        created_at: '2026-09-09T10:00:00Z',
      };

      const csvStr = generateRunCSVString(invalidRun);
      expect(csvStr).toContain('Configuration,Initial Velocity,—');
      expect(csvStr).toContain('Configuration,Launch Angle,invalid_number');
      expect(csvStr).toContain('Result,Maximum Height,—');
      expect(csvStr).toContain('Result,Maximum Range,—');
    });
  });
});
