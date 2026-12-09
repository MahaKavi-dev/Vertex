# VERTEX Task Board

Status labels describe source-verified work or proposed follow-up. They do not assume ownership or current progress beyond the repository.

## M1 - Frontend Developer

| Task | Priority | Status | Dependencies | Completion criteria |
|---|---|---|---|---|
| Run browser smoke coverage across every registered experiment | High | Not verified in this inspection | Playwright browsers, local app, seed/config environment | Chromium smoke test opens all 25 entries without blank WebGL or browser errors, and minimum/maximum configurations run |
| Confirm physics experiment UI matches verified runtime capabilities | High | Under review | M2 runtime contracts, M3 result contracts | Every `available` experiment shows accurate controls, states, and unavailable behavior |
| Implement or clarify Chemistry UI | Medium | Not started / unknown | M3 configuration, M4 data/API, M5 scientific content | Chemistry routes and experiment discovery exist and are documented |
| Implement or clarify Biology UI | Medium | Not started / unknown | M3/M4/M5 requirements | Biology routes and one complete experiment workflow exist |
| Reconcile stale placeholder and "coming soon" UI | Medium | Proposed | Team-lead requirements | Placeholders are intentional, visible, and do not imply availability |

## M2 - Physics Engine Developer and Team Lead

| Task | Priority | Status | Dependencies | Completion criteria |
|---|---|---|---|---|
| Confirm which of the 25 physics experiments are scientifically complete | Critical | Unknown | M5 scientific sign-off | Completion status is recorded per experiment with approved formulas and tolerances |
| Resolve Rapier initialization deprecation warnings | Medium | Known issue | Rapier API review | Tests/build run without deprecated initialization calls |
| Extend runtime telemetry to close M3 identified gaps | High | Proposed / blocked per source document | M3 contract, M4 numerical adapters | Telemetry includes approved mass/pre-impact/collision/incline/energy fields without exposing Rapier handles |
| Reconcile runtime-dependency documentation with scenario/test implementation | High | Under review | M3 audit and test evidence | `M3_RUNTIME_DEPENDENCIES.md` is accurate and no documented status contradicts source/tests |
| Decide whether mechanics remains a Physics subcategory or becomes a module | Medium | Unknown | Product/module ownership | Module routes, registry categories, and architecture document agree |

## M3 - Integration, Configuration and Quality Assurance

| Task | Priority | Status | Dependencies | Completion criteria |
|---|---|---|---|---|
| Establish experiment status taxonomy and maintain it | High | Proposed | M2/M5 sign-off | One source of truth distinguishes connected, tested, scientifically verified, and pending |
| Complete and maintain calculation/result contracts | High | Under review | M2 telemetry, M4 numerical output | JSON schemas and runtime validators accept only approved fields and reject invalid output |
| Add live end-to-end regression coverage | High | Not verified | Running app and browser | Critical configure/run/save/history/compare/export/AI path passes in CI or documented smoke run |
| Resolve duplicate or stale status documentation | Medium | Proposed | README, registry, runtime docs | README, status docs, UI state, and source registry report consistent statuses |
| Verify Supabase migrations in a deployed test project | High | Unknown | Supabase test project and credentials | Migrations apply cleanly; RLS policies pass positive and negative tests |

## M4 - Backend, Database and AI Integration

| Task | Priority | Status | Dependencies | Completion criteria |
|---|---|---|---|---|
| Verify Supabase environment configuration and deployments | High | Unknown | Supabase project | Frontend auth, profile, experiments, runs, storage, and Edge Functions work in test environment |
| Verify AI Explainer and AI Scene deployments | High | Unknown | Provider keys, Supabase secrets | Both functions authenticate, enforce origin/rate/body limits, and return valid payloads |
| Confirm numerical adapter coverage for RK4 and wave scenarios | High | Source/dependency gap documented | M2/M3 contracts | Timestamped samples and completion markers are available for approved experiments |
| Add provider failure and configuration recovery tests against a live test service | Medium | Proposed | Deployed test environment | Timeouts, missing keys, invalid auth, and provider errors produce stable documented responses |

## M5 - Scientific Research and Testing

| Task | Priority | Status | Dependencies | Completion criteria |
|---|---|---|---|---|
| Validate formulas and tolerances for all 25 physics experiments | Critical | Unknown | M2/M3 implementation | Written reference values and tolerances are approved for each experiment |
| Define completed/pending experiments by scientific evidence | Critical | Unknown | M2 completion status | Project status lists only externally validated or internally test-verified experiments with clear verification scope |
| Define Chemistry module experiment scope | Medium | Unknown | M1/M3/M4 requirements | Approved experiment list, formulas, schemas, and test data exist |
| Define Biology module experiment scope | Medium | Unknown | M1/M3/M4 requirements | Approved experiment list, formulas, schemas, and test data exist |
| Establish regression baselines for calculations and outputs | High | Proposed | M3 schemas, M5 reference data | Repository tests include known good values and acceptable tolerances |
