import { useState } from "react";
import { useUIStore } from "../../stores/uiStore";

import {
  calculateProjectileResult,
} from "../../modules/physics/calculations/projectileMotion";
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

  const experimentName = useUIStore(
    (state) => state.experimentName
  );

  const experimentDescription = useUIStore(
    (state) => state.experimentDescription
  );

  const setProjectileConfig = useUIStore(
    (state) => state.setProjectileConfig
  );

  const setExperimentName = useUIStore(
    (state) => state.setExperimentName
  );

  const setExperimentDescription = useUIStore(
    (state) => state.setExperimentDescription
  );

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const validation = validateProjectileMotionConfig(config);

  const result =
  simulationCompleted && validation.valid
    ? calculateProjectileResult(config)
    : undefined;

  const updateConfig = (
    key: keyof typeof config,
    value: number
  ) => {
    setProjectileConfig({
      ...config,
      [key]: value,
    });
  };

  const handleSaveExperiment = async () => {
    if (!validation.valid) {
      setSaveMessage(
        "Fix the configuration before saving."
      );
      return;
    }

    if (!experimentName.trim()) {
      setSaveMessage(
        "Enter an experiment name."
      );
      return;
    }

    try {
      setSaving(true);
      setSaveMessage("");

      const { saveExperiment } = await import(
        "../../lib/experiments"
      );

      await saveExperiment(
        experimentName.trim(),
        experimentDescription.trim(),
        "projectile_motion",
        config as unknown as Record<string, unknown>
      );

      setSaveMessage(
        "Experiment saved successfully."
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "";

      if (
        message.includes("supabaseUrl is required") ||
        message.includes("supabase")
      ) {
        setSaveMessage(
          "Cloud save isn't available yet. Please configure Supabase."
        );
      } else {
        setSaveMessage(
          message || "Failed to save experiment."
        );
      }
    } finally {
      setSaving(false);
    }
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

      {/* EXPLANATION */}

      <section className="panel-section">
        <div className="section-title">
          EXPLAINER
        </div>

        <div
          style={{
            marginBottom: "7px",
            color: "#e2e8f0",
            fontSize: "13px",
            fontWeight: 650,
          }}
        >
          Projectile Motion
        </div>

        <div
          style={{
            color: "#94a3b8",
            fontSize: "10px",
            lineHeight: 1.7,
          }}
        >
          Projectile motion describes the movement
          of an object launched into the air. Its path
          is influenced by the initial velocity, launch
          angle, and gravity.
        </div>

        <div
          style={{
            marginTop: "10px",
            padding: "9px 10px",
            borderRadius: "6px",
            background: "rgba(37, 99, 235, 0.08)",
            border:
              "1px solid rgba(59, 130, 246, 0.18)",
            color: "#64748b",
            fontSize: "9px",
            lineHeight: 1.6,
          }}
        >
          💡 Try changing the launch angle or
          velocity and observe how the trajectory
          changes.
        </div>
      </section>

      {/* EXPERIMENT */}

      <section className="panel-section">
        <div className="section-title">
          EXPERIMENT
        </div>

        <div
          style={{
            marginBottom: "10px",
          }}
        >
          <label
            htmlFor="experiment-name"
            style={{
              display: "block",
              marginBottom: "5px",
              color: "#94a3b8",
              fontSize: "10px",
            }}
          >
            Experiment Name
          </label>

          <input
            id="experiment-name"
            type="text"
            value={experimentName}
            onChange={(event) =>
              setExperimentName(
                event.target.value
              )
            }
            placeholder="Enter experiment name"
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "8px 9px",
              borderRadius: "6px",
              border:
                "1px solid rgba(148, 163, 184, 0.2)",
              background:
                "rgba(15, 23, 42, 0.7)",
              color: "#e2e8f0",
              fontSize: "10px",
              outline: "none",
            }}
          />
        </div>

        <div>
          <label
            htmlFor="experiment-description"
            style={{
              display: "block",
              marginBottom: "5px",
              color: "#94a3b8",
              fontSize: "10px",
            }}
          >
            Description
          </label>

          <textarea
            id="experiment-description"
            value={experimentDescription}
            onChange={(event) =>
              setExperimentDescription(
                event.target.value
              )
            }
            placeholder="Describe your experiment..."
            rows={3}
            style={{
              width: "100%",
              boxSizing: "border-box",
              padding: "8px 9px",
              borderRadius: "6px",
              border:
                "1px solid rgba(148, 163, 184, 0.2)",
              background:
                "rgba(15, 23, 42, 0.7)",
              color: "#e2e8f0",
              fontSize: "10px",
              lineHeight: 1.5,
              resize: "vertical",
              outline: "none",
            }}
          />
        </div>

        <button
          type="button"
          onClick={handleSaveExperiment}
          disabled={saving}
          style={{
            width: "100%",
            marginTop: "10px",
            padding: "9px 10px",
            borderRadius: "6px",
            border:
              "1px solid rgba(59, 130, 246, 0.35)",
            background: saving
              ? "rgba(59, 130, 246, 0.08)"
              : "rgba(37, 99, 235, 0.18)",
            color: "#93c5fd",
            fontSize: "10px",
            fontWeight: 700,
            cursor: saving
              ? "not-allowed"
              : "pointer",
          }}
        >
          {saving
            ? "Saving..."
            : "💾 Save Experiment"}
        </button>

        {saveMessage && (
          <div
            style={{
              marginTop: "7px",
              color: saveMessage.includes(
                "successfully"
              )
                ? "#4ade80"
                : "#f87171",
              fontSize: "9px",
              lineHeight: 1.5,
            }}
          >
            {saveMessage}
          </div>
        )}
      </section>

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
      </section>

      {/* OBSERVATIONS */}

        <section className="panel-section">
          <div className="section-title">
            OBSERVATIONS
          </div>

          {result ? (
            <>
              {result.measurements.map((measurement) => (
                <Measurement
                  key={measurement.id}
                  label={measurement.label}
                  value={`${measurement.value.toFixed(2)} ${measurement.unit}`}
                />
              ))}
            </>
          ) : (
            <div
              style={{
                color: "#64748b",
                fontSize: "9px",
              }}
            >
              Results will appear after the simulation completes.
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

interface MeasurementProps {
  label: string;
  value: string;
}

function Measurement({
  label,
  value,
}: MeasurementProps) {
  return (
    <div className="measurement-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}