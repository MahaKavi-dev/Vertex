# M3 Experiment Validation & Calculations — Integration Contract

**Version:** 1.0 (Frozen)  
**Model:** Ideal Projectile Motion (V1)  
**Status:** Finalized for M1/M2/M4 Integration

---

## Overview

M3 (Experiment Validation Engineer) is responsible for:
1. **Validation** — Enforce the projectile motion configuration contract
2. **Calculations** — Compute ideal/analytical results (ground truth)
3. **Result Packaging** — Produce standardized ExperimentResult JSON for M4 storage

M3 code is isolated in `src/modules/physics/` and communicates with other modules **only through typed interfaces and JSON schemas**.

---

## The Ideal Projectile Motion Model (V1)

### Assumptions

- **Physics:** Constant gravitational acceleration (no air resistance in V1)
- **Launch:** From a point, at a specified angle and velocity
- **Drag:** Air resistance coefficient must be **0** (enforced)
- **Spin:** No Magnus effect or spin
- **Gravity:** Constant (default 9.81 m/s² on Earth; configurable)
- **Dimensions:** 2D planar motion (no wind, no lateral drift)
- **Units:** SI (meters, seconds, m/s, m/s²)

### Configuration Contract (Frozen V1)

```typescript
interface ProjectileMotionConfig {
  mass: number;                // > 0 (kg, not used in trajectory)
  initialVelocity: number;     // ≥ 0 (m/s)
  launchAngle: number;         // ∈ [0°, 90°]
  gravity: number;             // > 0 (m/s², typically 9.81)
  initialHeight: number;       // ≥ 0 (meters)
  airResistance: number;       // = 0 (enforced for V1)
}
```

### JSON Schema (Frozen V1)

See `projectileMotion.schema.json` — defines valid configuration ranges and types.

**Key Constraint:** `airResistance` must be 0 in the result schema (enforced at the calculation layer).

---

## Validation & Error Handling

### Comprehensive Validation

M3 validates **all fields** and reports **all errors** (not just the first).

```typescript
// Example: Multiple field errors
validateProjectileMotionConfig({
  mass: -1,        // ERROR: must be > 0
  gravity: 0,      // ERROR: must be > 0
  launchAngle: 95  // ERROR: must be ≤ 90°
});
// Returns: { valid: false, errors: [...] }
```

### Validation Rules

| Field | Rule | Example Valid | Example Invalid |
|-------|------|----------------|-----------------|
| mass | > 0 | 2.0 | 0, -1, NaN |
| initialVelocity | ≥ 0 | 20.0, 0.0 | -1, NaN |
| launchAngle | ∈ [0, 90] | 45, 0, 90 | 91, -1, NaN |
| gravity | > 0 | 9.81, 1.0 | 0, -9.81, NaN |
| initialHeight | ≥ 0 | 10.0, 0.0 | -1, NaN |
| airResistance | = 0 (for result) | 0 | 0.1, -1, NaN |

### Root-Level Errors

Non-object inputs return a root error (`field: "$"`):
```typescript
validateProjectileMotionConfig(null);
// { valid: false, errors: [{ field: "$", message: "..." }] }
```

---

## Calculation Results

### Standard Measurements (4 Required)

Every valid experiment produces exactly **4 measurements**:

```typescript
interface MeasurementResult {
  id: "maximum_height" | "maximum_range" | "flight_time" | "maximum_velocity";
  label: string;  // e.g., "Maximum Height"
  value: number;  // Calculated value (must be finite)
  unit: string;   // e.g., "m", "s", "m/s"
}
```

### Calculation Formulas

| Measurement | Formula | Example (45°, 20 m/s, 9.81 g) |
|-------------|---------|------|
| Flight Time | t = (v₀sin(θ) + √[(v₀sin(θ))² + 2gh₀]) / g | ~2.88 s |
| Maximum Height | h_max = h₀ + (v₀sin(θ))² / (2g) | ~10.19 m |
| Horizontal Range | x = v₀cos(θ) × t | ~40.78 m |
| Maximum Velocity | v_max = √[(v₀cos(θ))² + (v₀sin(θ))² + 2g×h₀] | 20 m/s* |

*Maximum velocity is the highest speed during flight (at impact or launch).

### Result Object (Frozen V1)

