# Vertex Physics runtime

`VertexPhysics` is the application boundary over Rapier. It exposes renderer-safe snapshots and events, never Rapier handles. M1 should advance it from a fixed-step accumulator and render `PhysicsObjectState`; M3 can consume raw snapshots/events to build measurements and results.

## Projectile Motion usage

```ts
import { ProjectileMotionScenario } from '../physics';
import type { ProjectileMotionConfig } from '../modules/physics/types/experiment';

const scenario = new ProjectileMotionScenario(
	config satisfies ProjectileMotionConfig,
	undefined,
	{ fixedTimeStep: 1 / 60, duration: 10 },
);
await scenario.initialize();          // READY
scenario.start();                     // RUNNING

scenario.step();
const snapshot = scenario.snapshot;   // state for rendering
const events = scenario.drainEvents(); // raw collision events for M3
const unsubscribe = scenario.physics.subscribe((next) => render(next));

scenario.pause();
scenario.resume();
scenario.reset();                     // initial bodies, velocities, time, and READY restored
scenario.restart();                   // reset and immediately enter RUNNING
scenario.stop();
scenario.dispose();
unsubscribe();
```

The runtime advances only when `step()` is called, and every call uses the configured fixed timestep (default `1 / 60` seconds). `simulationTime` is the physics clock; rendering and measurement sampling may consume snapshots without owning that clock.

## Registered scenarios

VERTEX currently has 25 connected experiment scenarios plus the `sandbox` scenario. The registered IDs are: `horizontal_projectile`, `angled_projectile`, `vertical_throw`, `elevated_projectile`, `falling_object`, `constant_force`, `different_masses`, `opposing_forces`, `frictionless_incline`, `incline_with_friction`, `critical_angle`, `projectile_motion`, `work_done`, `potential_to_kinetic`, `spring_potential`, `elastic_collision`, `inelastic_collision`, `ball_vs_wall`, `uniform_circular_motion`, `rotational_motion`, `torque_and_balance`, `lever_experiment`, `spring_mass_oscillator`, `simple_pendulum`, `damped_oscillation`, `wave_motion`, and `sandbox`.

Valid lifecycle flow is `EDITING → READY → RUNNING → PAUSED → RUNNING → COMPLETED`. `STOPPED` is terminal until `initialize()` is called again. `reset()` rebuilds the original bodies, velocities, and rotations, clears events, resets time to zero, and returns an initialized runtime to `READY`; `restart()` performs the same reset and immediately starts it. `dispose()` permanently releases the Rapier world. Invalid lifecycle operations and stepping outside `RUNNING` throw clear errors.

Projectile Motion uses SI units, constant configured gravity, and no drag when `airResistance` is zero. The projectile starts with its center one radius above the ground plus `initialHeight`. Ground contact is the projectile center reaching its radius while moving downward; the scenario emits one `landing` event and completes, while any Rapier collision events remain available. Final snapshots remain readable after completion. M3 retains ownership of validation, measurements, time-series collection, and `ExperimentResult` creation.
