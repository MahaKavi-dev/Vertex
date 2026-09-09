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
        padding: "14px",
        borderBottom:
          "1px solid var(--vertex-border)",
      }}
    >
      <div
        style={{
          color:
            "var(--vertex-text-secondary)",
          fontSize: "10px",
          fontWeight: 700,
          letterSpacing: "0.8px",
          marginBottom: "10px",
        }}
      >
        ANALYSIS
      </div>

      {snapshots.length === 0 ? (
        <div
          style={{
            padding: "12px",
            borderRadius: "6px",
            background:
              "var(--vertex-surface-2)",
            border:
              "1px solid var(--vertex-border-soft)",
            color:
              "var(--vertex-text-muted)",
            fontSize: "9px",
            lineHeight: 1.5,
          }}
        >
          Run the simulation to generate
          analysis results.
        </div>
      ) : (
        <div
          className="analysis-grid"
          style={{
            display: "grid",
            gridTemplateColumns:
              "1fr 1fr",
            gap: "7px",
          }}
        >
          {cards.map((card) => (
            <div
              key={card.label}
              style={{
                padding: "10px",
                borderRadius: "6px",
                background:
                  "var(--vertex-surface-2)",
                border:
                  "1px solid var(--vertex-border-soft)",
              }}
            >
              <div
                style={{
                  color:
                    "var(--vertex-text-muted)",
                  fontSize: "9px",
                  marginBottom: "5px",
                }}
              >
                {card.label}
              </div>

              <div
                style={{
                  color:
                    "var(--vertex-text)",
                  fontSize: "17px",
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                {formatValue(card.value)}

                <span
                  style={{
                    marginLeft: "4px",
                    color:
                      "var(--vertex-text-muted)",
                    fontSize: "9px",
                    fontWeight: 500,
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