# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## M2 Physics Runtime Day 5

The physics engine remains the source of truth for simulation state. M1 and M3 consume snapshots, trajectory samples, and events rather than Rapier objects directly.

### Clean simulation state

The public M2 state contract exposes application-level values only:

- objectId
- simulationTime
- position
- rotation
- velocity
- angularVelocity
- acceleration
- force
- lifecycleStatus
- isLanded
- isCompleted

This state is returned through the `VertexPhysics` API and is suitable for React rendering, telemetry display, and downstream experiment analysis.

### Trajectory recording

Trajectory sampling is recorded on the fixed simulation clock, not on React render frames. Samples are gathered at the runtime's fixed timestep and are retained until reset. Each sample contains the object's simulation time, position, velocity, acceleration, force, and lifecycle flags.

The runtime stores trajectory data per object and supports exported samples for charts and measurement workflows without creating a second M3-only measurement model.

### Events and landing behavior

The runtime emits normalized physics events such as `landing` and `completion` using simulation time from M2. Landing is treated as a one-time condition while the body is near the ground and not rising; completion is emitted once after landing and the lifecycle advances to `COMPLETED`.

The event stream is cleared on reset, and listeners are removed when the runtime is disposed.

### Lifecycle and reset

The lifecycle follows the runtime contract: `READY` → `RUNNING` → `PAUSED` → `RUNNING` → `COMPLETED` → `RESET`/`READY`.

Reset rebuilds the world, clears trajectory samples, clears events, returns the world to `READY`, and restores the same initial configuration used for the run. This preserves reproducibility without a separate simulator.

### M1 and M3 usage

- M1 uses the state snapshots for object transforms and telemetry, and the recorded trajectory for graphs and visual overlays.
- M3 consumes the runtime's actual simulation snapshots and trajectory records for analytical comparison and measurement work.

The Rapier world remains an implementation detail of M2 and is not exposed to the application layer.

### Scenario architecture

M2 exposes `ExperimentScenario` as the lifecycle boundary for scenario implementations. It provides initialization, start/pause/resume/reset/restart, fixed-step execution, snapshots, trajectories, event draining, and disposal. `ExperimentScenarioRegistry` accepts an opaque M3 configuration and maps an experiment ID to an M2 scenario builder.

The registry currently contains one validated entry:

- Fully implemented: `projectile_motion`, including gravity, initial height, launch angle, mass, air resistance, ground collision, landing, completion, reset, restart, and trajectory output.
- Partially implemented: falling-block support and generic Rapier collision/contact runtime capabilities.
- Planned: the remaining 24 experiment scenario builders.

M2 intentionally does not define the missing configuration or result contracts for those experiments. The exact M3 contract needed before registering them is a discriminated `ExperimentConfiguration` keyed by experiment ID, with validated parameters for body setup, forces, contacts, rotation, constraints, springs, damping, and wave sampling. M3 also needs to define the corresponding `ExperimentResult`; M2 will provide snapshots, trajectories, and normalized events for those calculations.

### Public scenario usage

```ts
const scenario = createExperimentScenario('projectile_motion', validatedConfiguration);
await scenario.initialize();
scenario.start();
const snapshot = scenario.step();
const samples = scenario.getTrajectory();
const events = scenario.drainEvents();
scenario.dispose();
```

Unsupported experiment IDs fail explicitly. This prevents an experiment name from being presented as implemented before its physics and tests exist.

### Known limitations

- The runtime exposes collision events and rigid-body angular state, but torque, springs, pendulum constraints, inclined-plane helpers, and controlled wave sampling are not yet scenario capabilities.
- The full project typecheck is currently blocked by existing M3 analysis tests that construct the pre-Day-5 state and event shapes. Those M3-owned files were not changed by M2.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

## Phase 2 implementation status (September 2026)

The Physics V1 sprint now exposes all 25 registry experiments through the same experiment-driven workflow:

- 25 experiment definitions, configuration schemas, validators, analytical calculations, and scenario registrations.
- A generic parameter panel renders controls from each experiment schema instead of using a projectile-only control layout.
- Projectile variants use the shared projectile scenario; the remaining experiments use the reusable generic physics scenario boundary.
- The 3D lab selects the correct scenario from the active experiment and renders a generic physics object for non-projectile experiments.
- Saved experiments preserve `experiment_type` and arbitrary JSON configuration so history can reload non-projectile experiments.
- Completed runs can be stored with generic result payloads and exported through the existing JSON/CSV run-export pipeline.
- The AI explainer now receives the active experiment type/configuration and an explicit educational question, rather than always describing projectile motion.
- Existing Supabase RLS, experiment/run storage, comparison, analysis, and AI edge-function architecture are preserved.

### Validation note

The checked-in test suite contains integration coverage for all 25 experiments and the scenario registry. In environments where dependencies are installed, run `npm run typecheck`, `npm test`, and `npm run build` before merging.

## Phase 2 integration checklist — September 2026

The current integration branch includes the remaining M1-facing polish and cross-member wiring:

- Experiment discovery: all 25 experiments are searchable, filterable, grouped by category, and launchable from the lab.
- Generic experiment UI: controls are schema-driven and reset/validation are shared across experiments.
- 3D observation: generic experiments now expose experiment-specific visual context for collisions, inclines, pendulums, springs, circular motion, rotation/torque, walls, levers, and waves.
- Runtime UX: generic simulation initialization has an explicit loading state and recoverable error state.
- AI interaction: the workspace Ask VERTEX bar now sends a user question together with the active experiment configuration and measured results.
- Persistence: saved configurations retain the experiment type and arbitrary parameter payload; completed generic runs use the same result storage/export pipeline.
- Supabase integration: the Edge Function and migrations are included under `supabase/` so the backend pieces can be deployed from the same project tree.

Before merge, run locally with the repository dependencies installed:

```bash
npm install
npm run typecheck
npm test
npm run build
```

Then test the critical end-to-end path for at least one experiment in each family: configure → run → observe → measurements → graph → save → history → compare/export → AI question.

### M1 browser smoke test

The Playwright smoke suite opens all 25 experiments, captures the default scene, applies minimum/maximum editable settings, runs both configurations, and checks for browser errors, blank WebGL canvases, and non-finite telemetry. Install Chromium once, then run:

```bash
npx playwright install chromium
npm run test:browser
```

Screenshots and test output are written under `test-results/physics-smoke/` and are intentionally excluded from version control.