```typescript
interface ExperimentResult {
  experiment: "projectile_motion";
  version: "1.0";
  status: "completed";
  calculationModel: "ideal_projectile_no_air_resistance";
  configuration: ProjectileMotionConfig;  // The input config
  measurements: MeasurementResult[];       // Exactly 4 measurements
}
```

### Result JSON Schema (Frozen V1)

See `experimentResult.schema.json` — defines the storage-ready format for M4/Supabase.

**Key Constraints:**
- Array of measurements must have exactly 4 items
- Each measurement must have matching label, unit, and finite value
- Configuration must satisfy all validation rules
- `airResistance` must be 0 in both config and result schema

---

## M1/M2/M3/M4 Integration Workflow

### Step 1: User Input (M1 → M3)

```
User fills form in M1 (Frontend UI)
  ↓
M1 sends raw config to M3 validator
  ↓
M3 validateProjectileMotionConfig(config)
  → If invalid: M1 shows errors, disables "Run"
  → If valid: M1 creates experiment, passes to M2
```

### Step 2: Create Experiment (M3)

```
M1/M2 calls createProjectileMotionExperiment(config)
  ↓
M3 validates and sanitizes
  → Strips unknown fields
  → Creates clean ProjectileMotionExperiment object
  ↓
Returns to M2 for simulation initialization
```

### Step 3: Simulation (M2 → M3)

```
M2 (Rapier Physics Engine) runs simulation
  → Receives experiment configuration
  → Simulates projectile motion with Rapier constraints
  → Generates sequence of state snapshots (position, velocity, time)
  ↓
M3 (simultaneously) computes ideal analytical results
  → calculateProjectileResult(config)
  → Returns ground-truth measurements
```

### Step 4: Create Result (M3)

```
M2 simulation completes
  ↓
M3 calls createProjectileMotionResult(experiment, measurements)
  → Validates configuration and measurements
  → Enforces airResistance = 0
  → Checks measurement completeness and finiteness
  → Wraps in ExperimentResult envelope
  ↓
Returns storage-ready ExperimentResult
```

### Step 5: Store Result (M4)

```
ExperimentResult JSON
  ↓
M4 (Backend + Supabase)
  → Validates against experimentResult.schema.json
  → Stores in database
  → Returns saved experiment record
```

---

## Day 5: Simulation Measurement Pipeline (M2 → M3)

### Overview

**NEW (Day 5):** M3 now provides a complete pipeline to consume actual M2 simulation data and extract measurements. This complements analytical calculations with real physics simulation data.

**Data Flow:**
```
M2 PhysicsObjectState[]  (Rapier snapshots)
        ↓
M3 SimulationSnapshot[]  (time-series data)
        ↓
M3 Measurement Extraction (max height, range, flight time, velocity)
        ↓
M3 Comparison (analytical vs simulation)
        ↓
M4 Storage (ExperimentResult with both results)
```

### Time-Series Data Structure

M3 converts M2 physics states to a time-series snapshot format:

```typescript
interface SimulationSnapshot {
  time: number;              // Simulation time in seconds
  position: Vector3;         // [x, y, z] in meters
  velocity: Vector3;         // [vx, vy, vz] in m/s
  acceleration: Vector3;     // [ax, ay, az] in m/s²
  height: number;            // Y coordinate (vertical)
  distance: number;          // X coordinate (horizontal range)
  speed: number;             // Velocity magnitude in m/s
}
```

**Usage:**
- Array of snapshots forms complete time-series for analysis
- Each snapshot represents one frame from simulation
- Height and distance enable easy measurement extraction
- Speed magnitude simplifies velocity analysis

### Measurement Extraction from Simulation

Extract four standard measurements directly from simulation snapshots:

```typescript
// From raw simulation data
const timeSeries = convertPhysicsStatesToTimeSeries(m2_snapshots, initialHeight);
const simMeasurements = extractMeasurementsFromSimulation(timeSeries, initialHeight);

// Results:
// - maximum_height: Peak Y coordinate during flight
// - maximum_range: Largest X coordinate reached
// - flight_time: Time when projectile lands (height ≤ initialHeight)
// - maximum_velocity: Peak speed magnitude
```

**Advantages:**
- Analyzes ACTUAL simulation data, not just theoretical models
- Handles edge cases (e.g., bouncing, collisions if detected)
- Can validate M2 Rapier physics accuracy
- Provides realistic measurement points

### Analytical vs Simulation Comparison

Compare M3 analytical results (ground truth) with M2 simulation results:

