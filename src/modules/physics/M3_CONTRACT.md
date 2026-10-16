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

**Runtime connected: YES for projectile simulation measurements.** `src/three/physics/PhysicsSimulation.ts` retains every fixed-step projectile state for the run. When the scenario completes, it drains scenario events, converts those states with `{ colliderRadius: 0.18 }`, extracts measurements from the resulting `TimeSeries`, and publishes them to the UI store. `src/three/objects/Projectile.tsx` advances and completes that simulation.

The implemented run analysis follows this flow:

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

This integration reports simulation measurements separately from analytical results. It does not create or persist an `ExperimentResult`; `createGenericExperimentResult` remains an analytical reference factory, and persistence changes remain under M4 ownership.

## Reproducibility metadata

`createExperimentMetadataFromSimulation(config, timeSeries, run)` creates metadata from a supplied real run:

- configuration: M3 input configuration
- duration and snapshot count: supplied `TimeSeries`
- analytical measurements: M3 calculation from that configuration
- run ID, timestamp, fixed timestep, and notes: included only when supplied by the caller

M3 does not generate IDs or timestamps. `runId` and `timestamp` are optional because the current runtime has no upstream source for them. Metadata construction is ready, but live metadata population is **not occurring**; runtime integration currently publishes simulation measurements only.

## Tests and verification

The M3 test command is `npx vitest run src/modules/physics/tests`. M3-focused coverage is in `src/modules/physics/tests`; scenario/runtime comparisons and integration coverage also live under `tests/`. The latest full project run passed **493/493** tests across 28 files. `npm run typecheck`, `npm run lint`, and `npm run build` passed.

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

## Week 1 M3 Scope: Required 11 Experiments

The schema in `src/modules/experiments/experimentConfigSchemas.ts` is the source of truth for defaults, UI steps, and inclusive validation ranges. All measurements use SI units. Every numeric input must be present, finite, and within its declared bounds; unknown experiment IDs are rejected. Analytical calculation returns no measurements for an invalid configuration. `airResistance` is fixed at zero for all four ideal projectile variants.

### Configuration Contracts

| Experiment | Configuration defaults and accepted ranges |
| --- | --- |
| `horizontal_projectile` | `mass`: 2 kg [0.1, 100]; `initialVelocity`: 20 m/s [0, 200]; `launchAngle`: 0° fixed; `gravity`: 9.81 m/s² [0.1, 50]; `initialHeight`: 10 m [0, 500]; `airResistance`: 0 fixed. |
| `angled_projectile` | `mass`: 2 kg [0.1, 100]; `initialVelocity`: 25 m/s [0, 200]; `launchAngle`: 45° [0, 90]; `gravity`: 9.81 m/s² [0.1, 50]; `initialHeight`: 0 m [0, 500]; `airResistance`: 0 fixed. |
| `vertical_throw` | `mass`: 2 kg [0.1, 100]; `initialVelocity`: 30 m/s [0, 200]; `launchAngle`: 90° fixed; `gravity`: 9.81 m/s² [0.1, 50]; `initialHeight`: 0 m [0, 500]; `airResistance`: 0 fixed. |
| `elevated_projectile` | `mass`: 2 kg [0.1, 100]; `initialVelocity`: 20 m/s [0, 200]; `launchAngle`: 30° [0, 90]; `gravity`: 9.81 m/s² [0.1, 50]; `initialHeight`: 15 m [0.1, 500]; `airResistance`: 0 fixed. |
| `falling_object` | `mass`: 5 kg [0.1, 500]; `initialHeight`: 20 m [0, 1000]; `initialVelocity`: 0 m/s downward [0, 100]; `gravity`: 9.81 m/s² [0.1, 50]. |
| `constant_force` | `mass`: 10 kg [0.1, 500]; `appliedForce`: 50 N [0, 2000]; `duration`: 5 s [0.1, 60]; `friction`: 0 [0, 1], coefficient. |
| `different_masses` | `mass1`: 2 kg [0.1, 200]; `mass2`: 10 kg [0.1, 200]; `initialHeight`: 20 m [0, 500]; `gravity`: 9.81 m/s² [0.1, 50]. |
| `opposing_forces` | `mass`: 5 kg [0.1, 200]; `force1`: 100 N [0, 1000]; `force2`: 40 N [0, 1000]; `duration`: 4 s [0.1, 30]. Positive direction is `force1`. |
| `frictionless_incline` | `mass`: 5 kg [0.1, 100]; `angle`: 30° [1, 89]; `length`: 10 m [0.5, 200]; `gravity`: 9.81 m/s² [0.1, 50]; `friction`: 0 fixed. |
| `incline_with_friction` | `mass`: 5 kg [0.1, 100]; `angle`: 35° [1, 89]; `length`: 10 m [0.5, 200]; `friction`: 0.2 [0, 1.5], kinetic coefficient; `gravity`: 9.81 m/s² [0.1, 50]. |
| `critical_angle` | `mass`: 2 kg [0.1, 100]; `staticFriction`: 0.5 [0, 2], static coefficient; `gravity`: 9.81 m/s² [0.1, 50]. |

