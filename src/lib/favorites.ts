const STORAGE_PREFIX = "vertex-favorites:";

function storageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

export function getFavoriteExperimentIds(userId: string): string[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

export function isFavoriteExperiment(userId: string, experimentId: string): boolean {
  return getFavoriteExperimentIds(userId).includes(experimentId);
}

export function setFavoriteExperiment(
  userId: string,
  experimentId: string,
  favorite: boolean
): string[] {
  const current = new Set(getFavoriteExperimentIds(userId));

  if (favorite) {
    current.add(experimentId);
  } else {
    current.delete(experimentId);
  }

  const next = Array.from(current);

  if (typeof window !== "undefined") {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(next));
  }

  return next;
}

export function removeFavoriteExperiment(userId: string, experimentId: string): string[] {
  return setFavoriteExperiment(userId, experimentId, false);
}
