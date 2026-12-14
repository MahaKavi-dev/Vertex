# Physics telemetry contract

All values use SI units. Channel values are finite, simulation-derived scalars; a channel that does not apply is omitted, never represented by `0` or `NaN`. An absent channel is unavailable, not a theory value.

## Channels

| Channel | Unit | M2 experiments |
| --- | --- | --- |
| `angle` | rad | `horizontal_projectile`, `angled_projectile`, `vertical_throw`, `elevated_projectile`, `frictionless_incline`, `incline_with_friction`, `critical_angle` |
| `angularVelocity` | rad/s | None of M2's 14 Rapier experiments |
| `kineticEnergy` | J | All M2 Rapier experiments, measured for each applicable moving body |
| `potentialEnergy` | J | `horizontal_projectile`, `angled_projectile`, `vertical_throw`, `elevated_projectile`, `falling_object`, `different_masses`, `frictionless_incline`, `incline_with_friction`, `critical_angle` |
| `springEnergy` | J | None of M2's 14 Rapier experiments |
| `distanceAlongPath` | m | `frictionless_incline`, `incline_with_friction`, `critical_angle`; distance along the slope from the block's start |

`angle` is the projectile launch angle or incline angle, as applicable. `angularVelocity` is a scalar magnitude in rad/s.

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
  reason: string;
}
```

Events are emitted on the first fixed step that detects the event condition: landing at first ground contact, collision at first contact of a body pair, `slip_start` when downhill motion first begins, and completion when its end condition is first met. Each event occurrence is emitted once; a non-sliding block emits no `slip_start`.

## Implementation status

Already present: fixed-step Rapier scenarios, object snapshots, and basic landing, collision, and completion event types. These events do not yet carry the payloads above; landing does not capture pre-impact state, and `slip_start` is not emitted.

New contract work: the optional channel record and typed payloads, the channel publication listed above, pre-impact and collision velocity data, `slip_start`, and a completion reason. The Rapier 0.19.3 initialization currently prints its deprecated-parameters warning from the library; the existing initialization call is retained pending the Part 2 foundation work.
