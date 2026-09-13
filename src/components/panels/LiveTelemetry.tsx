import { useUIStore } from "../../stores/uiStore";

function formatVector(
  vector: { x: number; y: number; z: number },
  unit: string
): string {
  return `(${vector.x.toFixed(2)}, ${vector.y.toFixed(2)}, ${vector.z.toFixed(2)}) ${unit}`;
}

function TelemetryRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "10px",
        padding: "7px 0",
        borderBottom:
          "1px solid var(--vertex-border-soft)",
      }}
    >
      <span
        style={{
          color: "var(--vertex-text-muted)",
          fontSize: "9px",
        }}
      >
        {label}
      </span>

      <span
        style={{
          color: "var(--vertex-text)",
          fontSize: "9px",
          fontWeight: 600,
          textAlign: "right",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {value}
      </span>
    </div>
  );
}

export default function LiveTelemetry() {
  const snapshots = useUIStore(
    (state) => state.simulationSnapshots
  );

  const latestSnapshot =
    snapshots[snapshots.length - 1];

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
          color: "var(--vertex-text-secondary)",
          fontSize: "10px",
          fontWeight: 700,
          letterSpacing: "0.8px",
          marginBottom: "10px",
        }}
      >
        LIVE TELEMETRY
      </div>

      {!latestSnapshot ? (
        <div
          style={{
            padding: "12px",
            borderRadius: "6px",
            background:
              "var(--vertex-surface-2)",
            border:
              "1px solid var(--vertex-border-soft)",
            color: "var(--vertex-text-muted)",
            fontSize: "9px",
            lineHeight: 1.5,
          }}
        >
          Start the simulation to view live
          telemetry.
        </div>
      ) : (
        <div>
          <TelemetryRow
            label="Time"
            value={`${latestSnapshot.time.toFixed(2)} s`}
          />

          <TelemetryRow
            label="Position"
            value={formatVector(
              latestSnapshot.position,
              "m"
            )}
          />

          <TelemetryRow
            label="Velocity"
            value={formatVector(
              latestSnapshot.velocity,
              "m/s"
            )}
          />

          <TelemetryRow
            label="Acceleration"
            value={formatVector(
              latestSnapshot.acceleration,
              "m/s²"
            )}
          />
        </div>
      )}
    </section>
  );
}