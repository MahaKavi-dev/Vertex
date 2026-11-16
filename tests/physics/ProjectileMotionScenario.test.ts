import { afterEach, describe, expect, it } from 'vitest';
import { ProjectileMotionScenario } from '../../src/physics';
import { projectileMotionExampleConfig } from '../../src/modules/physics/experiments/projectileMotion';

const scenarios: ProjectileMotionScenario[] = [];

const createScenario = async (): Promise<ProjectileMotionScenario> => {
  const scenario = new ProjectileMotionScenario(projectileMotionExampleConfig);
  await scenario.initialize();
  scenarios.push(scenario);
  return scenario;
};

afterEach(() => scenarios.splice(0).forEach((scenario) => scenario.dispose()));

describe('ProjectileMotionScenario', () => {
  it('uses M3 projectile configuration to initialize Rapier state', async () => {
    const scenario = await createScenario();
    const projectile = scenario.projectileState!;
    expect(scenario.lifecycle).toBe('READY');
    expect(projectile.position.y).toBeCloseTo(projectileMotionExampleConfig.initialHeight + 0.18, 6);
    expect(projectile.velocity.x).toBeCloseTo(14.142, 3);
    expect(projectile.velocity.y).toBeCloseTo(14.142, 3);
  });

  it('pauses without advancing and resumes from the same state', async () => {
    const scenario = new ProjectileMotionScenario({ ...projectileMotionExampleConfig, initialHeight: 5 });
    await scenario.initialize();
    scenarios.push(scenario);
    scenario.start();
    scenario.step(10);
    scenario.pause();
    const paused = scenario.projectileState!;
    scenario.step(10);
    expect(scenario.projectileState).toEqual(paused);
    scenario.resume();
    scenario.step();
    expect(scenario.projectileState!.simulationTime).toBeGreaterThan(paused.simulationTime);
  });

  it('completes on ground impact and exposes its raw collision event', async () => {
    const scenario = await createScenario();
    scenario.start();
    scenario.step(300);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents()).toContainEqual(expect.objectContaining({
      type: 'collision', phase: 'started', objectAId: expect.any(String), objectBId: expect.any(String),
    }));
  });

  it('rebuilds the original initial conditions when reset', async () => {
    const scenario = await createScenario();
    scenario.start();
    scenario.step(30);
    scenario.reset();
    expect(scenario.snapshot).toMatchObject({ lifecycle: 'READY', simulationTime: 0 });
    expect(scenario.projectileState!.position.y).toBeCloseTo(
      projectileMotionExampleConfig.initialHeight + 0.18,
      6,
    );
  });

  it('clears scenario events when reset follows a ground impact', async () => {
    const scenario = await createScenario();
    scenario.start();
    scenario.step(300);
    expect(scenario.drainEvents().length).toBeGreaterThan(0);
    scenario.reset();
    expect(scenario.drainEvents()).toEqual([]);
  });

  it('supports a configured duration and produces reproducible reruns', async () => {
    const scenario = new ProjectileMotionScenario(projectileMotionExampleConfig, undefined, { duration: 0.5 });
    await scenario.initialize();
    scenarios.push(scenario);
    scenario.start();
    scenario.step(60);
    const firstRun = scenario.projectileState!;
    expect(scenario.lifecycle).toBe('COMPLETED');
    const firstPosition = { ...firstRun.position };
    const firstVelocity = { ...firstRun.velocity };

    scenario.reset();
    scenario.start();
    scenario.step(60);
    expect(scenario.projectileState).toMatchObject({ position: firstPosition, velocity: firstVelocity });
  });

  it('rejects an invalid configured duration', async () => {
    const scenario = new ProjectileMotionScenario(projectileMotionExampleConfig, undefined, { duration: 0 });
    await expect(scenario.initialize()).rejects.toThrow('duration must be a finite number greater than zero.');
    scenario.dispose();
  });

  it('matches the analytical projectile state at a fixed simulation time', async () => {
    const config = { ...projectileMotionExampleConfig, initialVelocity: 10, initialHeight: 10, launchAngle: 45 };
    const scenario = new ProjectileMotionScenario(config);
    await scenario.initialize();
    scenarios.push(scenario);
    scenario.start();
    scenario.step(30);

    const state = scenario.projectileState!;
    const time = 0.5;
    const speed = config.initialVelocity;
    const angle = config.launchAngle * Math.PI / 180;
    expect(state.simulationTime).toBeCloseTo(time, 12);
    expect(state.position.x).toBeCloseTo(speed * Math.cos(angle) * time, 2);
    expect(state.position.y).toBeCloseTo(config.initialHeight + 0.18 + speed * Math.sin(angle) * time - 0.5 * config.gravity * time ** 2, 1);
    expect(state.velocity.x).toBeCloseTo(speed * Math.cos(angle), 2);
    expect(state.velocity.y).toBeCloseTo(speed * Math.sin(angle) - config.gravity * time, 2);
    expect(state.acceleration.x).toBeCloseTo(0, 5);
    expect(state.acceleration.y).toBeCloseTo(-config.gravity, 2);
  });

  it.each([
    ['horizontal', 0, 0, 4],
    ['vertical', 90, 2, 0],
    ['zero velocity', 45, 0, 0],
  ])('supports %s launch and completes once at ground contact', async (_name, angle, height, velocity) => {
    const scenario = new ProjectileMotionScenario({
      ...projectileMotionExampleConfig,
      launchAngle: angle,
      initialHeight: height,
      initialVelocity: velocity,
    });
    await scenario.initialize();
    scenarios.push(scenario);
    scenario.start();
    scenario.step(600);
    expect(scenario.lifecycle).toBe('COMPLETED');
    const completed = scenario.snapshot;
    scenario.step(60);
    expect(scenario.snapshot).toEqual(completed);
    expect(scenario.drainEvents().filter((event) => event.type === 'landing')).toHaveLength(1);
  });

  it('replays the same final state after reset', async () => {
    const scenario = new ProjectileMotionScenario({ ...projectileMotionExampleConfig, initialHeight: 5 });
    await scenario.initialize();
    scenarios.push(scenario);
    scenario.start();
    scenario.step(600);
    const first = scenario.snapshot;
    scenario.reset();
    scenario.start();
    scenario.step(600);
    expect(scenario.snapshot).toEqual(first);
  });

  it('correctly configures and simulates horizontal projectile motion from an elevated platform', async () => {
    const config = {
      mass: 2,
      initialVelocity: 20,
      launchAngle: 0,
      gravity: 9.81,
      initialHeight: 18,
      airResistance: 0,
    };
    const scenario = new ProjectileMotionScenario(config);
    await scenario.initialize();
    scenarios.push(scenario);

    const projectile = scenario.projectileState!;
    expect(projectile.position.x).toBe(0);
    expect(projectile.position.y).toBeCloseTo(18.18, 5);
    expect(projectile.velocity.x).toBeCloseTo(20, 5);
    expect(projectile.velocity.y).toBeCloseTo(0, 5);
    expect(projectile.velocity.z).toBe(0);

    scenario.start();
    scenario.step(600);
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(scenario.drainEvents().some((e) => e.type === 'landing')).toBe(true);
  });

  it('records pre-impact state once and keeps a fast high drop above the ground', async () => {
    const config = {
      ...projectileMotionExampleConfig,
      initialVelocity: 0,
      launchAngle: 0,
      initialHeight: 264,
      gravity: 40,
    };
    const scenario = new ProjectileMotionScenario(config);
    await scenario.initialize();
    scenarios.push(scenario);
    scenario.start();
    scenario.step(600);

    const events = scenario.drainEvents();
    const landings = events.filter((event) => event.type === 'landing');
    const completions = events.filter((event) => event.type === 'completion');
    const preImpact = landings[0]?.preImpact;
    expect(landings).toHaveLength(1);
    expect(completions).toHaveLength(1);
    expect(preImpact).toMatchObject({
      position: expect.objectContaining({ y: expect.any(Number) }),
      velocity: expect.objectContaining({ y: expect.any(Number) }),
      simulationTime: expect.any(Number),
    });
    expect(preImpact!.position.y).toBeGreaterThan(0.17);
    expect(preImpact!.velocity.y).toBeLessThan(0);
    expect(landings[0].simulationTime - preImpact!.simulationTime)
      .toBeCloseTo(scenario.physics.getFixedTimeStep(), 12);
    expect(Math.hypot(
      preImpact!.velocity.x,
      preImpact!.velocity.y,
      preImpact!.velocity.z,
    )).toBeCloseTo(Math.sqrt(2 * config.gravity * config.initialHeight), 0);
    expect(scenario.projectileState!.position.y).toBeGreaterThanOrEqual(0.18 - 0.01);
  });

  it('advances fractional frame time without losing real time and caps catch-up steps', async () => {
    const config = { ...projectileMotionExampleConfig, initialHeight: 500, initialVelocity: 0 };
    const smallFrames = new ProjectileMotionScenario(config);
    const fixedFrame = new ProjectileMotionScenario(config);
    const largeFrame = new ProjectileMotionScenario(config);
    scenarios.push(smallFrames, fixedFrame, largeFrame);
    await Promise.all([smallFrames.initialize(), fixedFrame.initialize(), largeFrame.initialize()]);
    smallFrames.start();
    fixedFrame.start();
    largeFrame.start();

    for (let index = 0; index < 240; index += 1) smallFrames.advance(1 / 240);
    for (let index = 0; index < 60; index += 1) fixedFrame.advance(1 / 60);
    largeFrame.advance(5);

    expect(smallFrames.snapshot.simulationTime).toBeCloseTo(1, 10);
    expect(fixedFrame.snapshot.simulationTime).toBeCloseTo(1, 10);
    expect(smallFrames.projectileState!.position.y).toBeCloseTo(
      fixedFrame.projectileState!.position.y,
      10,
    );
    expect(largeFrame.snapshot.simulationTime).toBeCloseTo(4, 10);
  });
});