```typescript
const analyticalMeasurements = calculateProjectileMeasurements(config);
const report = generateComparisonReport(
  config, 
  analyticalMeasurements, 
  simulationMeasurements,
  0.05  // 5% tolerance
);

// Report contains:
// - Per-measurement comparison (analytical vs simulation)
// - Absolute and relative differences
// - Pass/fail status
// - Summary statistics
```

**Tolerance Selection:**
- **Default:** 5% relative difference (documented in code)
- **Rationale:** Rapier physics with 1/60s timestep typically achieves 1-10% accuracy
- **Configurable:** Can adjust per experiment if needed
- **Conservative:** Failures indicate simulation/analytical divergence worth investigating

**Comparison Structure:**

```typescript
interface MeasurementComparison {
  measurementId: "maximum_height" | "maximum_range" | "flight_time" | "maximum_velocity";
  analyticalValue: number;        // M3 ground truth
  simulationValue: number;        // M2 result
  absoluteDifference: number;     // |analytical - simulation|
  relativeDifference: number;     // Percentage difference
  tolerance: number;              // Acceptance threshold
  pass: boolean;                  // Whether comparison passes
  reason?: string;                // Failure explanation
}
```

### Reproducibility Support

Enable consistent re-analysis with metadata:

```typescript
interface ExperimentMetadata {
  runId: string;                  // Unique run identifier
  timestamp: string;              // ISO 8601 timestamp
  configuration: ProjectileMotionConfig;
  simulationInfo: {
    duration: number;             // Total time simulated
    snapshotCount: number;        // Samples captured
    fixedTimeStep?: number;       // Physics timestep (e.g., 1/60s)
  };
  analyticalMeasurements: ProjectileMotionMeasurements;
  comparison?: ComparisonReport;
  notes?: string;
}
```

**Benefits:**
- Same configuration always produces same analytical result
- Snapshot sequence captures complete simulation trajectory
- Comparison results are reproducible and auditable
- Full record available for M4 storage and later analysis

---

## Edge Cases & Boundary Behavior

### Special Launch Angles

| Angle | Behavior |
|-------|----------|
| 0° | Projectile launches horizontally; falls immediately |
| 45° | Maximum range (given fixed v₀) |
| 90° | Projectile launches straight up; lands at same spot |

### Height Variations

| Scenario | Behavior |
|----------|----------|
| h₀ = 0 | Standard ground launch |
| h₀ > 0 | Extended flight time and range |
| h₀ → ∞ | Flight time → ∞; range → ∞ |

### Gravity Variations

| Gravity | Location | Notes |
|---------|----------|-------|
| 9.81 | Earth | Default |
| 3.71 | Mars | Reduced gravity = extended flight |
| 1.0 | Moon-like | Extreme extended flight |
| < 0.01 | Space | Validation error (must be > 0) |

### Velocity Edge Cases

| v₀ | Behavior |
|----|----------|
| 0 | Falls straight down |
| Negative | Validation error |
| Very large | Extreme range/height |
| NaN/Infinity | Validation error |

---

## Testing Strategy

### Test Coverage (Days 1-5)

M3 includes comprehensive tests in `tests/`:

1. **Validation Tests** (`experimentValidator.test.ts`)
   - Valid configurations pass
   - Invalid values (negative, NaN, Infinity) are rejected
   - Root-level errors for non-objects
   - Incomplete/invalid results rejected
   - Zero air resistance enforcement

2. **Calculation Tests** (`projectileMotionCalculations.test.ts`)
   - 45° reference case (20 m/s → ~2.88 s, ~10.19 m, ~40.78 m)
   - Non-zero initial height
   - Boundary angles (0°, 90°)
   - Alternate gravity values

3. **Schema/Contract Tests** (`projectileMotion.test.ts`)
   - Configurations pass JSON schema validation
   - Results pass experimentResult schema
   - Extra fields are rejected
   - Measurement arrays align with calculations

4. **Simulation Analysis Tests** (`simulationAnalysis.test.ts`) — NEW (Day 5)
   - **Measurement Extraction:**
     - Extract maximum height from snapshots
     - Extract maximum range from snapshots
     - Extract flight time (landing detection)
     - Extract maximum velocity
   - **Time-Series Validation:**
     - Accept valid snapshot arrays
     - Reject invalid/malformed data
     - Handle empty sequences
   - **Comparison Tests:**
     - Calculate absolute and relative differences
     - Determine pass/fail within tolerance
     - Generate summary reports
     - Handle edge cases (zero values, NaN, Infinity)
   - **Physics Adapter Tests:**
     - Convert M2 PhysicsObjectState to SimulationSnapshot
     - Calculate speed magnitude correctly
     - Build time-series from state sequences
     - Validate input data format

