import { afterEach, describe, expect, it } from "vitest";
import {
  createExperimentScenario,
  ForceAndInclineScenario,
  FORCE_PRIMARY_OBJECT_ID,
  FORCE_SECONDARY_OBJECT_ID,
  INCLINE_BLOCK_ID,
  ProjectileMotionScenario,
  PROJECTILE_OBJECT_ID,
} from "../../../physics";
import { getDefaultConfigForExperiment } from "../../experiments/experimentConfigSchemas";
import { calculateAnalyticalResults } from "../calculations/analyticalEngine";

const activeScenarios: Array<{ dispose(): void }> = [];
const timeStep = 1 / 60;

const getMeasurement = (
  experimentId: string,
  config: Record<string, unknown>,
  id: string,
): number => {
  const result = calculateAnalyticalResults(experimentId, config).find((measurement) => measurement.id === id);
  if (!result) throw new Error(`Missing ${experimentId} analytical measurement ${id}.`);
  return result.value;
};

const createProjectileScenario = async (experimentId: string): Promise<ProjectileMotionScenario> => {
  const scenario = createExperimentScenario(experimentId, getDefaultConfigForExperiment(experimentId));
  if (!(scenario instanceof ProjectileMotionScenario)) throw new Error(`${experimentId} must use ProjectileMotionScenario.`);
  activeScenarios.push(scenario);
  await scenario.initialize();
  return scenario;
};

const createForceScenario = async (
  experimentId: string,
  config: Record<string, number | boolean> = getDefaultConfigForExperiment(experimentId),
): Promise<ForceAndInclineScenario> => {
  const scenario = createExperimentScenario(experimentId, config);
  if (!(scenario instanceof ForceAndInclineScenario)) throw new Error(`${experimentId} must use ForceAndInclineScenario.`);
  activeScenarios.push(scenario);
  await scenario.initialize();
  return scenario;
};

afterEach(() => {
  activeScenarios.splice(0).forEach((scenario) => scenario.dispose());
});

