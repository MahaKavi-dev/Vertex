# VERTEX Architecture

## Programming languages and frameworks

### Verified from source

- **TypeScript** (`.ts` and `.tsx`) is the primary language.
- **React 19** provides UI components.
- **React Router 7** provides client routing.
- **Vite 8** provides development and build tooling.
- **Zustand** provides client state management.
- **CSS** provides styling.
- **Supabase JavaScript** provides authentication, database access, storage of run data, and Edge Function invocation.
- **Vitest** provides unit/integration tests.
- **Playwright** is configured for browser tests.
- **AJV** provides JSON-schema validation.
- **Recharts** provides charts and graph views.

There is no verified server-side Node application in the repository. Supabase Edge Functions use Deno-compatible TypeScript.

## Physics and rendering

- **Rapier 3D (`@dimforge/rapier3d-compat`)** is the 3D rigid-body physics implementation.
- **Three.js** and **React Three Fiber** provide 3D rendering.
- **Drei** supplies React Three Fiber helpers.
- The physics package exposes renderer-safe snapshots and trajectories instead of Rapier objects.
- Numerical scenarios also exist for RK4-based and wave behavior.

## Frontend architecture

- `src/main.tsx` mounts the React application.
- `src/App.tsx` configures route-level lazy loading and the UI theme.
- `src/pages/` contains route-oriented feature pages.
- `src/components/` contains shared layouts, panels, auth UI, and primitives.
- `src/stores/uiStore.ts` holds shared UI and selected-experiment state.
- `src/modules/experiments/` defines the 25-experiment registry, categories, schemas, and definitions.
- `src/three/` contains React Three Fiber scenes, objects, framing, and measurement overlays.
- `src/lib/` contains Supabase/auth/AI/run/export integration.

The application routes include home, physics, experiment discovery, experiment detail, physics lab, sandbox, and authentication.

## Backend architecture

Supabase is the verified backend integration:

- Supabase Auth provides user authentication.
- Supabase Postgres is the database.
- Row-level security is defined in SQL migrations.
- Supabase Edge Functions provide AI explanation and AI scene generation.
- The edge functions run server-side validation, authentication, CORS/rate-limit behavior, and provider calls.

The actual deployed Supabase project and provider configuration are unknown.

## Database architecture

The initial migration defines:

- `profiles` extending Supabase Auth users
- `experiments` storing experiment definitions and JSONB configuration
- `experiment_runs` storing input/result/error/status data

Indexes exist for user, run status, experiment, and creation-time lookups. RLS is enabled for profiles, experiments, and experiment runs. Additional migrations define profile triggers/policies and AI rate limiting.

## Main folder structure

```text
src/
  App.tsx                 Application routes and theme manager
  main.tsx                React entry point
  assets/                 Static image assets
  components/             Shared layouts, panels, and UI components
  lib/                    Supabase, auth, AI, runs, favorites, export helpers
  modules/
    chemistry/            Chemistry design and reaction data
    experiments/          25 experiment definitions and registry
    physics/              M3 types, schemas, calculations, validators, tests
  pages/                  Route-oriented React pages
  physics/                M2 runtime, Rapier adapter, scenarios, RK4/numerical code
  stores/                 Zustand stores
  styles/                 Shared tokens and global polish styles
  three/                  Three.js/React Three Fiber scenes and objects
tests/                    Vitest and Playwright-related test sources
supabase/
  migrations/             Database schema and policy migrations
  functions/              Supabase Deno Edge Functions
public/                   Public static assets
dist/                    Existing built output
```

## Shared components

Notable shared UI areas include:

- Sidebar and toolbar layouts
- Generic experiment configuration panel
- AI explanation panel
- Live telemetry and simulation graphs
- Experiment history and run comparison
- Save dialog and settings
- Shared UI primitives such as buttons, inputs, badges, cards, icons, and dividers
- Shared physics scene objects and measurement overlays

## How an experiment connects to the application

1. `EXPERIMENT_REGISTRY` supplies an experiment ID, name, category, status, schema-linked metadata, preview, and simulator type.
2. The experiments/detail and physics-lab routes resolve the selected experiment definition.
3. The generic configuration panel reads a configuration schema and validates user values.
4. `createExperimentScenario()` maps the experiment ID to a projectile, force/incline, M4 numerical, or generic physics scenario.
5. `VertexPhysics`/the scenario advances Rapier or numerical state on a fixed simulation step.
6. `PhysicsScene` consumes snapshots and renders a projectile or generic physics object with Three.js.
7. Telemetry and analysis modules derive time series, measurements, graphs, and result payloads.
8. Supabase persistence saves the experiment/run, where configuration and live environment permit.
9. The AI Explainer receives the active experiment and validated measurement payload and invokes the Edge Function.

The exact measurement contract depends on M2/M3/M4 ownership and is not identical for every experiment.