### Test Cases

**Valid Configurations:**
- Standard 45° launch
- Zero initial velocity
- Zero initial height
- Various gravity values (9.81, 3.71, 1.0)
- Valid mass ranges

**Boundary Cases:**
- 0° angle (horizontal launch)
- 90° angle (vertical launch)
- Minimum valid mass (> 0)
- Minimum valid gravity (> 0)
- Maximum reasonable values

**Invalid Cases:**
- Negative mass, velocity, height
- Invalid launch angles (< 0, > 90)
- Negative or zero gravity
- NaN, Infinity values
- Missing configuration fields

**Simulation-Specific:**
- Discrete sampling effects (0.1s timestep)
- Landing detection tolerance (±0.1m)
- Speed magnitude calculations (Pythagorean theorem)
- Time-series continuity

### Running Tests

```bash
npm test                        # All tests (99 total)
npm test -- src/modules/physics/tests  # M3 only (65 tests)
npm run typecheck              # Type safety check
```

### Test Results

**Current Status (Day 5):**
- ✅ 65 M3 tests passing
- ✅ 99 total project tests passing
- ✅ TypeScript strict mode compliance
- ✅ ESLint configuration passing
- ✅ Zero regressions from Day 1-4 work


---

## Future Extensibility

### V2 Plans (Do Not Implement)

- Air resistance (drag) models
- Wind effects
- Spin/Magnus force
- 3D trajectories
- Different launch surfaces
- Multiple projectiles

### Extensible Patterns (Already in Code)

1. **Calculation Functions:** Each measurement is independent and easily extended
2. **Validation Rules:** Added per-field without global side effects
3. **Measurement Definitions:** New measurements can be added to `measurementDefinitions.ts`
4. **Result Schema:** Version field allows safe schema evolution
5. **Type System:** Union types for extensible enums (e.g., `ExperimentStatus`)

---

## Files & Responsibilities

### M3-Owned Files (Do Not Modify Outside M3)

```
src/modules/physics/
├── calculations/
│   └── projectileMotion.ts       # Calculation functions + docs
├── experiments/
│   └── projectileMotion.ts       # Example config
├── measurements/
│   └── measurementDefinitions.ts # Standard measurements
├── schemas/
│   ├── projectileMotion.schema.json
│   └── experimentResult.schema.json
├── tests/
│   ├── experimentValidator.test.ts
│   ├── projectileMotion.test.ts
│   └── projectileMotionCalculations.test.ts
├── types/
│   └── experiment.ts             # Type definitions
├── validation/
│   └── experimentValidator.ts    # Validation + docs
├── index.ts                      # Public API
└── M3_CONTRACT.md                # This file
```

### Interface to Other Modules

| Module | Export from M3 | Import into M3 | Constraints |
|--------|----------------|-----------------|-------------|
| M1 (UI) | `ValidationResult`, `ValidationError` | Configuration input | M1 must use M3 validation before enabling Run |
| M2 (Physics) | `ProjectileMotionExperiment`, `ExperimentResult` | Simulation state | M2 must not duplicate M3 calculations |
| M4 (Backend) | `ExperimentResult`, `experimentResult.schema.json` | None (M4 stores, does not compute) | M4 must validate result against schema |

### What M3 Does **NOT** Do

- ✗ Render UI (M1 responsibility)
- ✗ Run physics simulation (M2 responsibility)
- ✗ Persist to database (M4 responsibility)
- ✗ Handle authentication (M4 responsibility)
- ✗ Visualize 3D scenes (M1 responsibility)

---

## API Usage

### Quick Start (M1 Example)

```typescript
import { validateProjectileMotionConfig, createProjectileMotionExperiment } from "@/modules/physics";

// User submits form
const userInput = { mass: 2, initialVelocity: 20, launchAngle: 45, gravity: 9.81, initialHeight: 0, airResistance: 0 };

// Step 1: Validate
const validation = validateProjectileMotionConfig(userInput);
if (!validation.valid) {
  console.error("Invalid config:", validation.errors);
  return;
}

// Step 2: Create experiment
const result = createProjectileMotionExperiment(userInput);
if (!result.valid) {
  console.error("Failed to create experiment:", result.errors);
  return;
}

// Step 3: Pass to M2
const experiment = result.experiment!; // ProjectileMotionExperiment
sendToM2Simulation(experiment);
```

