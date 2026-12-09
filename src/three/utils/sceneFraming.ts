const BASE_WORLD_SCALE = 0.08;
const MAX_SCENE_SPAN = 14;
const GROUND_Y = 0.3;

export interface SceneFraming {
  scaleFactor: number;
  gridSize: number;
  target: [number, number, number];
  cameraPosition: [number, number, number];
  maxCameraDistance: number;
}

function setting(config: Record<string, unknown>, key: string, fallback: number): number {
  const value = config[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function projectileBounds(config: Record<string, unknown>) {
  const speed = Math.max(0, setting(config, "initialVelocity", 0));
  const height = Math.max(0, setting(config, "initialHeight", 0));
  const gravity = Math.max(0.1, setting(config, "gravity", 9.81));
  const angle = setting(config, "launchAngle", 0) * Math.PI / 180;
  const velocityY = speed * Math.sin(angle);
  const discriminant = Math.max(0, velocityY ** 2 + 2 * gravity * height);
  const flightTime = (velocityY + Math.sqrt(discriminant)) / gravity;
  const range = Math.max(0, speed * Math.cos(angle) * flightTime);
  const peak = height + Math.max(0, velocityY) ** 2 / (2 * gravity);
  return { minX: 0, maxX: range, minY: 0, maxY: peak };
}

export function calculateSceneFraming(
  experimentId: string,
  config: Record<string, unknown>,
): SceneFraming {
  const isProjectile = new Set([
    "horizontal_projectile",
    "angled_projectile",
    "vertical_throw",
    "elevated_projectile",
    "projectile_motion",
  ]).has(experimentId);

  let minX: number;
  let maxX: number;
  let minY: number;
  let maxY: number;
  if (isProjectile) {
    ({ minX, maxX, minY, maxY } = projectileBounds(config));
  } else {
    const length = Math.max(0, setting(config, "length", 0));
    const radius = Math.max(0, setting(config, "radius", 0));
    const angle = setting(config, "angle", 0) * Math.PI / 180;
    const duration = Math.max(0, setting(config, "duration", 5));
    const mass = Math.max(0.01, setting(config, "mass", 1));
    const netForce = setting(config, "appliedForce", setting(config, "force1", 0)) -
      setting(config, "force2", 0);
    const accelerationDistance = Math.abs(netForce / mass) * duration ** 2 / 2;
    const armSpan = setting(config, "distance1", setting(config, "effortArm", 0)) +
      setting(config, "distance2", setting(config, "loadArm", 0));
    const speedDistance = Math.abs(setting(config, "initialVelocity", setting(config, "speed", 0))) * duration;
    const horizontalExtent = Math.max(
      12,
      length,
      radius * 2,
      armSpan,
      setting(config, "distance", 0),
      speedDistance + accelerationDistance,
      setting(config, "wavelength", 0),
    );
    const verticalExtent = Math.max(
      setting(config, "initialHeight", 0),
      length * Math.abs(Math.sin(angle)),
      setting(config, "amplitude", 0),
      setting(config, "initialDisplacement", 0),
      setting(config, "displacement", 0),
      radius * 2,
    );
    minX = -horizontalExtent / 2;
    maxX = horizontalExtent / 2;
    minY = 0;
    maxY = verticalExtent;

    if (experimentId === "simple_pendulum") {
      minX = -length;
      maxX = length;
      minY = 3 - length;
      maxY = 3;
    } else if (experimentId === "uniform_circular_motion") {
      minX = -radius;
      maxX = radius;
      minY = 1 - radius;
      maxY = 1 + radius;
    } else if (experimentId === "wave_motion") {
      const amplitude = Math.max(0, setting(config, "amplitude", 0.5));
      minX = 0;
      maxX = Math.max(0.1, setting(config, "wavelength", 4));
      minY = 0.7 - amplitude;
      maxY = 0.7 + amplitude;
    }
  }

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const maxSpan = Math.max(12, spanX, spanY);
  const worldScale = Math.min(BASE_WORLD_SCALE, MAX_SCENE_SPAN / maxSpan);
  const scaleFactor = worldScale / BASE_WORLD_SCALE;
  const target: [number, number, number] = [
    ((minX + maxX) / 2) * worldScale,
    GROUND_Y * scaleFactor + ((minY + maxY) / 2) * worldScale,
    0,
  ];
  const halfDiagonal = Math.hypot(spanX * worldScale / 2, spanY * worldScale / 2);
  const distance = Math.max(7, halfDiagonal / Math.sin(Math.PI / 8) * 1.2);
  const directionLength = Math.hypot(0.7, 0.55, 1);
  const direction: [number, number, number] = [
    0.7 / directionLength,
    0.55 / directionLength,
    1 / directionLength,
  ];

  return {
    scaleFactor,
    gridSize: Math.max(30, maxSpan * BASE_WORLD_SCALE * 1.6),
    target,
    cameraPosition: [
      target[0] + direction[0] * distance,
      target[1] + direction[1] * distance,
      target[2] + direction[2] * distance,
    ],
    maxCameraDistance: Math.max(35, distance * 1.5),
  };
}
