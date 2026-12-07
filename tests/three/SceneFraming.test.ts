import { describe, expect, it } from "vitest";
import { calculateSceneFraming } from "../../src/three/utils/sceneFraming";

describe("adaptive experiment scene framing", () => {
  it("fits a 264 m drop with a 320 m horizontal range", () => {
    const height = 264;
    const gravity = 40;
    const flightTime = Math.sqrt((2 * height) / gravity);
    const speed = 320 / flightTime;
    const framing = calculateSceneFraming("horizontal_projectile", {
      initialHeight: height,
      initialVelocity: speed,
      launchAngle: 0,
      gravity,
    });

    const scaledRange = 320 * 0.08 * framing.scaleFactor;
    const scaledHeight = height * 0.08 * framing.scaleFactor;
    const cameraDistance = Math.hypot(
      framing.cameraPosition[0] - framing.target[0],
      framing.cameraPosition[1] - framing.target[1],
      framing.cameraPosition[2] - framing.target[2],
    );

    expect(scaledRange).toBeLessThanOrEqual(14.01);
    expect(scaledHeight).toBeLessThanOrEqual(14.01);
    expect(framing.gridSize * framing.scaleFactor).toBeGreaterThan(scaledRange);
    expect(framing.maxCameraDistance).toBeGreaterThan(cameraDistance);
  });

  it("reframes when a saved experiment uses larger settings", () => {
    const ordinary = calculateSceneFraming("angled_projectile", {
      initialHeight: 10,
      initialVelocity: 20,
      launchAngle: 45,
      gravity: 9.81,
    });
    const extreme = calculateSceneFraming("angled_projectile", {
      initialHeight: 500,
      initialVelocity: 200,
      launchAngle: 90,
      gravity: 0.1,
    });

    expect(extreme.scaleFactor).toBeLessThan(ordinary.scaleFactor);
    const ordinaryDistance = Math.hypot(
      ordinary.cameraPosition[0] - ordinary.target[0],
      ordinary.cameraPosition[1] - ordinary.target[1],
      ordinary.cameraPosition[2] - ordinary.target[2],
    );
    const extremeDistance = Math.hypot(
      extreme.cameraPosition[0] - extreme.target[0],
      extreme.cameraPosition[1] - extreme.target[1],
      extreme.cameraPosition[2] - extreme.target[2],
    );
    expect(extremeDistance).toBeGreaterThan(ordinaryDistance);
  });
});
