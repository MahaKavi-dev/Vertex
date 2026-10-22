import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import {
  getFavoriteExperimentIds,
  isFavoriteExperiment,
  setFavoriteExperiment,
  removeFavoriteExperiment,
} from '../../src/lib/favorites';

describe('favorites.ts local storage service', () => {
  const userId = 'user-test-789';
  const storageMap = new Map<string, string>();

  const mockLocalStorage = {
    getItem: (key: string) => storageMap.get(key) ?? null,
    setItem: (key: string, value: string) => storageMap.set(key, value),
    removeItem: (key: string) => storageMap.delete(key),
    clear: () => storageMap.clear(),
  };

  beforeEach(() => {
    storageMap.clear();
    // Provide window and localStorage for the test
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: mockLocalStorage,
    };
  });

  afterEach(() => {
    delete (globalThis as unknown as { window?: unknown }).window;
  });

  it('returns empty array when no favorites exist', () => {
    expect(getFavoriteExperimentIds(userId)).toEqual([]);
    expect(isFavoriteExperiment(userId, 'exp-1')).toBe(false);
  });

  it('adds an experiment to favorites', () => {
    const updated = setFavoriteExperiment(userId, 'exp-1', true);
    expect(updated).toEqual(['exp-1']);
    expect(isFavoriteExperiment(userId, 'exp-1')).toBe(true);
    expect(getFavoriteExperimentIds(userId)).toEqual(['exp-1']);
  });

  it('removes an experiment from favorites', () => {
    setFavoriteExperiment(userId, 'exp-1', true);
    setFavoriteExperiment(userId, 'exp-2', true);

    const remaining = removeFavoriteExperiment(userId, 'exp-1');
    expect(remaining).toEqual(['exp-2']);
    expect(isFavoriteExperiment(userId, 'exp-1')).toBe(false);
    expect(isFavoriteExperiment(userId, 'exp-2')).toBe(true);
  });

  it('handles invalid JSON gracefully', () => {
    mockLocalStorage.setItem(`vertex-favorites:${userId}`, 'invalid-json');
    expect(getFavoriteExperimentIds(userId)).toEqual([]);
  });

  it('handles environment when window is undefined', () => {
    delete (globalThis as unknown as { window?: unknown }).window;
    expect(getFavoriteExperimentIds(userId)).toEqual([]);
  });
});
