# Physics telemetry contract

All values use SI units. Channel values are finite, simulation-derived scalars. A channel that does not apply is omitted, never represented by `0` or `NaN`. An absent channel is unavailable, not a theory value.

## Channels

| Channel | Unit | Meaning |
| --- | --- | --- |
| `angle` | rad | Measured ramp angle for inclines (it changes over time in `critical_angle`) or measured body/joint rotation for M4 experiments. |
| `angularVelocity` | rad/s | Signed angular velocity about the axis of rotation. |
| `kineticEnergy` | J | System total of translational and rotational kinetic energy at the snapshot level. |
| `potentialEnergy` | J | System total gravitational potential energy at the snapshot level. |
| `springEnergy` | J | System total spring potential energy at the snapshot level. |
| `distanceAlongPath` | m | Distance travelled along the slope from the block's starting point. |

`angle` is not emitted for projectile experiments. Projectile launch angles remain configuration values, not telemetry channels.

At snapshot level, `kineticEnergy`, `potentialEnergy`, and `springEnergy` are system totals. Per-body values remain in `PhysicsObjectState.channels`/object state where applicable.

For potential energy, the zero reference is the ground surface at `y = 0`. It is computed from each body's center-of-mass height above that surface. Collider radius is not included or subtracted: the center-of-mass `y` coordinate is the height used in the calculation.

## Event payloads

Payloads are in `PhysicsEvent.data`; existing common event fields remain unchanged.

```ts
landing: {
  preImpact: {
    simulationTime: number; // s
    position: Vector3;      // m
    velocity: Vector3;      // m/s
  };
}

collision: {
  bodies: string[]; // the colliding object IDs
  velocitiesBefore: Record<string, Vector3>; // m/s, keyed by object ID
  velocitiesAfter: Record<string, Vector3>;  // m/s, keyed by object ID
}

slip_start: {
  angle: number; // rad, ramp angle on the first step the block moves
}

completion: {
  reason: 'ground-impact'
    | 'maximum-simulation-duration'
    | 'duration-reached'
    | 'both-bodies-landed'
    | 'force too small to move'
    | 'block began sliding'
    | 'maximum ramp angle reached'
    | 'block does not slide'
    | 'block reached end of incline';
}
```

For `collision.velocitiesBefore`, each value is the body's velocity at the fixed step before the collision step. `collision.velocitiesAfter` is the velocity sampled after that fixed-step integration in which contact ends and the pair separates, on the contact `stopped` event.

`slip_start` uses a downhill speed threshold of `velocityAlongSlope > 1e-8 m/s`. In `critical_angle`, the ramp tilt rate is `2 degrees/s`, from `0 deg` toward `89 deg`.

Channels live at snapshot level as `PhysicsSnapshot.channels?: Record<string, number>` and are sampled on every fixed step. Per-body channel values remain in `PhysicsObjectState.channels`. An absent channel means unavailable, never `0` or `NaN`.

Events are emitted on the first fixed step that detects the event condition: landing at first ground contact, collision at first contact or separation of a body pair, `slip_start` when the downhill-speed threshold is first crossed, and completion when its end condition is first met. Each event occurrence is emitted once; a non-sliding block emits no `slip_start`.

## Implementation status

The branch `m2/rapier-foundation` implements:

- Landing events include `preImpact` with `simulationTime`, `position`, and `velocity`.
- `PhysicsObjectState.mass` is available in kilograms on snapshots.
- `ExperimentScenario.advance(dtSeconds)` advances by fixed simulation steps.
- Dynamic bodies enable Rapier CCD.
- Ground bodies use thick cuboid colliders.

Still new in the telemetry contract/type surface:

- the optional snapshot channels record;
- collision before/after velocities;
- `slip_start`;
- the fixed completion reason list;
- `distanceAlongPath`.