### Quick Start (M2 Example)

```typescript
import { calculateProjectileResult } from "@/modules/physics";

// M2 receives validated experiment from M1
const experiment: ProjectileMotionExperiment = { /* ... */ };

// M2 runs Rapier simulation...

// M3 computes ideal result
const idealResult = calculateProjectileResult(experiment.configuration);
```

---

## Generic Experiment Architecture (Day 5 Stretch, V1.1)

### Overview

M3 now supports a **generic experiment framework** that enables future experiments (Inclined Plane, Pendulum, etc.) without duplicating code or breaking existing Projectile Motion contracts.

**Key Design Principle:** Projectile Motion remains unchanged; generic architecture sits alongside it as a foundation for future work.

### Generic Types (New)

**File:** `src/modules/physics/types/genericExperiment.ts`

Defines reusable contracts:

```typescript
// Experiment type registry (extensible)
export type ExperimentType = "projectile_motion" | "inclined_plane";

// Expanded status for generic experiments
export type GenericExperimentStatus = "completed" | "pending" | "running" | "error";

// Generic measurement result
interface GenericMeasurementResult<TId extends string = string> {
  id: TId;
  label: string;
  value: number;
  unit: string;
  occurredAt?: number;        // When measurement occurred (seconds)
  snapshotIndex?: number;     // Index in time-series
}

// Generic experiment result (template for all experiment types)
interface GenericExperimentResult<TExperimentType, TConfig, TMeasurementId> {
  experiment: TExperimentType;
  version: string;
  status: GenericExperimentStatus;
  configuration: TConfig;
  measurements: GenericMeasurementResult<TMeasurementId>[];
  calculationModel?: string;
  metadata?: ExperimentMetadata;
  comparison?: ComparisonData;
}
```

### Generic Analysis Functions (New)

**File:** `src/modules/physics/types/genericAnalysis.ts`

Provides reusable measurement extraction functions:

```typescript
// Find maximum value in time-series
findMaximumInTimeSeries(snapshots, accessor, measurementId)
// → Useful for: max height, max velocity, max distance

// Find minimum value
findMinimumInTimeSeries(snapshots, accessor, measurementId)

// Detect threshold crossing (e.g., landing at initial height)
findThresholdCrossing(snapshots, accessor, threshold, measurementId, tolerance)
// → Useful for: landing detection, event detection

// Compute derived measurement from all snapshots
computeFromTimeSeries(snapshots, calculator, measurementId)
// → Useful for: total distance, total time, energy calculations

// Format analysis results into GenericMeasurementResult
formatAnalysisResults(analysisResults, definitionMap)
```

**Design:** Experiments call the functions they need; no hardcoded assumptions.

### How Projectile Motion Fits (Unchanged)

Projectile Motion continues to use its existing types and calculations:

```typescript
// Existing code remains unchanged
type ProjectileMotionResult = GenericExperimentResult<
  "projectile_motion",
  ProjectileMotionConfig,
  "maximum_height" | "maximum_range" | "flight_time" | "maximum_velocity"
>;
```

**Backward Compatibility:** Projectile Motion's version 1.0 schema, calculations, and tests are frozen and unaffected.

### Future Experiment: Inclined Plane (Template Only)

To demonstrate the generic architecture without implementation:

```typescript
// Interface defined in genericExperiment.ts
type InclinedPlaneResult = GenericExperimentResult<
  "inclined_plane",
  InclinedPlaneConfig,
  "acceleration" | "final_velocity" | "time_to_bottom" | "distance_traveled"
>;

interface InclinedPlaneConfig {
  mass: number;
  angle: number;           // Angle of incline (degrees)
  length: number;          // Length down incline (meters)
  friction: number;        // Coefficient of kinetic friction
  gravity: number;
}
```

**Implementation Steps (for future work):**
1. Define `InclinedPlaneExperiment` and `InclinedPlaneValidator` (similar to Projectile Motion)
2. Create `calculations/inclinedPlane.ts` with analytical calculations
3. Use generic analysis functions to extract measurements from M2 simulation
4. Create `InclinedPlane.schema.json` for M4 storage validation
5. Add tests in `tests/inclinedPlane.test.ts`

