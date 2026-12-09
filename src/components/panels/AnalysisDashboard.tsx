import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useUIStore } from "../../stores/uiStore";
import { getExperimentSpecForUI } from "./experimentSpecView";

function formatValue(value: number | undefined): string {
  return value !== undefined && Number.isFinite(value) ? value.toFixed(3) : "—";
}

export default function AnalysisDashboard() {
  const measurements = useUIStore((state) => state.simulationMeasurements);
  const completed = useUIStore((state) => state.simulationCompleted);
  const experimentId = useUIStore((state) => state.selectedExperiment);
  const configuration = useUIStore((state) => state.genericConfig);
  const spec = getExperimentSpecForUI(experimentId);
  const measuredById = new Map<string, (typeof measurements)[number]>();
  for (const measurement of measurements) measuredById.set(measurement.id, measurement);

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
        SIMULATION RESULTS
      </div>

      {!completed ? (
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
          role="status"
        >
          Results appear after the simulation reaches its end condition.
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.72rem" }}>
            <thead>
              <tr>
                {["Measurement", "Simulation", "Theory", "Difference", "Check"].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    style={{
                      padding: "7px 5px",
                      color: "var(--vertex-text-muted, #94a3b8)",
                      textAlign: heading === "Measurement" ? "left" : "right",
                      borderBottom: "1px solid var(--vertex-border-soft, rgba(51, 65, 85, 0.35))",
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {spec.measurements.map((measurementSpec) => {
                const measured = measuredById.get(measurementSpec.id)?.value;
                const theory = measurementSpec.theory(configuration);
                const validPair = measured !== undefined && Number.isFinite(measured) &&
                  theory !== undefined && Number.isFinite(theory);
                const difference = validPair ? Math.abs(measured - theory) : undefined;
                const tolerance = theory === undefined ? undefined : Math.abs(theory) * measurementSpec.tolerance;
                const withinTolerance = difference !== undefined && tolerance !== undefined &&
                  difference <= Math.max(tolerance, measurementSpec.tolerance * 1e-6);

                return (
                  <tr key={measurementSpec.id}>
                    <th
                      scope="row"
                      style={{
                        padding: "8px 5px",
                        color: "var(--vertex-text, #f8fafc)",
                        fontWeight: 600,
                        textAlign: "left",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {measurementSpec.label} ({measurementSpec.unit})
                    </th>
                    <td style={{ padding: "8px 5px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                      {formatValue(measured)}
                    </td>
                    <td style={{ padding: "8px 5px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                      {formatValue(theory)}
                    </td>
                    <td style={{ padding: "8px 5px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                      {formatValue(difference)}
                    </td>
                    <td
                      aria-label={withinTolerance ? "Within tolerance" : "Outside tolerance"}
                      title={`Allowed difference: ${formatValue(tolerance)} ${measurementSpec.unit}`}
                      style={{
                        padding: "8px 5px",
                        textAlign: "right",
                        color: withinTolerance ? "#22c55e" : "#f59e0b",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {withinTolerance ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
