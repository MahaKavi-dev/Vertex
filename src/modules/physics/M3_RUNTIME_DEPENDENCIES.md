# M3 runtime dependency matrix

The current M3 time-series contract supplies timestamped position, velocity, acceleration, height, distance, speed, and landing/collision markers. It does not yet supply mass-bearing states, pre-impact states, energy milestones, or RK4 samples.

| Experiment | Required measurements | Available fields | Missing fields | Status |
|---|---|---|---|---|
| horizontal_projectile | flight time, landing range, impact speed | snapshots, landing time/distance | pre-impact speed | BLOCKED |
| angled_projectile | flight time, range, max height, impact speed | snapshots, landing time/distance | pre-impact speed | BLOCKED |
| vertical_throw | max height, time to top, flight time, impact speed | snapshots, landing time | pre-impact speed | BLOCKED |
| elevated_projectile | flight time, landing range, max height, impact speed | snapshots, landing time/distance | pre-impact speed | BLOCKED |
| falling_object | fall time, impact speed | snapshots, landing time | pre-impact speed | BLOCKED |
| constant_force | acceleration, final velocity, displacement | snapshots, velocity/position | applied-force telemetry | BLOCKED |
| different_masses | per-object time, speed, momentum | snapshots | mass-bearing states, object mapping | BLOCKED |
| opposing_forces | net force, acceleration, velocity, displacement | snapshots, acceleration | applied-force telemetry | BLOCKED |
| frictionless_incline | acceleration, along-slope distance, speed, time | snapshots | along-slope coordinate | BLOCKED |
| incline_with_friction | acceleration, distance, speed, time | snapshots | along-slope coordinate, slide state | BLOCKED |
| critical_angle | threshold angle, slide event | snapshots | slide threshold event | BLOCKED |
| work_done | work, final speed, elapsed time | snapshots | mass and energy milestones | BLOCKED |
| potential_to_kinetic | potential, kinetic, total energy at milestones | snapshots | mass and milestone contract | BLOCKED |
| spring_potential | stored energy, launch speed | snapshots | spring force/energy and completion event | BLOCKED |
| elastic_collision | post velocities, momentum, kinetic energy | collision marker | pre/post states and masses | BLOCKED |
| inelastic_collision | shared velocity, energy lost | collision marker | pre/post states and masses | BLOCKED |
| ball_vs_wall | pre-impact and rebound speed | collision marker | pre/post states and restitution telemetry | BLOCKED |
| uniform_circular_motion | centripetal acceleration, period | none specific | numerical samples and completion | BLOCKED |
| rotational_motion | angular velocity, angle | none specific | numerical angular samples | BLOCKED |
| torque_and_balance | torque and equilibrium | none specific | hinge state and force telemetry | BLOCKED |
| lever_experiment | effort/load torque, mechanical advantage | none specific | hinge state and force telemetry | BLOCKED |
| spring_mass_oscillator | period and amplitude | none specific | RK4 samples and completion | BLOCKED |
| simple_pendulum | period and amplitude | none specific | RK4 samples and completion | BLOCKED |
| damped_oscillation | damped period, amplitude, settling time | none specific | RK4 samples and completion | BLOCKED |
| wave_motion | wave speed, period, wave number, angular frequency | analytical configuration only | sampled wave output | BLOCKED |

The structural specification and analytical tests are not runtime evidence.

## Verified owner contract

The actual M2 `PhysicsSnapshot` contains `objects: PhysicsObjectState[]` with `objectId`, `position`, `velocity`, `acceleration`, `force`, `simulationTime`, lifecycle fields, and landing flags. It does **not** contain mass. M2 `PhysicsEvent.data` is an untyped record; the current landing event does not guarantee `preImpact`, distance, or velocity fields.

M3 requests the following additions from M2:

```ts
type LandingData = {
  objectId: string;
  preImpact: { simulationTime: number; position: Vector3; velocity: Vector3; mass: number };
  distance?: number;
};
```

Collision measurements require pre/post state arrays with the same fields. Incline measurements require `distanceAlongSlope` in metres. Energy measurements require mass-bearing start/halfway/end samples. These are M2-owned runtime changes; M3 must not infer them from formulas or Rapier internals.

M4 must provide timestamped numerical samples containing `objectId`, `time`, `position`, `velocity`, optional `angle`, and optional `angularVelocity`, plus a completion marker. Until those adapters exist, the five RK4 experiments and wave runtime verification remain blocked.
