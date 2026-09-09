import { useUIStore } from "../../stores/uiStore";
import AIExplanationPanel from "./AIExplanationPanel";

import {
  validateProjectileMotionConfig,
} from "../../modules/physics/validation/experimentValidator";

export default function ExperimentPanel() {
  const config = useUIStore(
    (state) => state.projectileConfig
  );

  const simulationRunning = useUIStore(
    (state) => state.simulationRunning
  );
  const simulationCompleted = useUIStore(
  (state) => state.simulationCompleted
  );
  const simulationTime = useUIStore(
    (state) => state.simulationTime
  );
  const simulationError = useUIStore(
    (state) => state.simulationError
  );

  const setProjectileConfig = useUIStore(
    (state) => state.setProjectileConfig
  );

  const validation = validateProjectileMotionConfig(config);

  const updateConfig = (
    key: keyof typeof config,
    value: number
  ) => {
    setProjectileConfig({
      ...config,
      [key]: value,
    });
  };

  return (
    <aside className="experiment-panel">
      {/* HEADER */}

      <div className="experiment-header">
        <div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "7px",
            }}
          >
            <span
              style={{
                color: "#60a5fa",
                fontSize: "15px",
              }}
            >
              ✦
            </span>

            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                letterSpacing: "0.5px",
                color: "#f8fafc",
              }}
            >
              VERTEX EXPLAINER
            </span>
          </div>

          <div
            style={{
              marginTop: "5px",
              color: "#64748b",
              fontSize: "9px",
            }}
          >
            Interactive experiment guide
          </div>
        </div>

        <div
          className="status-dot"
          style={{
            background: simulationRunning
              ? "#22c55e"
              : "#64748b",
          }}
        />
      </div>

      {/* AI EXPLANATION */}

      <AIExplanationPanel />

      {/* PARAMETERS */}

      <section className="panel-section">
        <div className="section-title">
          PARAMETERS
        </div>

        <SliderControl
          label="Initial Velocity"
          value={config.initialVelocity}
          min={0}
          max={50}
          step={1}
          unit="m/s"
          onChange={(value) =>
            updateConfig(
              "initialVelocity",
              value
            )
          }
        />

        <SliderControl
          label="Launch Angle"
          value={config.launchAngle}
          min={0}
          max={90}
          step={1}
          unit="°"
          onChange={(value) =>
            updateConfig(
              "launchAngle",
              value
            )
          }
        />

        <SliderControl
          label="Initial Height"
          value={config.initialHeight}
          min={0}
          max={20}
          step={0.5}
          unit="m"
          onChange={(value) =>
            updateConfig(
              "initialHeight",
              value
            )
          }
        />

        <SliderControl
          label="Gravity"
          value={config.gravity}
          min={0.1}
          max={20}
          step={0.01}
          unit="m/s²"
          onChange={(value) =>
            updateConfig(
              "gravity",
              value
            )
          }
        />

        <SliderControl
          label="Mass"
          value={config.mass}
          min={0.1}
          max={10}
          step={0.1}
          unit="kg"
          onChange={(value) =>
            updateConfig(
              "mass",
              value
            )
          }
        />

        {/* AIR RESISTANCE — FIXED FOR IDEAL PROJECTILE V1 */}

        <div>
          <SliderControl
            label="Air Resistance"
            value={0}
            min={0}
            max={1}
            step={0.01}
            unit=""
            onChange={() => {}}
            disabled
          />

          <p
            style={{
              marginTop: "2px",
              color: "#64748b",
              fontSize: "10px",
              lineHeight: 1.3,
            }}
          >
            Fixed at 0 for Ideal Projectile Motion
          </p>
        </div>

        {/* VALIDATION */}

        {!validation.valid && (
          <div
            style={{
              marginTop: "10px",
              padding: "8px",
              borderRadius: "6px",
              background:
                "rgba(239, 68, 68, 0.08)",
              border:
                "1px solid rgba(239, 68, 68, 0.2)",
              color: "#f87171",
              fontSize: "9px",
              lineHeight: 1.5,
            }}
          >
            {validation.errors.map(
              (error) => (
                <div key={error.field}>
                  {error.message}
                </div>
              )
            )}
          </div>
        )}
      </section>

      {/* SIMULATION */}

      <section className="panel-section">
        <div className="section-title">
          SIMULATION
        </div>

        <div className="simulation-status">
          <span
            className="status-dot"
            style={{
              background: simulationRunning
                ? "#22c55e"
                : "#64748b",
            }}
          />

          <span>
            {simulationCompleted
              ? "Completed"
              : simulationRunning
                ? "Running"
                : simulationTime > 0
                  ? "Paused"
                  : "Ready"}
          </span>

          <span className="simulation-time">
            {simulationTime.toFixed(2)} s
          </span>
        </div>

        {simulationError && (
          <div
            style={{
              marginTop: "8px",
              padding: "8px",
              borderRadius: "6px",
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid rgba(239, 68, 68, 0.2)",
              color: "#f87171",
              fontSize: "9px",
              lineHeight: 1.5,
            }}
          >
            {simulationError}
          </div>
        )}
      </section>
    </aside>
  );
}

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
  disabled?: boolean;
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
  disabled = false,
}: SliderControlProps) {
  return (
    <div className="slider-control">
      <div className="slider-label">
        <span>{label}</span>

        <strong>
          {value.toFixed(
            step < 1 ? 2 : 0
          )}{" "}
          {unit}
        </strong>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) =>
          onChange(
            Number(event.target.value)
          )
        }
      />
    </div>
  );
}