import { afterEach, describe, expect, it } from 'vitest';
import { createExperimentScenario } from '../../src/physics';
import { NumericalScenario } from '../../src/physics/numerical/NumericalScenario';
import { HingeScenario } from '../../src/physics/scenarios/numerical/HingeScenario';
import { RotationalMotionScenario } from '../../src/physics/scenarios/numerical/rotationalMotionScenario';
import { SimplePendulumScenario } from '../../src/physics/scenarios/numerical/simplePendulumScenario';
import { SpringMassOscillatorScenario } from '../../src/physics/scenarios/numerical/springMassOscillatorScenario';
import { UniformCircularMotionScenario } from '../../src/physics/scenarios/numerical/uniformCircularMotionScenario';

const numericalScenarios: NumericalScenario[] = [];
const hingeScenarios: HingeScenario[] = [];

afterEach(() => {
  numericalScenarios.splice(0).forEach((scenario) => scenario.dispose());
  hingeScenarios.splice(0).forEach((scenario) => scenario.dispose());
});

describe('M4 numerical telemetry channels', () => {
  it('keeps undamped spring oscillator energy drift below 0.1% over five periods', async () => {
    const scenario = new SpringMassOscillatorScenario({
      mass: 2,
      springConstant: 100,
      amplitude: 0.5,
    });
    numericalScenarios.push(scenario);
    await scenario.initialize();
    scenario.start();
    scenario.step(270);

    const samples = scenario.getNumericalSamples();
    const initialEnergy = samples[0].channels!.springEnergy +
      samples[0].channels!.kineticEnergy;
    const maximumRelativeDrift = Math.max(...samples.map((sample) => {
      const energy = sample.channels!.springEnergy + sample.channels!.kineticEnergy;
      return Math.abs(energy - initialEnergy) / initialEnergy;
    }));

    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(maximumRelativeDrift).toBeLessThan(0.001);
    expect(samples.every((sample) => 'displacement' in sample.channels!)).toBe(true);
  });

  it('keeps the circular-motion radius within 0.5% for two revolutions', async () => {
    const scenario = new UniformCircularMotionScenario({ radius: 5, speed: 10 });
    numericalScenarios.push(scenario);
    await scenario.initialize();
    scenario.start();
    scenario.step(380);

    const radii = scenario.getNumericalSamples().map((sample) =>
      Math.hypot(sample.position.x, sample.position.y - 1),
    );
    expect(scenario.lifecycle).toBe('COMPLETED');
    expect(Math.max(...radii.map((radius) => Math.abs(radius - 5) / 5))).toBeLessThan(0.005);
    expect(scenario.getNumericalSamples().every((sample) =>
      Number.isFinite(sample.channels?.angle) &&
      Number.isFinite(sample.channels?.angularVelocity),
    )).toBe(true);
  });

  it('publishes the required channels for rotation, pendulum, and hinge scenarios', async () => {
    const rotation = new RotationalMotionScenario({ torque: 20, inertia: 4, duration: 1 });
    const pendulum = new SimplePendulumScenario({ length: 2, gravity: 9.81, initialAngle: 15 });
    numericalScenarios.push(rotation, pendulum);
    await Promise.all([rotation.initialize(), pendulum.initialize()]);
    rotation.start();
    pendulum.start();
    rotation.step(1);
    pendulum.step(1);

    expect(rotation.getNumericalSamples()[0].channels).toMatchObject({
      angle: 0,
      angularVelocity: 0,
      kineticEnergy: 0,
    });
    expect(pendulum.getNumericalSamples()[0].channels).toMatchObject({
      displacement: expect.any(Number),
      potentialEnergy: expect.any(Number),
      kineticEnergy: 0,
    });

    const hinge = createExperimentScenario('torque_and_balance', {
      mass1: 2,
      mass2: 2,
      distance1: 1,
      distance2: 1,
      gravity: 9.81,
    });
    if (!(hinge instanceof HingeScenario)) throw new Error('Expected the M4 hinge scenario.');
    hingeScenarios.push(hinge);
    await hinge.initialize();
    expect(hinge.getNumericalSamples()[0].channels).toMatchObject({
      angle: 0,
      angularVelocity: 0,
    });
  });
});