### Analytical Models and Outputs

| Experiment(s) | Model and assumptions | Measurement IDs and units |
| --- | --- | --- |
| Four projectile variants | With $u_x=v_0\cos\theta$, $u_y=v_0\sin\theta$, solve $y_0+u_yt-\frac12gt^2=0$ for the nonnegative landing time. Apex is $y_0+u_y^2/(2g)$; range is $u_xt_f$; maximum speed is $\max(v_0,\sqrt{v_0^2+2gy_0})$. Flat ground, constant downward gravity, no drag. | `maximum_height` m; `maximum_range` m; `flight_time` s; `maximum_velocity` m/s. |
| `falling_object` | Downward initial speed $u\ge0$: $t=(-u+\sqrt{u^2+2gh})/g$, impact speed $\sqrt{u^2+2gh}$; mass-independent gravity. | `flight_time` s; `impact_velocity` m/s (speed magnitude); `acceleration` m/s² (gravity magnitude). |
| `constant_force` | Horizontal normal force is approximated by $mg$; friction magnitude $\mu mg$. Net drive is $\max(0,F-\mu mg)$ from rest. Then $a=F_{net}/m$, $v=at$, $s=at^2/2$, $W=F_{net}s$. | `acceleration` m/s²; `final_velocity` m/s; `distance_traveled` m; `work_done` J. |
| `different_masses` | Both objects are dropped from rest at the same height, without drag: $t=\sqrt{2h/g}$ and impact speed $\sqrt{2gh}$, independent of mass. | `fall_time` s; `impact_speed` m/s; `acceleration` m/s². |
| `opposing_forces` | Positive direction is `force1`; $F_{net}=F_1-F_2$, $a=F_{net}/m$, $v=at$, signed displacement $s=at^2/2$. `distance_traveled` is the magnitude of that one-direction displacement. | `net_force` N; `acceleration` m/s²; `final_velocity` m/s; `distance_traveled` m. |
| `frictionless_incline` | Block starts from rest and slides downhill: $a=g\sin\theta$, $v=\sqrt{2aL}$, $t=\sqrt{2L/a}$. | `acceleration` m/s²; `final_velocity` m/s; `time_to_bottom` s; `distance_traveled` m. |
| `incline_with_friction` | Kinetic-friction model when sliding downhill: $a=\max(0,g(\sin\theta-\mu_k\cos\theta))$; use the same constant-acceleration ramp equations when $a>0$. If the downhill component cannot overcome friction, the model reports a stationary block and zero travel/time-to-bottom; it does not model uphill initial motion. | `acceleration` m/s²; `final_velocity` m/s; `time_to_bottom` s; `distance_traveled` m. |
| `critical_angle` | Ideal onset of sliding under static friction: $\theta_c=\tan^{-1}(\mu_s)$, reported in degrees. The ideal threshold is independent of mass and gravity. | `critical_angle` °; `static_friction_coeff` dimensionless. |

Every generated result uses the existing `ExperimentResult` envelope: `experiment`, `version: "1.0"`, `status: "completed"`, `calculationModel`, `configuration`, and `measurements` (`id`, `label`, finite `value`, `unit`). The original `projectile_motion` result remains supported with its frozen four-measurement payload. `createGenericExperimentResult` builds analytical expectations only; it does not replace M2 simulation measurements. `validateExperimentResult` checks the shared JSON schema, configuration, exact measurement identifiers/labels/units, and analytical values.

### Scenario Integration and Coverage

M2's `ExperimentScenarioRegistry` has builders for all 11 requested IDs. M2 owns those implementations; M3 scenario comparison tests consume them read-only. `horizontal_projectile` is the only registry item currently marked `connected`. Other entries remain `ui_ready`: M1 currently enables the launch workflow only for the horizontal/projectile route, so scenario-builder availability alone is not end-to-end UI connectivity. The M2 constant-force scenario currently ignores the configured friction coefficient, and its falling-object scenario starts from rest regardless of `initialVelocity`; comparisons therefore use frictionless/rest defaults and do not validate those differing inputs. These require M2 follow-up before claiming those cases are simulation-equivalent.

Focused M3 coverage is in `tests/m3RequiredExperiments.test.ts` (schema/default/input validation and hand-calculated formulas), `tests/m3ExperimentResults.test.ts` (common/legacy result serialization and validation), and `tests/m3ScenarioComparisons.test.ts` (actual available M2 outputs with fixed-step tolerances). The calculation/schema and common-result validations are M3-owned; simulation state remains owned by M2.

`ExperimentResult` remains the frozen V1 analytical storage contract. M4 owns persistence; attaching simulation comparison or metadata to a persisted payload requires an M4-owned schema/storage decision.
