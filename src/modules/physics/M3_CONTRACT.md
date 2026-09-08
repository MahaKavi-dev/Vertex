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

### Test Coverage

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

### Running Tests

```bash
npm test                        # Run all tests
npx vitest run src/modules/physics/tests  # M3 only
```

All 50+ tests must pass before merge.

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
if (!idealResult) {
  console.error("Could not compute result");
  return;
}

// M3 result ready for M4 storage
console.log(idealResult);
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

---

## Version History

### V1.0 (Frozen) — 2026-09-08

- Ideal projectile motion model
- Zero air resistance enforcement
- 4 standard measurements
- Comprehensive validation
- Complete type safety
- Test coverage: 50+ tests
- Schemas: JSON Schema Draft 7
- Ready for M1/M2/M4 integration

---

## Questions or Issues?

Contact the M3 team or refer to:
- Type definitions: `src/modules/physics/types/experiment.ts`
- Validation code: `src/modules/physics/validation/experimentValidator.ts`
- Calculations: `src/modules/physics/calculations/projectileMotion.ts`
- Test examples: `src/modules/physics/tests/`
