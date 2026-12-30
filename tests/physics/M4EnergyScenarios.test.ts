import { afterEach, describe, expect, it } from 'vitest';
import {
  PotentialToKineticScenario,
  SpringPotentialScenario,
  WorkDoneScenario,
} from '../../src/physics/scenarios/energy';
import type { NumericalScenario } from '../../src/physics/numerical/NumericalScenario';
import { createExperimentScenario, GenericPhysicsScenario } from '../../src/physics';

const scenarios: NumericalScenario[] = [];

async function runToCompletion<T extends NumericalScenario>(scenario: T): Promise<T> {
  scenarios.push(scenario);
  await scenario.initialize();
  scenario.start();
  for (let step = 0; step < 100_000 && scenario.lifecycle === 'RUNNING'; step += 1) {
    scenario.step();
  }
  expect(scenario.lifecycle).toBe('COMPLETED');
  return scenario;
}

afterEach(() => {
  scenarios.splice(0).forEach((scenario) => scenario.dispose());
});

describe('M4 energy scenarios', () => {
  it('registers all three energy IDs to their numerical scenarios', () => {
    expect(createExperimentScenario('work_done', {})).toBeInstanceOf(WorkDoneScenario);
    expect(createExperimentScenario('potential_to_kinetic', {})).toBeInstanceOf(PotentialToKineticScenario);
    expect(createExperimentScenario('spring_potential', {})).toBeInstanceOf(SpringPotentialScenario);
    expect(createExperimentScenario('spring_potential', {})).not.toBeInstanceOf(GenericPhysicsScenario);
  });

  it('stops work_done at the configured path displacement and reports kinetic energy', async () => {
    const distance = 10;
    const force = 100;
    const angle = 60;
    const scenario = await runToCompletion(new WorkDoneScenario({ force, distance, angle }));
    const finalSample = scenario.getNumericalSamples().at(-1)!;

    expect(Math.abs(finalSample.channels!.displacementAlongPath - distance) / distance).toBeLessThan(0.01);
    const expectedWork = force * Math.cos((angle * Math.PI) / 180) * distance;
    expect(Math.abs(finalSample.channels!.kineticEnergy - expectedWork) / expectedWork).toBeLessThan(0.02);
    expect(scenario.getNumericalCompletion()?.reason).toBe('configured displacement reached');
  });

  it('keeps gravitational potential plus kinetic energy within 2% through the fall', async () => {
    const scenario = await runToCompletion(new PotentialToKineticScenario({
      mass: 3,
      initialHeight: 15,
      gravity: 9.81,
    }));
    const samples = scenario.getNumericalSamples();
    const initialEnergy = samples[0].channels!.potentialEnergy;

    for (const sample of samples) {
      const totalEnergy = sample.channels!.potentialEnergy + sample.channels!.kineticEnergy;
      expect(Math.abs(totalEnergy - initialEnergy) / initialEnergy).toBeLessThan(0.02);
    }
    expect(samples.at(-1)?.channels?.potentialEnergy).toBe(0);
    const expectedImpactSpeed = Math.sqrt(2 * 9.81 * 15);
    expect(Math.abs(Math.abs(samples.at(-1)!.velocity.y) - expectedImpactSpeed) / expectedImpactSpeed)
      .toBeLessThan(0.02);
  });

  it('launches spring_potential within 3% of the analytical speed and completes at natural length', async () => {
    const springConstant = 200;
    const displacement = 0.5;
    const mass = 2;
    const scenario = await runToCompletion(new SpringPotentialScenario({
      springConstant,
      displacement,
      mass,
    }));
    const finalSample = scenario.getNumericalSamples().at(-1)!;
    const expectedSpeed = displacement * Math.sqrt(springConstant / mass);

    expect(Math.abs(Math.abs(finalSample.velocity.x) - expectedSpeed) / expectedSpeed).toBeLessThan(0.03);
    expect(finalSample.channels?.displacement).toBe(0);
    expect(scenario.getNumericalCompletion()?.reason).toBe('block left the spring at its natural length');
  });

  it('sweeps work_done force, distance, angle, and mass across their configured limits', async () => {
    const forceLow = await runToCompletion(new WorkDoneScenario({
      force: 0, distance: 10, angle: 0, mass: 2,
    }));
    const forceHigh = await runToCompletion(new WorkDoneScenario({
      force: 5000, distance: 10, angle: 0, mass: 2,
    }));
    const distanceLow = await runToCompletion(new WorkDoneScenario({
      force: 100, distance: 0, angle: 0, mass: 2,
    }));
    const distanceHigh = await runToCompletion(new WorkDoneScenario({
      force: 100, distance: 500, angle: 0, mass: 2,
    }));
    const angleLow = await runToCompletion(new WorkDoneScenario({
      force: 100, distance: 10, angle: 0, mass: 2,
    }));
    const angleHigh = await runToCompletion(new WorkDoneScenario({
      force: 100, distance: 10, angle: 90, mass: 2,
    }));
    const massLow = await runToCompletion(new WorkDoneScenario({
      force: 100, distance: 10, angle: 0, mass: 0.1,
    }));
    const massHigh = await runToCompletion(new WorkDoneScenario({
      force: 100, distance: 10, angle: 0, mass: 100,
    }));
    const kineticEnergy = (scenario: WorkDoneScenario) =>
      scenario.getNumericalSamples().at(-1)!.channels!.kineticEnergy;

    expect(kineticEnergy(forceHigh)).toBeGreaterThan(kineticEnergy(forceLow));
    expect(kineticEnergy(distanceHigh)).toBeGreaterThan(kineticEnergy(distanceLow));
    expect(kineticEnergy(angleHigh)).toBeLessThan(kineticEnergy(angleLow));
    expect(massHigh.getNumericalSamples().at(-1)!.velocity.x)
      .toBeLessThan(massLow.getNumericalSamples().at(-1)!.velocity.x);
  });

  it('sweeps potential_to_kinetic and spring_potential settings across configured limits', async () => {
    const fallMassLow = await runToCompletion(new PotentialToKineticScenario({
      mass: 0.1, initialHeight: 15, gravity: 9.81,
    }));
    const fallMassHigh = await runToCompletion(new PotentialToKineticScenario({
      mass: 100, initialHeight: 15, gravity: 9.81,
    }));
    const fallHeightLow = await runToCompletion(new PotentialToKineticScenario({
      mass: 1, initialHeight: 0.1, gravity: 9.81,
    }));
    const fallHeightHigh = await runToCompletion(new PotentialToKineticScenario({
      mass: 1, initialHeight: 500, gravity: 9.81,
    }));
    const fallGravityLow = await runToCompletion(new PotentialToKineticScenario({
      mass: 1, initialHeight: 15, gravity: 0.1,
    }));
    const fallGravityHigh = await runToCompletion(new PotentialToKineticScenario({
      mass: 1, initialHeight: 15, gravity: 50,
    }));
    const springConstantLow = await runToCompletion(new SpringPotentialScenario({
      springConstant: 1, displacement: 0.5, mass: 2,
    }));
    const springConstantHigh = await runToCompletion(new SpringPotentialScenario({
      springConstant: 5000, displacement: 0.5, mass: 2,
    }));
    const springDisplacementLow = await runToCompletion(new SpringPotentialScenario({
      springConstant: 200, displacement: 0.01, mass: 2,
    }));
    const springDisplacementHigh = await runToCompletion(new SpringPotentialScenario({
      springConstant: 200, displacement: 5, mass: 2,
    }));
    const springMassLow = await runToCompletion(new SpringPotentialScenario({
      springConstant: 200, displacement: 0.5, mass: 0.1,
    }));
    const springMassHigh = await runToCompletion(new SpringPotentialScenario({
      springConstant: 200, displacement: 0.5, mass: 50,
    }));
    const impactSpeed = (scenario: PotentialToKineticScenario) =>
      Math.abs(scenario.getNumericalSamples().at(-1)!.velocity.y);
    const impactEnergy = (scenario: PotentialToKineticScenario) =>
      scenario.getNumericalSamples().at(-1)!.channels!.kineticEnergy;
    const launchSpeed = (scenario: SpringPotentialScenario) =>
      Math.abs(scenario.getNumericalSamples().at(-1)!.velocity.x);

    expect(impactEnergy(fallMassHigh)).toBeGreaterThan(impactEnergy(fallMassLow));
    expect(impactSpeed(fallHeightHigh)).toBeGreaterThan(impactSpeed(fallHeightLow));
    expect(impactSpeed(fallGravityHigh)).toBeGreaterThan(impactSpeed(fallGravityLow));
    expect(launchSpeed(springConstantHigh)).toBeGreaterThan(launchSpeed(springConstantLow));
    expect(launchSpeed(springDisplacementHigh)).toBeGreaterThan(launchSpeed(springDisplacementLow));
    expect(launchSpeed(springMassHigh)).toBeLessThan(launchSpeed(springMassLow));
  });
});
