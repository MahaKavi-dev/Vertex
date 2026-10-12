import { afterEach, describe, expect, it } from 'vitest';
import {
  createExperimentScenario,
  PROJECTILE_OBJECT_ID,
  ProjectileMotionScenario,
} from '../../src/physics';
import { getDefaultConfigForExperiment } from '../../src/modules/experiments/experimentConfigSchemas';

const scenarios: ProjectileMotionScenario[] = [];

afterEach(() => scenarios.splice(0).forEach((scenario) => scenario.dispose()));

describe('kinematics scenarios', () => {
  it('runs angled_projectile using its schema defaults and matches projectile equations', async () => {
    const config = getDefaultConfigForExperiment('angled_projectile');
    const scenario = createExperimentScenario('angled_projectile', config);
    if (!(scenario instanceof ProjectileMotionScenario)) {
      throw new Error('angled_projectile must use ProjectileMotionScenario.');
    }
    const projectileScenario = scenario;
    scenarios.push(projectileScenario);
    await projectileScenario.initialize();

    projectileScenario.start();
    const elapsed = 0.25;
    projectileScenario.step(15);

    const speed = config.initialVelocity;
    const launchAngle = config.launchAngle;
    const gravity = config.gravity;
    const height = config.initialHeight;
    if (
      typeof speed !== 'number' ||
      typeof launchAngle !== 'number' ||
      typeof gravity !== 'number' ||
      typeof height !== 'number'
    ) {
      throw new Error('Angled projectile schema values must be numbers.');
    }
    const angle = launchAngle * Math.PI / 180;

    const projectile = projectileScenario.getState().objects.find(
      (object) => object.objectId === PROJECTILE_OBJECT_ID,
    );
    expect(projectile).toBeDefined();
    expect(projectile!.position.x).toBeCloseTo(speed * Math.cos(angle) * elapsed, 2);
    expect(projectile!.position.y).toBeCloseTo(
      height + 0.18 + speed * Math.sin(angle) * elapsed - 0.5 * gravity * elapsed ** 2,
      1,
    );
    expect(projectile!.velocity.x).toBeCloseTo(speed * Math.cos(angle), 2);
    expect(projectile!.velocity.y).toBeCloseTo(speed * Math.sin(angle) - gravity * elapsed, 2);

    projectileScenario.step(600);
    expect(projectileScenario.lifecycle).toBe('COMPLETED');
    expect(projectileScenario.drainEvents()).toContainEqual(expect.objectContaining({ type: 'landing' }));
  });

  it('reaches the analytical peak in vertical_throw', async () => {
    const config = getDefaultConfigForExperiment('vertical_throw');
    const scenario = createExperimentScenario('vertical_throw', config);
    if (!(scenario instanceof ProjectileMotionScenario)) {
      throw new Error('vertical_throw must use ProjectileMotionScenario.');
    }
    scenarios.push(scenario);
    await scenario.initialize();
    scenario.start();

    let peak = scenario.projectileState!;
    for (let index = 0; index < 185; index += 1) {
      scenario.step();
      const state = scenario.projectileState!;
      if (Math.abs(state.velocity.y) < Math.abs(peak.velocity.y)) peak = state;
    }

    const speed = config.initialVelocity;
    const gravity = config.gravity;
    if (typeof speed !== 'number' || typeof gravity !== 'number') {
      throw new Error('Vertical throw schema values must be numbers.');
    }
    const expectedPeakHeight = speed ** 2 / (2 * gravity) + 0.18;
    expect(Math.abs(peak.velocity.y)).toBeLessThan(0.1);
    expect(Math.abs(peak.position.y - expectedPeakHeight)).toBeLessThan(0.1);
  });

  it('matches elevated_projectile flight time and range', async () => {
    const config = getDefaultConfigForExperiment('elevated_projectile');
    const scenario = createExperimentScenario('elevated_projectile', config);
    if (!(scenario instanceof ProjectileMotionScenario)) {
      throw new Error('elevated_projectile must use ProjectileMotionScenario.');
    }
    scenarios.push(scenario);
    await scenario.initialize();
    scenario.start();
    scenario.step(600);

    const speed = config.initialVelocity;
    const launchAngle = config.launchAngle;
    const height = config.initialHeight;
    const gravity = config.gravity;
    if (
      typeof speed !== 'number' ||
      typeof launchAngle !== 'number' ||
      typeof height !== 'number' ||
      typeof gravity !== 'number'
    ) {
      throw new Error('Elevated projectile schema values must be numbers.');
    }
    const angle = launchAngle * Math.PI / 180;
    const verticalSpeed = speed * Math.sin(angle);
    const expectedLandingTime = (
      verticalSpeed + Math.sqrt(verticalSpeed ** 2 + 2 * gravity * height)
    ) / gravity;
    const expectedRange = speed * Math.cos(angle) * expectedLandingTime;
    const landing = scenario.drainEvents().find((event) => event.type === 'landing');

    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(landing).toBeDefined();
    expect(Math.abs(landing!.simulationTime - expectedLandingTime)).toBeLessThan(1 / 60);
    expect(Math.abs(scenario.projectileState!.position.x - expectedRange)).toBeLessThan(0.2);
  });
});
