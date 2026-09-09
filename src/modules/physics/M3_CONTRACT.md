# M3 — Experiment / Validation Contract

## V1 scope

M3 owns ideal projectile validation, analytical measurements, M2 snapshot analysis, comparison, and reproducibility metadata construction. M3 does not render, step Rapier, collect live snapshots, or persist results.

V1 accepts only `airResistance === 0`. Every configuration field must be finite; `NaN`, `Infinity`, positive drag, and negative drag are invalid during `validateProjectileMotionConfig`, before an experiment is created.

## M2 input contract

M3 accepts `PhysicsObjectState[]` through `createTimeSeriesFromPhysicsStates(states, heightReference, events)`.

- `states` are chronological M2 projectile states.
- `events` may be raw M2 `PhysicsEvent[]`. M3 carries `landing` and `collision` events into its `TimeSeries`.
- `heightReference.colliderRadius` is optional. Supply it when M2 reports collider-center positions; M3 then stores `height = position.y - colliderRadius`. Omit it only when incoming `position.y` is already experiment/reference height.

M2's current `ProjectileMotionScenario` creates the projectile at `initialHeight + 0.18` with a ball collider of radius `0.18`. Therefore callers consuming that scenario must pass `{ colliderRadius: 0.18 }`; M3 measurements then represent projectile-bottom/reference height, matching `initialHeight`, the analytical maximum height, and ground level. M3 does not infer or hard-code the radius.

## Flight-time priority

1. A finite `landing` event timestamp is authoritative and becomes flight time.
2. Without that event, M3 searches snapshots after the initial one for the existing ±0.1 m return-to-`initialHeight` window.
3. If no landing is present in supplied snapshots, M3 reports the final snapshot time as the current sampled duration. It must not be interpreted as a confirmed completed flight.

This preserves useful behavior for zero-degree, zero-velocity, elevated, low-velocity, and incomplete runs while ensuring M2's actual ground-impact timestamp wins when supplied.

## Runtime status

**Runtime connected: NO — missing integration point: `src/three/physics/PhysicsSimulation.ts` / `src/three/objects/Projectile.tsx`.** The live renderer currently retains only the latest `PhysicsObjectState`, updates UI time, and calls `completeSimulation`; it does not retain a state history, drain scenario events, call M3 conversion/analysis, or create an `ExperimentResult`.

Required M1/M2 integration after each run:

```ts
const timeSeries = createTimeSeriesFromPhysicsStates(
  projectileStates,
  { colliderRadius: 0.18 },
  scenario.drainEvents(),
);
const measurements = timeSeries && extractMeasurementsFromSimulation(
  timeSeries,
  config.initialHeight,
);
```

The integration owner must collect every returned projectile state while the scenario steps and preserve drained events. M3 remains ready to analyze those real inputs. No M1/M2 implementation was changed by M3.

## Reproducibility metadata

`createExperimentMetadataFromSimulation(config, timeSeries, run)` creates metadata from a supplied real run:

- configuration: M3 input configuration
- duration and snapshot count: supplied `TimeSeries`
- analytical measurements: M3 calculation from that configuration
- run ID, timestamp, fixed timestep, and notes: included only when supplied by the caller

M3 does not generate IDs or timestamps. `runId` and `timestamp` are optional because the current runtime has no upstream source for them. Metadata construction is ready, but live metadata population is **not occurring** until the missing runtime integration supplies a completed run.

## Tests and verification

The M3 test command is `npx vitest run src/modules/physics/tests`. Current source contains five M3 test files; the final review run passed **121/121** tests. The full project run passed **155/155** tests across eight files. `npm run typecheck` passed. Do not use historical Day 5 counts previously listed in this document.

Coverage includes V1 drag validation, landing-event priority and fallbacks, zero-degree/zero-velocity/elevated/incomplete trajectories, M2 center-to-reference-height conversion, raw M2 event/state conversion, measurement extraction, comparison, and real-run metadata inputs.

## Public API

```ts
import {
  createTimeSeriesFromPhysicsStates,
  extractMeasurementsFromSimulation,
  createExperimentMetadataFromSimulation,
  validateProjectileMotionConfig,
} from "@/modules/physics";
```

`ExperimentResult` remains the frozen V1 analytical storage contract. M4 owns persistence; attaching simulation comparison or metadata to a persisted payload requires an M4-owned schema/storage decision.
