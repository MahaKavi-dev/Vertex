import { describe, expect, it } from 'vitest';
import { extractJsonObject } from '../../supabase/functions/_shared/sceneJson';

describe('extractJsonObject', () => {
  it('extracts an object wrapped in provider prose', () => {
    expect(extractJsonObject('Here is the scene:\n{"version":1,"objects":[]}')).toBe(
      '{"version":1,"objects":[]}',
    );
  });

  it('removes a JSON markdown fence', () => {
    expect(extractJsonObject('```json\n{"version":1,"objects":[]}\n```')).toBe(
      '{"version":1,"objects":[]}',
    );
  });

  it('keeps braces inside JSON strings from ending the object early', () => {
    expect(extractJsonObject('Result: {"label":"{ball}","objects":[]}')).toBe(
      '{"label":"{ball}","objects":[]}',
    );
  });

  it('returns undefined if no complete JSON object exists', () => {
    expect(extractJsonObject('The provider did not return a scene.')).toBeUndefined();
    expect(extractJsonObject('{"version":1')).toBeUndefined();
  });
});