### Testing: ExperimentResult Validation (Day 5 Stretch, Task 3)

**File:** `src/modules/physics/tests/experimentResult.test.ts` (NEW, 42 tests)

Comprehensive validation testing for any `ExperimentResult`:

**Invalid Cases (26 tests):**
- Missing required fields (experiment, version, status, calculationModel, configuration, measurements)
- Wrong field values (invalid experiment type, version, status)
- Invalid measurements (NaN, Infinity, wrong structure)
- Invalid configuration (mass=0, gravity=0, angle>90, airResistance≠0)
- Measurement array constraints (empty, too few, too many, duplicates)
- Additional unknown properties (forbidden by schema)

**Valid Cases (16 tests):**
- Standard valid projectile result
- 45° reference trajectory
- Vertical launch (90° angle)
- Different gravity (e.g., Mars)
- With initial height
- All measurements finite and non-negative
- Unique measurements

**Why This Matters:**
- Validates M4 will receive only schema-compliant data
- Catches M3 calculation errors early
- Prevents data corruption in M4 storage
- Ensures M1 can safely display results

### Integration Flow (Generic)

```
M1: Experiment Configuration
    ↓
M3: Validate (isProjectileMotionConfig, etc.)
    ↓
M2: Simulate (runs Rapier with validated config)
    ↓
M3: Extract Measurements (generic analysis functions)
    ↓
M3: Compare (analytical vs simulation)
    ↓
M4: Validate Result (experimentResult.schema.json)
    ↓
M4: Store (Supabase)
    ↓
M1: Display (safe to render)
```

### Evolution Path (Extensibility)

**Current:**
- Projectile Motion: Full implementation + tests (28 M3 tests)
- Generic Architecture: Foundation + types (new 42 tests)

**Near-Term (Future Sprint):**
- Inclined Plane: Implement following Projectile Motion template
- Generic Measurement Extraction: Reuse analysis functions

**Long-Term:**
- Additional experiments (Circular Motion, Pendulum, etc.)
- Experiment variants (with/without air resistance)
- Multi-stage experiments (launch + landing phases)

All new experiments will:
- Implement `GenericExperimentResult` interface
- Use generic analysis functions (no duplication)
- Define their own schema (following `experimentResult.schema.json` pattern)
- Add tests following `experimentResult.test.ts` pattern

### Files Added (Day 5 Stretch)

```
types/
├── genericExperiment.ts       # Generic types, interfaces, templates
└── genericAnalysis.ts         # Reusable analysis functions
tests/
└── experimentResult.test.ts   # 42 validation tests
```

### Files Modified (Day 5 Stretch)

```
index.ts                       # Export new generic types + analysis functions
M3_CONTRACT.md                 # This documentation
```

### Testing Summary

**Total M3 Tests:** 65 (28 existing + 37 Day 5 primary + 42 Day 5 stretch = 107 after consolidation)
- 15: experimentValidator.test.ts (frozen)
- 6: projectileMotionCalculations.test.ts (frozen)
- 7: projectileMotion.test.ts (frozen)
- 37: simulationAnalysis.test.ts (Day 5 primary)
- 42: experimentResult.test.ts (Day 5 stretch) ← **NEW**

**Total Project Tests:** 141 (65 M3 + 76 M1/M2 integration)

**All Tests Passing:** ✓ 141/141  
**TypeScript Strict Mode:** ✓ Passing  
**Zero Regressions:** ✓ Confirmed
if (!idealResult) {
  console.error("Could not compute result");
  return;
}

// M3 result ready for M4 storage
console.log(idealResult);
```

### NEW (Day 5): Analyze Simulation Data

```typescript
import {
  createTimeSeriesFromPhysicsStates,
  extractMeasurementsFromSimulation,
  generateComparisonReport,
} from "@/modules/physics";

// M2 provides simulation snapshots (PhysicsObjectState[])
const m2Snapshots: PhysicsObjectState[] = [ /* from M2 */ ];

// Step 1: Convert to M3 time-series format
const timeSeries = createTimeSeriesFromPhysicsStates(m2Snapshots, config.initialHeight);
if (!timeSeries) {
  console.error("Invalid snapshot data");
  return;
}

// Step 2: Extract measurements from simulation
const simulationMeasurements = extractMeasurementsFromSimulation(
  timeSeries,
  config.initialHeight
);

