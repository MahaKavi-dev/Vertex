# VERTEX Bug Tracker

## KNOWN-001: Rapier initialization emits deprecation warnings

- **Affected modules:** Physics, 3D experiments, sandbox
- **Affected files:** Rapier integration under `src/physics/` and tests that initialize Rapier
- **Reproduction:** Run `npm test`. The suite passes, but many physics tests emit `using deprecated parameters for the initialization function; pass a single object instead`.
- **Expected behavior:** Physics initialization should use the currently supported Rapier API without deprecation warnings.
- **Actual behavior:** Existing calls continue to initialize, but Rapier logs deprecated-parameter warnings.
- **Priority:** Medium
- **Resolution status:** Open

## KNOWN-002: Runtime dependency documentation may contradict implemented runtime

- **Affected modules:** Physics / M3 analysis
- **Affected files:** `src/modules/physics/M3_RUNTIME_DEPENDENCIES.md`, `src/physics/scenarios/`, `src/modules/physics/tests/`
- **Reproduction:** Compare the matrix's `BLOCKED` labels with scenario registrations and passing RK4, hinge, collision, energy, and wave tests.
- **Expected behavior:** Documentation should describe the actual integration state of each experiment.
- **Actual behavior:** The matrix labels all 25 as blocked, while later source and tests contain implementations and passing coverage.
- **Priority:** High
- **Resolution status:** Open - team-lead confirmation required

## KNOWN-003: Project README status sections overlap

- **Affected modules:** Project-wide documentation
- **Affected files:** `README.md`
- **Reproduction:** Compare the "M2 Physics Runtime Day 5" section with "Phase 2 implementation status".
- **Expected behavior:** One status section should state the current verified implementation level.
- **Actual behavior:** One section says only projectile motion is fully implemented and 24 remain planned, while a later section describes all 25 registry experiments as integrated.
- **Priority:** Medium
- **Resolution status:** Open

## KNOWN-004: Browser smoke test and production build are not verified

- **Affected modules:** Frontend, Physics
- **Affected files:** Repository-wide
- **Reproduction:** No Playwright browser run or production build was performed during source inspection.
- **Expected behavior:** Browser/WebGL smoke coverage and a production build should pass before release.
- **Actual behavior:** Only unit/integration tests and TypeScript typechecking are verified here.
- **Priority:** High
- **Resolution status:** Open

## KNOWN-005: Supabase configuration defaults to placeholders

- **Affected modules:** Backend, authentication, persistence, AI
- **Affected files:** `src/lib/supabase.ts`, `.env.example`
- **Reproduction:** Start or test the app without `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- **Expected behavior:** A missing backend configuration should be surfaced clearly or use a configured test environment.
- **Actual behavior:** The client uses `https://placeholder.supabase.co` and `placeholder-anon-key`.
- **Priority:** High
- **Resolution status:** Open - environment/deployment status unknown

## KNOWN-006: Live AI and database availability unknown

- **Affected modules:** Supabase database, AI Explainer, AI Scene
- **Affected files:** `supabase/migrations/`, `supabase/functions/ai-explainer/index.ts`, `supabase/functions/ai-scene/index.ts`
- **Reproduction:** Not determinable from source inspection alone.
- **Expected behavior:** A deployed Supabase project should expose migrated tables, RLS, rate limiting, and configured provider secrets.
- **Actual behavior:** Source exists, but deployment state and live credentials are unknown.
- **Priority:** High
- **Resolution status:** Open - deployment verification required

## Known but not reproduced

- Chemistry implementation status: no application route or runtime found.
- Biology implementation status: no application route or runtime found.
- Separate Mechanics module status: mechanics is represented as Physics experiment categories rather than a separate module route.
