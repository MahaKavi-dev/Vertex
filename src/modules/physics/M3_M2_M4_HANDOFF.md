# M3 handoff contracts

## M2

- `objectId: string`, `simulationTime: number`, `position: Vector3`, `velocity: Vector3`, `acceleration: Vector3` on every runtime state.
- `mass: number` associated with every dynamic object.
- Landing event `{ type: "landing", time: number, objectId: string, preImpact: { position, velocity, mass, simulationTime } }`.
- Collision event with `preImpact` and `postImpact` state arrays containing object ID, time, position, velocity, and mass.
- Incline telemetry `{ objectId, time, distanceAlongSlope }`.
- Energy completion telemetry containing start/halfway/end states and a final completion event.
- Stable factory access to registered energy scenarios without changing the M3 measurement API.

## M4

- Timestamped RK4 samples with `objectId`, `time`, `position`, `velocity`, optional `angle`, and optional `angularVelocity`.
- Numerical completion event with final sample and completion reason.
- Adapter returning the same measurement input shape used by M3 simulation extractors.
