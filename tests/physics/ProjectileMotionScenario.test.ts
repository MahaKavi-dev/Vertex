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
});