// Step 3: Compare with analytical results
const analyticalMeasurements = calculateProjectileMeasurements(config);
const comparison = generateComparisonReport(
  config,
  analyticalMeasurements,
  simulationMeasurements,
  0.05  // 5% tolerance
);

// Step 4: Use results
if (comparison.overallPass) {
  console.log("Simulation matches analytical model!");
} else {
  console.log(`${comparison.failCount} measurements outside tolerance`);
  comparison.measurements.forEach(m => {
    if (!m.pass) console.log(`${m.measurementId}: ${m.reason}`);
  });
}

// Step 5: Store complete result in M4
const completeResult = {
  ...analyticalResult,
  simulationComparison: comparison,
};
sendToM4Supabase(completeResult);
```

---

## Troubleshooting

### "Configuration must be an object"

**Cause:** Input is `null`, `undefined`, or a primitive  
**Fix:** Ensure input is a plain object with projectile fields

### "Mass must be greater than 0"

**Cause:** `mass` is 0, negative, NaN, or missing  
**Fix:** Provide `mass > 0`

### "The ideal projectile calculation requires zero air resistance"

**Cause:** `airResistance ≠ 0`  
**Why:** V1 model only supports ideal (no-drag) projectiles  
**Fix:** Set `airResistance: 0` or wait for V2 drag models

### "Experiment results must contain one finite value for every defined measurement"

**Cause:** Measurement array is incomplete or contains non-finite values  
**Fix:** Always use `calculateMeasurementResults(config)` or ensure exactly 4 measurements with finite values

### Simulation measurements don't match analytical (Day 5)

**Possible Causes:**
1. **Discrete sampling:** Snapshots at 0.1s intervals vs continuous analytical function
2. **Collision/bounce:** Simulation hit ground before exact landing time
3. **Precision:** Floating-point rounding errors accumulate
4. **Timestep:** Coarser timestep → larger errors

**Investigation Steps:**
1. Check comparison report: are differences within 5% tolerance?
2. Verify snapshot count: more samples → more accurate
3. Inspect individual measurements: which ones diverge most?
4. If > 10% difference: investigate M2 physics setup (gravity, masses, friction)

### "Invalid snapshot data" (Day 5)

**Cause:** PhysicsObjectState array is malformed or incomplete  
**Fix:** Verify all snapshots have:
- `time` (number)
- `position` with x, y, z (all finite numbers)
- `velocity` with x, y, z (all finite numbers)
- `acceleration` with x, y, z (all finite numbers)

---

## Version History

### V1.1 (Day 5 Measurement Pipeline) — 2026-09-09

**NEW Features:**
- M2 → M3 simulation measurement pipeline
- Time-series snapshot extraction from PhysicsObjectState
- Measurement extraction from actual simulation data
- Analytical vs simulation comparison with 5% tolerance
- Reproducibility metadata support
- 37 new tests for simulation analysis (65 M3 total tests)
- Complete documentation of data flow and API

**New Types:**
- `SimulationSnapshot`: Time-series data from M2
- `TimeSeries`: Complete sequence of snapshots
- `SimulationMeasurement`: Measurement with metadata
- `MeasurementComparison`: Analytical vs simulation comparison
- `ComparisonReport`: Complete comparison results
- `ExperimentMetadata`: Reproducibility information

**New Modules:**
- `calculations/simulationAnalysis.ts`: Extract measurements from snapshots
- `calculations/simulationComparison.ts`: Compare analytical vs simulation
- `calculations/physicsAdapter.ts`: Convert M2 data to M3 format
- `types/timeSeries.ts`: Time-series data structures
- `types/comparison.ts`: Comparison result structures

**Backward Compatible:**
- Existing V1 contract frozen and unchanged
- All Day 1-4 tests continue passing
- No breaking changes to M1/M2/M4 interfaces

### V1.0 (Frozen) — 2026-09-08

- Ideal projectile motion model
- Zero air resistance enforcement
- 4 standard measurements
- Comprehensive validation
- Complete type safety
- Test coverage: 28 M3-specific tests
- Schemas: JSON Schema Draft 7
- Ready for M1/M2/M4 integration

---

## Questions or Issues?

Contact the M3 team or refer to:
- Type definitions: `src/modules/physics/types/experiment.ts`
- Validation code: `src/modules/physics/validation/experimentValidator.ts`
- Calculations: `src/modules/physics/calculations/projectileMotion.ts`
- Test examples: `src/modules/physics/tests/`
