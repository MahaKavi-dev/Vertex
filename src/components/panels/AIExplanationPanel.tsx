import { useUIStore } from "../../stores/uiStore";
import { getExperimentDefinition } from "../../modules/experiments/experimentRegistry";
import { generateAIExplanation } from "../../lib/ai";
import { Sparkles, AlertCircle, RefreshCw } from "lucide-react";

export default function AIExplanationPanel() {
  const simulationCompleted = useUIStore((state) => state.simulationCompleted);
  const simulationMeasurements = useUIStore((state) => state.simulationMeasurements);
  const selectedExperiment = useUIStore((state) => state.selectedExperiment);
  const genericConfig = useUIStore((state) => state.genericConfig);
  const experimentName = useUIStore((state) => state.experimentName);
  const experimentDescription = useUIStore((state) => state.experimentDescription);

  const aiExplanation = useUIStore((state) => state.aiExplanation);
  const aiLoading = useUIStore((state) => state.aiLoading);
  const aiError = useUIStore((state) => state.aiError);

  const setAIExplanation = useUIStore((state) => state.setAIExplanation);
  const setAILoading = useUIStore((state) => state.setAILoading);
  const setAIError = useUIStore((state) => state.setAIError);

  const canGenerate = simulationCompleted && simulationMeasurements.length > 0;

  const handleGenerateExplanation = async () => {
    if (!canGenerate || aiLoading) return;

    try {
      setAILoading(true);
      setAIError(null);

      const definition = getExperimentDefinition(selectedExperiment);
      const experimentPayload = {
        name: experimentName.trim() || definition?.name || selectedExperiment,
        description: experimentDescription.trim() || definition?.description || "Physics simulation",
        experiment_type: selectedExperiment,
        configuration: genericConfig,
      };

      const resultPayload = {
        measurements: simulationMeasurements as unknown as Array<Record<string, unknown>>,
      };

      const explanationText = await generateAIExplanation(
        experimentPayload,
        resultPayload,
        `Explain the ${definition?.name || selectedExperiment} experiment. Use the provided configuration and measurements to explain the physics, important trends, and what the result means.`,
      );
      setAIExplanation(explanationText);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to generate explanation right now.";
      setAIError(message);
    } finally {
      setAILoading(false);
    }
  };

  return (
    <section
      className="panel-section"
      style={{
        padding: "14px",
        borderBottom: "1px solid var(--vertex-border)",
      }}
    >
      {/* SECTION TITLE */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          color: "var(--vertex-text-secondary)",
          fontSize: "10px",
          fontWeight: 700,
          letterSpacing: "0.8px",
          marginBottom: "10px",
        }}
      >
        <Sparkles size={13} style={{ color: "#60a5fa" }} />
        <span>AI EXPLANATION</span>
      </div>

      <div
        style={{
          marginBottom: "7px",
          color: "var(--vertex-text)",
          fontSize: "13px",
          fontWeight: 650,
        }}
      >
        Experiment Insights
      </div>

      <div
        style={{
          color: "var(--vertex-text-muted)",
          fontSize: "10px",
          lineHeight: 1.6,
          marginBottom: "10px",
        }}
      >
        Get an educational explanation grounded in this experiment's configuration and measured results.
      </div>

      {/* GENERATE BUTTON */}
      <button
        type="button"
        onClick={handleGenerateExplanation}
        disabled={!canGenerate || aiLoading}
        style={{
          width: "100%",
          padding: "9px 10px",
          borderRadius: "6px",
          border: canGenerate && !aiLoading
            ? "1px solid rgba(59, 130, 246, 0.4)"
            : "1px solid var(--vertex-border-soft)",
          background: aiLoading
            ? "rgba(59, 130, 246, 0.1)"
            : canGenerate
            ? "linear-gradient(135deg, rgba(37, 99, 235, 0.25), rgba(99, 102, 241, 0.25))"
            : "var(--vertex-surface-2)",
          color: canGenerate && !aiLoading
            ? "#93c5fd"
            : "var(--vertex-text-subtle)",
          fontSize: "11px",
          fontWeight: 700,
          cursor: canGenerate && !aiLoading ? "pointer" : "not-allowed",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "6px",
          transition: "all 0.15s ease",
        }}
      >
        {aiLoading ? (
          <>
            <RefreshCw size={13} className="spin" />
            <span>Generating Explanation...</span>
          </>
        ) : (
          <>
            <Sparkles size={13} />
            <span>{aiExplanation ? "Regenerate AI Explanation" : "Generate AI Explanation"}</span>
          </>
        )}
      </button>

      {/* BEFORE COMPLETION HELPER NOTE */}
      {!simulationCompleted && !aiExplanation && !aiLoading && (
        <div
          style={{
            marginTop: "8px",
            padding: "8px 9px",
            borderRadius: "5px",
            background: "rgba(37, 99, 235, 0.06)",
            border: "1px solid rgba(59, 130, 246, 0.15)",
            color: "var(--vertex-text-muted)",
            fontSize: "9px",
            lineHeight: 1.5,
          }}
        >
          💡 Run the simulation to completion to generate an AI explanation of your results.
        </div>
      )}

      {/* ERROR STATE */}
      {aiError && (
        <div
          style={{
            marginTop: "10px",
            padding: "9px",
            borderRadius: "6px",
            background: "rgba(239, 68, 68, 0.08)",
            border: "1px solid rgba(239, 68, 68, 0.25)",
            color: "#f87171",
            fontSize: "10px",
            lineHeight: 1.5,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "5px", marginBottom: "4px", fontWeight: 600 }}>
            <AlertCircle size={13} />
            <span>Unable to Generate Explanation</span>
          </div>
          <div>{aiError}</div>
          <button
            onClick={handleGenerateExplanation}
            style={{
              marginTop: "6px",
              padding: "4px 8px",
              borderRadius: "4px",
              background: "rgba(239, 68, 68, 0.15)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              color: "#fca5a5",
              fontSize: "9px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try Again
          </button>
        </div>
      )}

      {/* SUCCESS STATE — AI EXPLANATION TEXT */}
      {aiExplanation && !aiLoading && (
        <div
          style={{
            marginTop: "12px",
            padding: "10px 12px",
            borderRadius: "6px",
            background: "var(--vertex-surface-2)",
            border: "1px solid rgba(59, 130, 246, 0.25)",
            color: "var(--vertex-text)",
            fontSize: "10px",
            lineHeight: 1.7,
            whiteSpace: "pre-line",
          }}
        >
          <div
            style={{
              color: "#60a5fa",
              fontSize: "9px",
              fontWeight: 700,
              letterSpacing: "0.5px",
              marginBottom: "6px",
              textTransform: "uppercase",
            }}
          >
            AI Educational Insights
          </div>
          {aiExplanation}
        </div>
      )}
    </section>
  );
}
