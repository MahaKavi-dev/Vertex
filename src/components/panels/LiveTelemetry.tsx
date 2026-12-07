import { useUIStore } from "../../stores/uiStore";

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toFixed(2) : "—";
}

function formatVector(
  vector: { x: number; y: number; z: number },
  unit: string
): string {
  return `(${formatNumber(vector.x)}, ${formatNumber(vector.y)}, ${formatNumber(vector.z)}) ${unit}`;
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
  const telemetryValues = latestSnapshot
    ? [
      latestSnapshot.time,
      latestSnapshot.position.x,
      latestSnapshot.position.y,
      latestSnapshot.position.z,
      latestSnapshot.velocity.x,
      latestSnapshot.velocity.y,
      latestSnapshot.velocity.z,
      latestSnapshot.acceleration.x,
      latestSnapshot.acceleration.y,
      latestSnapshot.acceleration.z,
    ]
    : [];
  const hasNonFiniteTelemetry = telemetryValues.some((value) => !Number.isFinite(value));

  return (
    <section
      data-testid="live-telemetry"
      data-non-finite={hasNonFiniteTelemetry ? "true" : "false"}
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
          {hasNonFiniteTelemetry && (
            <div role="alert" style={{ color: "#f87171", fontSize: "0.75rem" }}>
              Non-finite simulation telemetry detected.
            </div>
          )}
          <TelemetryRow
            label="Time"
            value={`${formatNumber(latestSnapshot.time)} s`}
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