describe("M3 analytical results compared with available M2 scenarios", () => {
  it("compares horizontal projectile range and landing time", async () => {
    const config = getDefaultConfigForExperiment("horizontal_projectile");
    const scenario = await createProjectileScenario("horizontal_projectile");
    scenario.start();
    scenario.step(600);

    const landing = scenario.drainEvents().find((event) => event.type === "landing");
    const state = scenario.snapshot.objects.find((object) => object.objectId === PROJECTILE_OBJECT_ID);
    expect(landing).toBeDefined();
    expect(state).toBeDefined();
    expect(Math.abs(landing!.simulationTime - getMeasurement("horizontal_projectile", config, "flight_time")))
      .toBeLessThanOrEqual(2 * timeStep);
    expect(Math.abs(state!.position.x - getMeasurement("horizontal_projectile", config, "maximum_range")))
      .toBeLessThan(0.35);
  });

  it("compares angled projectile position and velocity after a fixed interval", async () => {
    const config = getDefaultConfigForExperiment("angled_projectile");
    const scenario = await createProjectileScenario("angled_projectile");
    scenario.start();
    scenario.step(15);

    const speed = config.initialVelocity as number;
    const angle = (config.launchAngle as number) * Math.PI / 180;
    const gravity = config.gravity as number;
    const elapsed = 15 * timeStep;
    const state = scenario.projectileState!;

    expect(state.position.x).toBeCloseTo(speed * Math.cos(angle) * elapsed, 2);
    expect(state.position.y).toBeCloseTo(
      (config.initialHeight as number) + 0.18 + speed * Math.sin(angle) * elapsed - 0.5 * gravity * elapsed ** 2,
      1,
    );
    expect(state.velocity.y).toBeCloseTo(speed * Math.sin(angle) - gravity * elapsed, 2);
  });

  it("compares vertical throw apex against the analytical maximum height", async () => {
    const config = getDefaultConfigForExperiment("vertical_throw");
    const scenario = await createProjectileScenario("vertical_throw");
    scenario.start();

    let apex = scenario.projectileState!;
    for (let step = 0; step < 185; step += 1) {
      scenario.step();
      const current = scenario.projectileState!;
      if (Math.abs(current.velocity.y) < Math.abs(apex.velocity.y)) apex = current;
    }

    const expectedCenterHeight = getMeasurement("vertical_throw", config, "maximum_height") + 0.18;
    expect(Math.abs(apex.velocity.y)).toBeLessThan(0.1);
    expect(Math.abs(apex.position.y - expectedCenterHeight)).toBeLessThan(0.1);
  });

  it("compares elevated projectile landing time and range", async () => {
    const config = getDefaultConfigForExperiment("elevated_projectile");
    const scenario = await createProjectileScenario("elevated_projectile");
    scenario.start();
    scenario.step(600);

    const landing = scenario.drainEvents().find((event) => event.type === "landing");
    const state = scenario.projectileState;
    expect(landing).toBeDefined();
    expect(state).toBeDefined();
    expect(Math.abs(landing!.simulationTime - getMeasurement("elevated_projectile", config, "flight_time")))
      .toBeLessThanOrEqual(2 * timeStep);
    expect(Math.abs(state!.position.x - getMeasurement("elevated_projectile", config, "maximum_range")))
      .toBeLessThan(0.2);
  });

  it("compares falling-object impact time and speed", async () => {
    const config = getDefaultConfigForExperiment("falling_object");
    const scenario = await createForceScenario("falling_object", config);
    scenario.start();
    scenario.step(180);

    const landing = scenario.drainEvents().find((event) => event.type === "landing");
    const state = scenario.snapshot.objects.find((object) => object.objectId === FORCE_PRIMARY_OBJECT_ID);
    expect(landing).toBeDefined();
    expect(state).toBeDefined();
    expect(landing!.simulationTime).toBeCloseTo(getMeasurement("falling_object", config, "flight_time"), 1);
    expect(Math.abs(state!.velocity.y)).toBeCloseTo(getMeasurement("falling_object", config, "impact_velocity"), 0);
  });

  it("compares constant-force acceleration, velocity, and displacement from rest", async () => {
    const config = { ...getDefaultConfigForExperiment("constant_force"), duration: 1, friction: 0 };
    const scenario = await createForceScenario("constant_force", config);
    scenario.start();
    scenario.step(30);

    const elapsed = 30 * timeStep;
    const state = scenario.snapshot.objects.find((object) => object.objectId === FORCE_PRIMARY_OBJECT_ID)!;
    const acceleration = getMeasurement("constant_force", { ...config, duration: elapsed }, "acceleration");
    expect(state.acceleration.x).toBeCloseTo(acceleration, 2);
    expect(state.velocity.x).toBeCloseTo(acceleration * elapsed, 2);
    expect(Math.abs(state.position.x - 0.5 * acceleration * elapsed ** 2)).toBeLessThan(0.01);
  });

  it("compares equal free-fall motion for the two different masses", async () => {
    const config = getDefaultConfigForExperiment("different_masses");
    const scenario = await createForceScenario("different_masses", config);
    scenario.start();
    scenario.step(30);

    const elapsed = 30 * timeStep;
    const expectedVelocity = -(config.gravity as number) * elapsed;
    const expectedHeight = (config.initialHeight as number) + 0.05 - 0.5 * (config.gravity as number) * elapsed ** 2;
    const first = scenario.snapshot.objects.find((object) => object.objectId === FORCE_PRIMARY_OBJECT_ID)!;
    const second = scenario.snapshot.objects.find((object) => object.objectId === FORCE_SECONDARY_OBJECT_ID)!;

    expect(first.velocity.y).toBeCloseTo(expectedVelocity, 2);
    expect(second.velocity.y).toBeCloseTo(expectedVelocity, 2);
    expect(first.position.y).toBeCloseTo(expectedHeight, 1);
    expect(second.position.y).toBeCloseTo(expectedHeight, 1);
  });

  it("compares opposing-force net acceleration and signed displacement", async () => {
    const config = { ...getDefaultConfigForExperiment("opposing_forces"), duration: 1 };
    const scenario = await createForceScenario("opposing_forces", config);
    scenario.start();
    scenario.step(30);

    const elapsed = 30 * timeStep;
    const state = scenario.snapshot.objects.find((object) => object.objectId === FORCE_PRIMARY_OBJECT_ID)!;
    const shortRun = { ...config, duration: elapsed };
    const expectedAcceleration = getMeasurement("opposing_forces", shortRun, "acceleration");
    const expectedDisplacement = 0.5 * expectedAcceleration * elapsed ** 2;

    expect(state.acceleration.x).toBeCloseTo(expectedAcceleration, 2);
    expect(state.velocity.x).toBeCloseTo(expectedAcceleration * elapsed, 2);
    expect(Math.abs(state.position.x - expectedDisplacement)).toBeLessThan(0.02);
  });

  it.each([
    ["frictionless_incline", 0],
    ["incline_with_friction", 0.2],
  ] as const)("compares M2 downhill acceleration for %s", async (experimentId, friction) => {
    const config: Record<string, number | boolean> = {
      ...getDefaultConfigForExperiment(experimentId),
      friction,
    };
    const scenario = await createForceScenario(experimentId, config);
    scenario.start();
    scenario.step(1);

    const angle = (config.angle as number) * Math.PI / 180;
    const state = scenario.snapshot.objects.find((object) => object.objectId === INCLINE_BLOCK_ID)!;
    const actualAcceleration = state.acceleration.x * Math.cos(angle) - state.acceleration.y * Math.sin(angle);
    const expectedAcceleration = getMeasurement(experimentId, config, "acceleration");
    expect(actualAcceleration).toBeCloseTo(expectedAcceleration, 2);
  });

  it("compares the critical angle threshold with a static M2 block", async () => {
    const config = getDefaultConfigForExperiment("critical_angle");
    const scenario = await createForceScenario("critical_angle", config);
    const initial = scenario.snapshot.objects.find((object) => object.objectId === INCLINE_BLOCK_ID)!;
    scenario.start();
    scenario.step(60);

    const final = scenario.snapshot.objects.find((object) => object.objectId === INCLINE_BLOCK_ID)!;
    expect(getMeasurement("critical_angle", config, "critical_angle"))
      .toBeCloseTo(Math.atan(config.staticFriction as number) * 180 / Math.PI, 10);
    expect(final.position).toEqual(initial.position);
  });
});
