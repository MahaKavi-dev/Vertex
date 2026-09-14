import { useUIStore } from "../../stores/uiStore";

function formatValue(
  value: number | undefined
): string {
  if (
    value === undefined ||
    !Number.isFinite(value)
  ) {
    return "—";
  }

  return value.toFixed(2);
}

export default function AnalysisDashboard() {
  const measurements = useUIStore(
    (state) => state.simulationMeasurements
  );

  const snapshots = useUIStore(
    (state) => state.simulationSnapshots
  );

  const maximumHeight = measurements.find(
    (measurement) =>
      measurement.id === "maximum_height"
  );

  const maximumRange = measurements.find(
    (measurement) =>
      measurement.id === "maximum_range"
  );

  const flightTime = measurements.find(
    (measurement) =>
      measurement.id === "flight_time"
  );

  const maximumVelocity = measurements.find(
    (measurement) =>
      measurement.id === "maximum_velocity"
  );

  const cards = [
    {
      label: "Maximum Height",
      value: maximumHeight?.value,
      unit: "m",
    },
    {
      label: "Maximum Range",
      value: maximumRange?.value,
      unit: "m",
    },
    {
      label: "Flight Time",
      value: flightTime?.value,
      unit: "s",
    },
    {
      label: "Maximum Velocity",
      value: maximumVelocity?.value,
      unit: "m/s",
    },
  ];

  return (
    <section
      style={{
        padding: "16px 14px",
        borderBottom: "1px solid var(--vertex-border, rgba(51, 65, 85, 0.45))",
      }}
    >
      <div
        style={{
          color: "var(--vertex-text-muted, #64748b)",
          fontSize: "0.72rem",
          fontWeight: 700,
          letterSpacing: "0.08em",
          marginBottom: "10px",
          textTransform: "uppercase",
        }}
      >
        ANALYSIS RESULTS
      </div>

      {snapshots.length === 0 ? (
        <div
          style={{
            padding: "12px",
            borderRadius: "8px",
            background: "var(--vertex-surface-2, #1e293b)",
            border: "1px solid var(--vertex-border-soft, rgba(51, 65, 85, 0.3))",
            color: "var(--vertex-text-muted, #94a3b8)",
            fontSize: "0.78rem",
            lineHeight: 1.5,
          }}
        >
          Run the simulation to generate analysis results.
        </div>
      ) : (
        <div
          className="analysis-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "8px",
          }}
        >
          {cards.map((card) => (
            <div
              key={card.label}
              style={{
                padding: "10px 12px",
                borderRadius: "8px",
                background: "var(--vertex-surface-2, #1e293b)",
                border: "1px solid var(--vertex-border-soft, rgba(51, 65, 85, 0.35))",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              <div
                style={{
                  color: "var(--vertex-text-muted, #94a3b8)",
                  fontSize: "0.72rem",
                  fontWeight: 500,
                }}
              >
                {card.label}
              </div>

              <div
                style={{
                  color: "var(--vertex-text, #f8fafc)",
                  fontSize: "1.15rem",
                  fontWeight: 700,
                  lineHeight: 1.2,
                  fontVariantNumeric: "tabular-nums",
                  display: "flex",
                  alignItems: "baseline",
                  gap: "4px",
                }}
              >
                {formatValue(card.value)}

                <span
                  style={{
                    color: "var(--vertex-blue-light, #60a5fa)",
                    fontSize: "0.7rem",
                    fontWeight: 600,
                  }}
                >
                  {card.unit}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}