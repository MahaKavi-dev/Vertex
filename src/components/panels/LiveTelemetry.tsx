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
        padding: "8px 0",
        borderBottom: "1px solid var(--vertex-border-soft, rgba(51, 65, 85, 0.25))",
      }}
    >
      <span
        style={{
          color: "var(--vertex-text-muted, #94a3b8)",
          fontSize: "0.78rem",
          fontWeight: 500,
        }}
      >
        {label}
      </span>

      <span
        style={{
          color: "var(--vertex-text, #f8fafc)",
          fontSize: "0.78rem",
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
  const snapshots = useUIStore((state) => state.simulationSnapshots);
  const latestSnapshot = snapshots[snapshots.length - 1];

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
        LIVE TELEMETRY
      </div>

      {!latestSnapshot ? (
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
          Start the simulation to view live telemetry.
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