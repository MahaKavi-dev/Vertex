# VERTEX Project Status

## Overall status

- The repository contains an implemented React/TypeScript frontend and a physics runtime with 25 registry entries.
- The Physics module is the only laboratory domain with substantial implemented source and automated coverage.
- `npm test` passed: 46 test files and 571 tests.
- `npm run typecheck` passed.
- An end-to-end browser smoke run was **not** performed during this inspection.
- A production build was **not** verified during this inspection.
- Supabase deployment state, live environment credentials, database contents, and AI-provider availability are unknown.

## Laboratory modules

| Module | Source evidence | Status |
|---|---|---|
| Physics | 25 experiment definitions, physics scenarios, 3D lab, analytical calculations, tests | Partially implemented; verified at source and unit/integration test level |
| Chemistry | `src/modules/chemistry/DESIGN_NOTE.md` and `reactions.json` | Design/data-only evidence; UI and runtime status unknown |
| Mechanics | Mechanics-like experiments are represented inside the Physics registry (inclines, dynamics, momentum, rotation, torque) | No separate Mechanics module route or module directory was found |
| Biology | No source implementation or route was found | Pending / unknown |

## Experiment completion status

The source does not use a single explicit `completed` field for experiments. The registry status values are `connected`, `ui_ready`, and `coming_soon`.

### Verified by automated tests and source

All 25 entries are present in `EXPERIMENT_REGISTRY`. The registry test suite and scenario tests passed. This verifies registry and scenario behavior in the local test environment, not that every experiment has been scientifically validated in a live browser or against external reference data.

The 25 registered IDs are:

- Horizontal Projectile
- Angled Projectile
- Vertical Throw
- Elevated Projectile
- Falling Object
- Constant Force
- Different Masses
- Opposing Forces
- Frictionless Incline
- Incline with Friction
- Critical Angle
- Work Done
- Potential to Kinetic
- Spring Potential
- Elastic Collision
- Inelastic Collision
- Ball vs Wall
- Uniform Circular Motion
- Rotational Motion
- Torque and Balance
- Lever Experiment
- Spring-Mass Oscillator
- Simple Pendulum
- Damped Oscillation
- Wave Motion

`README.md` also describes Phase 2 as exposing all 25 registry experiments through the experiment workflow.

### Under development

- Scientific runtime details for the 25 registered physics experiments are not uniformly complete. `src/modules/physics/M3_RUNTIME_DEPENDENCIES.md` marks 25 experiments as blocked for missing M2/M4/M3 telemetry, although later source and tests contain analytical and numerical scenario implementations.
- The mismatch between the runtime-dependency document and later scenario/test implementations requires team-lead confirmation.
- Biology implementation is not present.
- Chemistry implementation is not present in the application routes.
- A separate Mechanics module route is not present.

### Pending

- A live browser Playwright smoke test was not run.
- A production build was not run.
- Live Supabase schema deployment and RLS behavior are unknown.
- Live AI Edge Function deployment and provider keys are unknown.
- External scientific validation of individual calculations is unknown.
- Chemistry UI/runtime scope is unknown.
- Biology module scope is unknown.

## Known technical problems

1. `npm test` emits repeated Rapier deprecation warnings recommending initialization by object argument rather than deprecated positional parameters.
2. `README.md` has overlapping status sections; some documentation describes only one implemented projectile scenario while later sections describe all 25 as Phase 2 work.
3. `src/modules/physics/M3_RUNTIME_DEPENDENCIES.md` may be stale; a runtime dependency matrix in that file labels experiments blocked even though scenario and test code now exist.
4. The Supabase client uses placeholder URL/key values when environment variables are absent.
5. Environment/provider configuration and deployment status are not verifiable from source alone.
