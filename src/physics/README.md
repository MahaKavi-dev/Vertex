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
scenario.stop();
scenario.dispose();
unsubscribe();
```

Valid lifecycle flow is `EDITING → READY → RUNNING → PAUSED → RUNNING → COMPLETED`.
`reset()` rebuilds the original bodies and returns an initialized runtime to `READY`; it also clears queued events. `stop()` prevents further stepping until the runtime is initialized again, while `dispose()` permanently releases the Rapier world. Invalid lifecycle operations and stepping outside `RUNNING` throw clear errors. `ProjectileMotionScenario` completes on projectile-ground collision by default or at the configured duration. M3 retains ownership of validation, measurements, time-series collection, and `ExperimentResult` creation.
