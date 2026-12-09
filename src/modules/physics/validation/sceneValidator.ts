import type { SceneDocument, SceneObject } from '../types/scene';

export function validateSceneDocument(value: unknown): value is SceneDocument {
  if (!value || typeof value !== 'object') return false;
  const scene = value as Partial<SceneDocument>;
  if (scene.version !== 1 || typeof scene.gravity !== 'number' || !Number.isFinite(scene.gravity) || scene.gravity < 0 || scene.gravity > 30) return false;
  if (!Array.isArray(scene.objects) || scene.objects.length > 50) return false;
  const ids = new Set<string>();
  return scene.objects.every((candidate): candidate is SceneObject => {
    if (!candidate || typeof candidate !== 'object') return false;
    const object = candidate as SceneObject;
    if (typeof object.id !== 'string' || !object.id || ids.has(object.id)) return false;
    ids.add(object.id);
    if (!['ball', 'box', 'ramp', 'platform', 'wall'].includes(object.type)) return false;
    const vector = (v: unknown): v is [number, number, number] => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));
    return vector(object.position) && vector(object.rotation) && vector(object.size) && object.size.every((n) => n > 0 && n <= 100) &&
      typeof object.mass === 'number' && Number.isFinite(object.mass) && object.mass > 0 && object.mass <= 10000 &&
      typeof object.isStatic === 'boolean' && typeof object.friction === 'number' && object.friction >= 0 && object.friction <= 2 &&
      typeof object.restitution === 'number' && object.restitution >= 0 && object.restitution <= 1 && vector(object.initialVelocity) &&
      typeof object.color === 'string' && /^#[\da-f]{6}$/i.test(object.color);
  });
}
