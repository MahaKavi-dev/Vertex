import { describe, expect, it } from 'vitest';
import type { SceneDocument } from '../types/scene';
import { validateSceneDocument } from '../validation/sceneValidator';

const valid: SceneDocument = { version: 1, gravity: 9.81, objects: [{ id: 'ball-1', type: 'ball', position: [0, 2, 0], rotation: [0, 0, 0], size: [1, 1, 1], mass: 1, isStatic: false, friction: 0.5, restitution: 0.5, initialVelocity: [0, 0, 0], color: '#ffffff' }] };

describe('SceneDocument validation', () => {
  it('accepts valid documents and rejects invalid limits and fields', () => {
    expect(validateSceneDocument(valid)).toBe(true);
    expect(validateSceneDocument({ ...valid, gravity: 31 })).toBe(false);
    expect(validateSceneDocument({ ...valid, objects: Array.from({ length: 51 }, (_, index) => ({ ...valid.objects[0], id: String(index) })) })).toBe(false);
    expect(validateSceneDocument({ ...valid, objects: [{ ...valid.objects[0], restitution: 1.1 }] })).toBe(false);
    expect(validateSceneDocument({ ...valid, objects: [{ ...valid.objects[0], id: 'same' }, { ...valid.objects[0], id: 'same' }] })).toBe(false);
  });
});
