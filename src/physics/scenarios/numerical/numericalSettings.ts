export function readNumber(
  config: Record<string, unknown>,
  key: string,
  fallback: number,
): number {
  const value = config[key] ?? fallback;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${key} must be a finite number.`);
  }
  return value;
}

export function readPositiveNumber(
  config: Record<string, unknown>,
  key: string,
  fallback: number,
): number {
  const value = readNumber(config, key, fallback);
  if (value <= 0) throw new Error(`${key} must be greater than zero.`);
  return value;
}

export function readNonNegativeNumber(
  config: Record<string, unknown>,
  key: string,
  fallback: number,
): number {
  const value = readNumber(config, key, fallback);
  if (value < 0) throw new Error(`${key} must be greater than or equal to zero.`);
  return value;
}
