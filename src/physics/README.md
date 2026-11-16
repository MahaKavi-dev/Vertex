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

`step()` advances a requested number of fixed ticks. `advance(dtSeconds)` accumulates real frame time and runs the corresponding fixed ticks (default `1 / 60` seconds); it retains leftover time and caps catch-up at 240 ticks per call. Paused scenarios do not accumulate frame time. `simulationTime` is the physics clock.

## Registered scenarios

VERTEX has 25 connected experiments plus the separate `sandbox` scenario. The
experiment IDs are: `horizontal_projectile`, `angled_projectile`,
`vertical_throw`, `elevated_projectile`, `falling_object`, `constant_force`,
`different_masses`, `opposing_forces`, `frictionless_incline`,
`incline_with_friction`, `critical_angle`, `work_done`,
`potential_to_kinetic`, `spring_potential`, `elastic_collision`,
`inelastic_collision`, `ball_vs_wall`, `uniform_circular_motion`,
`rotational_motion`, `torque_and_balance`, `lever_experiment`,
`spring_mass_oscillator`, `simple_pendulum`, `damped_oscillation`, and
`wave_motion`. `projectile_motion` remains registered as a legacy compatibility
scenario.

The 14 M2-owned experiments use the projectile, dynamics, incline, and collision
scenario families. Each family creates bodies and colliders through
`VertexPhysics`, then measures motion from Rapier snapshots and events. The
generic compatibility scenarios remain for M3's `work_done`,
`potential_to_kinetic`, and `spring_potential`, and M4's `uniform_circular_motion`,
`rotational_motion`, `spring_mass_oscillator`, `simple_pendulum`,
`damped_oscillation`, `wave_motion`, `torque_and_balance`, and `lever_experiment`.
Their owners can remove those branches after registering replacements.

Valid lifecycle flow is `EDITING → READY → RUNNING → PAUSED → RUNNING → COMPLETED`. `STOPPED` is terminal until `initialize()` is called again. `reset()` rebuilds the original bodies, velocities, and rotations, clears events, resets time to zero, and returns an initialized runtime to `READY`; `restart()` performs the same reset and immediately starts it. `dispose()` permanently releases the Rapier world. Invalid lifecycle operations and stepping outside `RUNNING` throw clear errors.

Snapshots use SI units: position in metres, velocity in metres per second, acceleration in metres per second squared, force in newtons, mass in kilograms, simulation time in seconds, and angular velocity in radians per second. The mass field is available on snapshots when supplied by the physics runtime. Energy samples are not included; M3 computes energy from state, mass, height, and gravity.

Projectile Motion uses constant configured gravity and no drag when `airResistance` is zero. On the first downward ground-contact start, the runtime emits one `landing` event with `preImpact: { position, velocity, simulationTime }`; that state is sampled immediately before the contact step. Ground landing completes the default scenario on that step. Collision events report the current simulation time and whether contact started or stopped. The ground is wide and thick, and dynamic bodies use CCD. Every world also has a finite maximum simulation duration (one hour by default). Invalid non-finite motion values fail with a clear error rather than being silently reset.

Revolute joints accept world-space torque in newton-metres. `getRevoluteJointAngle(parentId, childId)` reports the measured relative angle in radians from the connected bodies' rotations.

Rapier 0.19.3 may still print an initialization deprecation warning from inside the library even though M2 passes one options object.

M3 retains ownership of validation, measurements, time-series collection, energy calculations, and `ExperimentResult` creation.
