import { X, Scale } from "lucide-react";
import type { SavedRun } from "../../lib/runs";
import { formatRunValue, calculateDelta } from "../../lib/comparison";

interface RunComparisonProps {
  run1: SavedRun;
  run2: SavedRun;
  experimentName?: string;
  onClose: () => void;
}

export default function RunComparison({
  run1,
  run2,
  experimentName,
  onClose,
}: RunComparisonProps) {
  const config1 = (run1.input_data || {}) as Record<string, unknown>;
  const config2 = (run2.input_data || {}) as Record<string, unknown>;

  const results1 = (run1.result_data || {}) as Record<string, unknown>;
  const results2 = (run2.result_data || {}) as Record<string, unknown>;

  const measurements1 = (
    Array.isArray(results1.measurements) ? results1.measurements : []
  ) as Array<{ id?: string; label: string; value: number; unit: string }>;
  const measurements2 = (
    Array.isArray(results2.measurements) ? results2.measurements : []
  ) as Array<{ id?: string; label: string; value: number; unit: string }>;

  const getMeasurement = (
    measurementsList: typeof measurements1,
    idOrLabel: string
  ) => {
    return measurementsList.find(
      (m) =>
        (m.id && m.id.toLowerCase() === idOrLabel.toLowerCase()) ||
        (m.label && m.label.toLowerCase() === idOrLabel.toLowerCase()) ||
        (m.label && m.label.toLowerCase().includes(idOrLabel.toLowerCase()))
    );
  };

  const configRows = [
    { label: "Initial Velocity", key: "initialVelocity", unit: "m/s" },
    { label: "Launch Angle", key: "launchAngle", unit: "°" },
    { label: "Initial Height", key: "initialHeight", unit: "m" },
    { label: "Gravity", key: "gravity", unit: "m/s²" },
    { label: "Mass", key: "mass", unit: "kg" },
  ];

  const measurementRows = [
    { label: "Maximum Height", id: "maximum_height", unit: "m" },
    { label: "Maximum Range", id: "maximum_range", unit: "m" },
    { label: "Flight Time", id: "flight_time", unit: "s" },
    { label: "Maximum Velocity", id: "maximum_velocity", unit: "m/s" },
  ];

  return (
    <div
      className="vx-run-comparison-modal"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 130,
        background: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        boxSizing: "border-box",
      }}
    >
      <div
        className="vx-run-comparison-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="run-comparison-title"
        style={{
          width: "min(720px, 95vw)",
          maxHeight: "90vh",
          background: "var(--vx-surface)",
          border: "1px solid var(--vx-border)",
          borderRadius: "var(--vx-radius-md, 8px)",
          boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          color: "var(--vx-text)",
        }}
      >
        {/* HEADER */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid var(--vx-border)",
            background: "var(--vx-surface-elevated)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Scale size={18} style={{ color: "var(--vx-primary)" }} />
            <div>
              <h3 id="run-comparison-title" style={{ margin: 0, fontSize: "15px", fontWeight: 700 }}>Run Comparison</h3>
              <p style={{ margin: "2px 0 0 0", fontSize: "11px", color: "var(--vx-text-muted)" }}>
                {experimentName ? `Experiment: ${experimentName}` : "Side-by-side run analysis"}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close comparison view"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--vx-text-muted)",
              cursor: "pointer",
              padding: "4px",
              borderRadius: "4px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <div className="vx-run-comparison-body" style={{ padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* RUN LABELS */}
          <div className="run-comparison-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", alignItems: "center" }}>
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--vx-text-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Parameter / Metric
            </div>

            <div style={{ padding: "10px 12px", borderRadius: "6px", background: "rgba(59, 130, 246, 0.1)", border: "1px solid rgba(59, 130, 246, 0.25)" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--vx-primary)" }}>RUN 1</div>
              <div style={{ fontSize: "10px", color: "var(--vx-text-subtle)", marginTop: "2px" }}>
                Status: <span style={{ color: "#22c55e", fontWeight: 600 }}>{run1.status}</span>
              </div>
            </div>

            <div style={{ padding: "10px 12px", borderRadius: "6px", background: "rgba(168, 85, 247, 0.1)", border: "1px solid rgba(168, 85, 247, 0.25)" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "#c084fc" }}>RUN 2</div>
              <div style={{ fontSize: "10px", color: "var(--vx-text-subtle)", marginTop: "2px" }}>
                Status: <span style={{ color: "#22c55e", fontWeight: 600 }}>{run2.status}</span>
              </div>
            </div>
          </div>

          {/* SECTION 1: CONFIGURATION */}
          <div>
            <h4 style={{ margin: "0 0 10px 0", fontSize: "11px", fontWeight: 700, letterSpacing: "0.5px", color: "var(--vx-text-subtle)", textTransform: "uppercase" }}>
              Configuration
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {configRows.map((row) => {
                const v1 = config1[row.key];
                const v2 = config2[row.key];
                const delta = calculateDelta(v1, v2, row.unit);

                return (
                  <div
                    key={row.key}
                    className="run-comparison-row"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr 1fr",
                      gap: "12px",
                      padding: "8px 12px",
                      borderRadius: "4px",
                      background: "var(--vx-surface-subtle)",
                      alignItems: "center",
                      fontSize: "11px",
                    }}
                  >
                    <span style={{ color: "var(--vx-text-muted)", fontWeight: 500 }}>{row.label}</span>
                    <strong style={{ color: "var(--vx-text)" }}>{formatRunValue(v1, row.unit)}</strong>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <strong style={{ color: "var(--vx-text)" }}>{formatRunValue(v2, row.unit)}</strong>
                      <span
                        style={{
                          fontSize: "10px",
                          fontFamily: "var(--vx-font-mono, monospace)",
                          color: delta.direction === "up" ? "#4ade80" : delta.direction === "down" ? "#f87171" : "var(--vx-text-subtle)",
                        }}
                      >
                        {delta.text}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION 2: MEASUREMENT RESULTS */}
          <div>
            <h4 style={{ margin: "0 0 10px 0", fontSize: "11px", fontWeight: 700, letterSpacing: "0.5px", color: "var(--vx-text-subtle)", textTransform: "uppercase" }}>
              Measurement Results (M3)
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {measurementRows.map((row) => {
                const m1 = getMeasurement(measurements1, row.id);
                const m2 = getMeasurement(measurements2, row.id);

                const v1 = m1 ? m1.value : null;
                const v2 = m2 ? m2.value : null;
                const unit = m1?.unit || m2?.unit || row.unit;

                const delta = calculateDelta(v1, v2, unit);

                return (
                  <div
                    key={row.id}
                    className="run-comparison-row"
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr 1fr",
                      gap: "12px",
                      padding: "8px 12px",
                      borderRadius: "4px",
                      background: "var(--vx-surface-subtle)",
                      alignItems: "center",
                      fontSize: "11px",
                    }}
                  >
                    <span style={{ color: "var(--vx-text-muted)", fontWeight: 500 }}>{row.label}</span>
                    <strong style={{ color: "var(--vx-text)" }}>{formatRunValue(v1, unit)}</strong>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <strong style={{ color: "var(--vx-text)" }}>{formatRunValue(v2, unit)}</strong>
                      <span
                        style={{
                          fontSize: "10px",
                          fontFamily: "var(--vx-font-mono, monospace)",
                          fontWeight: 600,
                          color: delta.direction === "up" ? "#4ade80" : delta.direction === "down" ? "#f87171" : "var(--vx-text-subtle)",
                        }}
                      >
                        {delta.text}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div
          style={{
            padding: "12px 20px",
            borderTop: "1px solid var(--vx-border)",
            background: "var(--vx-surface-elevated)",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <button
            onClick={onClose}
            style={{
              padding: "8px 16px",
              borderRadius: "var(--vx-radius-sm, 6px)",
              background: "var(--vx-primary)",
              color: "#ffffff",
              border: "none",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Close Comparison
          </button>
        </div>
      </div>
    </div>
  );
}
