# VERTEX Testing

## Pristine setup and dependency installation

This repository defines npm scripts. From the repository root:

```powershell
npm install
```

Do not rely on checked-in `node_modules/` as deployment evidence. If Chromium is needed for browser tests:

```powershell
npx playwright install chromium
```

Environment setup:

- Copy `.env.example` to `.env.local` only if local Supabase/AI values are available.
- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for browser Supabase features.
- Server-side Supabase/AI secrets belong in the Supabase project or local Supabase secret configuration, not in source.
- The repository contains placeholder Supabase fallbacks. Missing live configuration must not be treated as a successful backend test.

## Start the application

```powershell
npm run dev
```

Open the local URL printed by Vite. Important routes include `/physics`, `/physics/experiments`, `/physics/experiments/:experimentId`, `/physics/lab`, `/physics/sandbox`, `/login`, and `/signup`.

## Run existing tests

Run the complete Vitest suite:

```powershell
npm test
```

Run in watch mode:

```powershell
npm run test:watch
```

Run type checking:

```powershell
npm run typecheck
```

Run linting:

```powershell
npm run lint
```

Browser smoke tests:

```powershell
npm run test:browser
```

Source verification at 2026-12-09:

- `npm test`: 46 test files passed, 571 tests passed.
- `npm run typecheck`: passed.
- Playwright browser smoke tests: not run during inspection.
- Production build: not run during inspection.

## Build the application

```powershell
npm run build
```

This runs `tsc -b && vite build`. Serve or preview the result with:

```powershell
npm run preview
```

## Test individual experiments

For source-level tests, use Vitest filtering:

```powershell
npm test -- src/modules/physics/tests/projectileMotion.test.ts
npm test -- tests/physics/ScenarioRegistry.test.ts
npm test -- tests/physics/KinematicsScenarios.test.ts
npm test -- tests/physics/ForceAndInclineScenarios.test.ts
npm test -- tests/physics/EnergyAndCollisionScenarios.test.ts
npm test -- tests/physics/AdvancedMotionScenarios.test.ts
npm test -- tests/physics/rk4Scenarios.test.ts
npm test -- tests/physics/waveMotionScenario.test.ts
npm test -- tests/physics/m4HingeScenarios.test.ts
```

For a manual individual-experiment check:

1. Open `/physics/experiments`.
2. Select an experiment.
3. Confirm that it is not only `coming_soon` or disabled.
4. Open `/physics/lab` or the experiment detail route.
5. Apply schema defaults.
6. Apply minimum and maximum valid values.
7. Run, pause, resume, reset, and restart where supported.
8. Verify that the 3D canvas is visible and telemetry is finite.
9. Export or save only with a live or verified test Supabase configuration.

## Verify calculations and outputs

- Use the tests under `src/modules/physics/tests/` for analytical formulas, validators, schemas, fixed-step behavior, and batch experiment definitions.
- Use `tests/physics/` for scenario runtime values, RK4 behavior, collision/energy, incline/dynamics, hinge, and wave behavior.
- Confirm that returned values are finite and use the documented SI units.
- Compare runtime outputs with independent reference values supplied by M5.
- For projectile experiments, verify flight time, range, maximum height, impact speed, and landing data against analytical equations.
- For energy, dynamics, collision, circular, rotational, oscillation, and wave experiments, use the scenario tests plus M5-approved tolerances.
- Do not infer missing physical values from UI state or Rapier internals if the runtime contract does not expose them.

## Regression checks

Before merging or releasing:

1. Run `npm run typecheck`.
2. Run `npm test`.
3. Run `npm run lint`.
4. Run `npm run build`.
5. Install Chromium and run `npm run test:browser` if browser smoke testing is required.
6. Open at least one experiment from each registered physics category: kinematics, dynamics, inclined plane, work/energy/power, momentum/collisions, circular/rotational, and oscillations/waves.
7. Verify configure → run → observe → graph/measurement → save → history → compare/export where the backend is configured.
8. Verify AI explanation and AI scene behavior only against a deployed test Supabase project.
9. Review browser console errors, WebGL rendering, non-finite telemetry, reset behavior, and lifecycle transitions.

## Important verification gap

No browser smoke run or production build was performed during repository inspection. The 571 passing Vitest tests and passing typecheck establish source-level confidence, not a successful live deployment or final scientific approval.
