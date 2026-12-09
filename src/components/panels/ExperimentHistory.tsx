import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { X, Trash2, Play, Calendar, AlertCircle, Clock, ChevronDown, ChevronUp, Download, Star } from "lucide-react";

import { useUIStore } from "../../stores/uiStore";
import { getSavedExperiments, deleteExperiment, type SavedExperiment } from "../../lib/experiments";
import { getSavedRuns, type SavedRun } from "../../lib/runs";
import { getCurrentUser } from "../../lib/auth";
import { exportRunAsJSON, exportRunAsCSV } from "../../lib/runExport";
import { getFavoriteExperimentIds, setFavoriteExperiment, removeFavoriteExperiment } from "../../lib/favorites";
import RunComparison from "./RunComparison";

function formatDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

export default function ExperimentHistory() {
  const activePanel = useUIStore((state) => state.activePanel);
  const setActivePanel = useUIStore((state) => state.setActivePanel);
  const loadExperimentConfig = useUIStore((state) => state.loadExperimentConfig);

  const [experiments, setExperiments] = useState<SavedExperiment[]>([]);
  const [runs, setRuns] = useState<SavedRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [expandedRunExpId, setExpandedRunExpId] = useState<string | null>(null);

  const [compareRun1, setCompareRun1] = useState<SavedRun | null>(null);
  const [compareRun2, setCompareRun2] = useState<SavedRun | null>(null);
  const [activeCompareExpName, setActiveCompareExpName] = useState<string | undefined>(undefined);
  const [isComparisonOpen, setIsComparisonOpen] = useState(false);

  const handleSelectRunForCompare = (run: SavedRun, expName?: string) => {
    if (compareRun1?.id === run.id) {
      setCompareRun1(null);
      return;
    }
    if (compareRun2?.id === run.id) {
      setCompareRun2(null);
      return;
    }
    if (!compareRun1) {
      setCompareRun1(run);
      if (expName) setActiveCompareExpName(expName);
    } else if (!compareRun2) {
      setCompareRun2(run);
      if (expName) setActiveCompareExpName(expName);
    } else {
      setCompareRun2(run);
      if (expName) setActiveCompareExpName(expName);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      setLoading(true);
      try {
        setErrorMsg(null);
        const user = await getCurrentUser();
        if (!isMounted) return;

        if (!user) {
          setIsAuthenticated(false);
          setCurrentUserId(null);
          setFavoriteIds([]);
          setLoading(false);
          return;
        }

        setIsAuthenticated(true);
        setCurrentUserId(user.id);
        setFavoriteIds(getFavoriteExperimentIds(user.id));

        const [savedExpList, savedRunsList] = await Promise.all([
          getSavedExperiments(),
          getSavedRuns().catch(() => []),
        ]);

        if (isMounted) {
          setExperiments(savedExpList);
          setRuns(savedRunsList);
        }
      } catch (err) {
        if (!isMounted) return;
        const message = err instanceof Error ? err.message : "Failed to load experiment history.";
        if (message.toLowerCase().includes("user is not authenticated") || message.toLowerCase().includes("auth")) {
          setIsAuthenticated(false);
        } else {
          setErrorMsg(message);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    if (activePanel === "my-experiments" || activePanel === "recent" || activePanel === "favorites") {
      void loadData();
    }

    const handleExperimentsUpdated = () => {
      if (activePanel === "my-experiments" || activePanel === "recent" || activePanel === "favorites") {
        void loadData();
      }
    };

    window.addEventListener("vertex:experiments-updated", handleExperimentsUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener("vertex:experiments-updated", handleExperimentsUpdated);
    };
  }, [activePanel]);

  const handleOpenExperiment = (exp: SavedExperiment) => {
    loadExperimentConfig({
      name: exp.name,
      description: exp.description,
      experimentType: exp.experiment_type,
      configuration: exp.configuration,
    });
    setActivePanel(null);
  };

  const handleDeleteExperiment = async (expId: string) => {
    try {
      setDeletingId(expId);
      await deleteExperiment(expId);
      setExperiments((prev) => prev.filter((exp) => exp.id !== expId));
      setRuns((prev) => prev.filter((run) => run.experiment_id !== expId));
      if (currentUserId) {
        setFavoriteIds(removeFavoriteExperiment(currentUserId, expId));
      }
      setConfirmDeleteId(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete experiment.";
      setErrorMsg(message);
    } finally {
      setDeletingId(null);
    }
  };

  const visibleExperiments = useMemo(() => {
    if (activePanel === "favorites") {
      return experiments.filter((exp) => favoriteIds.includes(exp.id));
    }

    if (activePanel === "recent") {
      return [...experiments]
        .sort((a, b) => {
          const aDate = new Date(a.updated_at || a.created_at).getTime();
          const bDate = new Date(b.updated_at || b.created_at).getTime();
          return bDate - aDate;
        })
        .slice(0, 5);
    }

    return experiments;
  }, [activePanel, experiments, favoriteIds]);

  const toggleFavorite = (experimentId: string) => {
    if (!currentUserId) return;

    const nextFavorite = !favoriteIds.includes(experimentId);
    setFavoriteIds(
      setFavoriteExperiment(currentUserId, experimentId, nextFavorite)
    );
  };

  const panelTitle =
    activePanel === "recent"
      ? "RECENT EXPERIMENTS"
      : activePanel === "favorites"
      ? "FAVORITE EXPERIMENTS"
      : "MY EXPERIMENTS";

  return (
    <div
      className="vx-experiment-history-overlay"
      style={{
        position: "fixed",
        top: 0,
        right: 0,
        bottom: 0,
        width: "min(420px, 100%)",
        zIndex: 120,
        background: "var(--vx-surface)",
        borderLeft: "1px solid var(--vx-border)",
        boxShadow: "-10px 0 30px rgba(0, 0, 0, 0.4)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* HEADER */}
      <div
        style={{
          padding: "16px 18px",
          borderBottom: "1px solid var(--vx-border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "var(--vx-surface-elevated)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Clock size={16} style={{ color: "var(--vx-primary)" }} />
          <span
            style={{
              fontSize: "13px",
              fontWeight: 700,
              letterSpacing: "0.6px",
              color: "var(--vx-text)",
            }}
          >
            {panelTitle}
          </span>
        </div>

        <button
          onClick={() => setActivePanel(null)}
          aria-label="Close panel"
          style={{
            background: "transparent",
            border: "none",
            color: "var(--vx-text-subtle)",
            cursor: "pointer",
            padding: "4px",
            borderRadius: "var(--vx-radius-sm)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <X size={18} />
        </button>
      </div>

      {/* CONTENT AREA */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        {/* ERROR ALERT */}
        {errorMsg && (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "var(--vx-radius-sm)",
              background: "rgba(239, 68, 68, 0.1)",
              border: "1px solid rgba(239, 68, 68, 0.25)",
              color: "#f87171",
              fontSize: "11px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* LOADING STATE */}
        {loading ? (
          <div
            style={{
              padding: "32px 16px",
              textAlign: "center",
              color: "var(--vx-text-muted)",
              fontSize: "12px",
            }}
          >
            <div
              style={{
                width: "24px",
                height: "24px",
                margin: "0 auto 12px auto",
                borderRadius: "50%",
                border: "2px solid var(--vx-border)",
                borderTopColor: "var(--vx-primary)",
                animation: "spin 0.8s linear infinite",
              }}
            />
            Loading saved experiments...
          </div>
        ) : !isAuthenticated ? (
          /* UNAUTHENTICATED STATE */
          <div
            style={{
              padding: "24px 16px",
              borderRadius: "var(--vx-radius-sm)",
              background: "var(--vx-surface-subtle)",
              border: "1px solid var(--vx-border)",
              textAlign: "center",
            }}
          >
            <div
              style={{
                fontSize: "14px",
                fontWeight: 600,
                color: "var(--vx-text)",
                marginBottom: "6px",
              }}
            >
              Sign In Required
            </div>
            <p
              style={{
                fontSize: "11px",
                color: "var(--vx-text-muted)",
                lineHeight: 1.5,
                marginBottom: "14px",
              }}
            >
              Sign in to save experiments, telemetry logs, and view your run history.
            </p>
            <Link
              to="/login"
              onClick={() => setActivePanel(null)}
              style={{
                display: "inline-block",
                padding: "8px 16px",
                borderRadius: "var(--vx-radius-sm)",
                background: "var(--vx-primary)",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Sign In to VERTEX
            </Link>
          </div>
        ) : visibleExperiments.length === 0 ? (
          /* EMPTY STATE */
          <div
            style={{
              padding: "28px 16px",
              borderRadius: "var(--vx-radius-sm)",
              background: "var(--vx-surface-subtle)",
              border: "1px solid var(--vx-border)",
              textAlign: "center",
            }}
          >
            <Clock size={28} style={{ color: "var(--vx-text-subtle)", marginBottom: "8px" }} />
            <div
              style={{
                fontSize: "13px",
                fontWeight: 600,
                color: "var(--vx-text)",
                marginBottom: "4px",
              }}
            >
              {activePanel === "favorites"
                ? "No Favorite Experiments"
                : activePanel === "recent"
                ? "No Recent Experiments"
                : "No Saved Experiments"}
            </div>
            <p
              style={{
                fontSize: "11px",
                color: "var(--vx-text-muted)",
                lineHeight: 1.5,
              }}
            >
              {activePanel === "favorites"
                ? "Star an experiment to find it here."
                : activePanel === "recent"
                ? "Experiments you save will appear here."
                : "Save an experiment from the Physics Lab to build your library."}
            </p>
          </div>
        ) : (
          /* EXPERIMENT LIST */
          <>
            {(compareRun1 || compareRun2) && (
              <div
                style={{
                  padding: "10px 12px",
                  marginBottom: "12px",
                  borderRadius: "var(--vx-radius-sm)",
                  background: "var(--vx-surface-elevated)",
                  border: "1px solid var(--vx-primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  fontSize: "11px",
                }}
              >
                <div>
                  <span style={{ color: "var(--vx-text)", fontWeight: 600 }}>Compare: </span>
                  <span style={{ color: compareRun1 ? "var(--vx-primary)" : "var(--vx-text-muted)" }}>
                    {compareRun1 ? "Run 1 ✓" : "Select Run 1"}
                  </span>
                  <span style={{ color: "var(--vx-text-subtle)", margin: "0 6px" }}>vs</span>
                  <span style={{ color: compareRun2 ? "#c084fc" : "var(--vx-text-muted)" }}>
                    {compareRun2 ? "Run 2 ✓" : "Select Run 2"}
                  </span>
                </div>

                <div style={{ display: "flex", gap: "6px" }}>
                  {compareRun1 && compareRun2 && (
                    <button
                      onClick={() => setIsComparisonOpen(true)}
                      style={{
                        padding: "4px 10px",
                        borderRadius: "4px",
                        background: "var(--vx-primary)",
                        color: "#ffffff",
                        border: "none",
                        fontSize: "10px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Compare
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setCompareRun1(null);
                      setCompareRun2(null);
                    }}
                    style={{
                      padding: "4px 8px",
                      borderRadius: "4px",
                      background: "transparent",
                      border: "1px solid var(--vx-border)",
                      color: "var(--vx-text-subtle)",
                      fontSize: "10px",
                      cursor: "pointer",
                    }}
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            {visibleExperiments.map((exp) => {
              const expRuns = runs.filter((r) => r.experiment_id === exp.id);
              const isDeleting = deletingId === exp.id;
              const isConfirmingDelete = confirmDeleteId === exp.id;
              const isRunsExpanded = expandedRunExpId === exp.id;

              return (
                <div
                  key={exp.id}
                  style={{
                    borderRadius: "var(--vx-radius-sm)",
                    background: "var(--vx-surface-subtle)",
                    border: "1px solid var(--vx-border)",
                    padding: "14px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                    transition: "border-color 0.15s ease",
                  }}
                >
                  {/* CARD TOP */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                    <div style={{ minWidth: 0 }}>
                      <h4
                        style={{
                          margin: 0,
                          fontSize: "13px",
                          fontWeight: 700,
                          color: "var(--vx-text)",
                        }}
                      >
                        {exp.name}
                      </h4>
                      {exp.description && (
                        <p
                          style={{
                            margin: "3px 0 0 0",
                            fontSize: "10px",
                            color: "var(--vx-text-muted)",
                            lineHeight: 1.4,
                          }}
                        >
                          {exp.description}
                        </p>
                      )}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "5px", flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(exp.id)}
                        aria-label={favoriteIds.includes(exp.id) ? `Remove ${exp.name} from favorites` : `Add ${exp.name} to favorites`}
                        title={favoriteIds.includes(exp.id) ? "Remove from favorites" : "Add to favorites"}
                        style={{
                          width: "28px",
                          height: "28px",
                          borderRadius: "var(--vx-radius-sm)",
                          border: "1px solid var(--vx-border)",
                          background: favoriteIds.includes(exp.id) ? "rgba(250, 204, 21, 0.12)" : "transparent",
                          color: favoriteIds.includes(exp.id) ? "#eab308" : "var(--vx-text-subtle)",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Star size={13} fill={favoriteIds.includes(exp.id) ? "currentColor" : "none"} />
                      </button>
                      <span
                        style={{
                          padding: "2px 6px",
                          borderRadius: "4px",
                          background: "rgba(59, 130, 246, 0.12)",
                          border: "1px solid rgba(59, 130, 246, 0.25)",
                          color: "var(--vx-primary)",
                          fontSize: "9px",
                          fontWeight: 600,
                          textTransform: "uppercase",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {exp.experiment_type.replace("_", " ")}
                      </span>
                    </div>
                  </div>

                  {/* DATE METADATA */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      color: "var(--vx-text-subtle)",
                      fontSize: "10px",
                    }}
                  >
                    <Calendar size={12} />
                    <span>{formatDate(exp.created_at)}</span>
                  </div>

                  {/* CONFIG SUMMARY PILLS */}
                  {exp.configuration && (
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "4px",
                        marginTop: "2px",
                      }}
                    >
                      <span className="config-pill">v₀: {Number(exp.configuration.initialVelocity)} m/s</span>
                      <span className="config-pill">θ: {Number(exp.configuration.launchAngle)}°</span>
                      <span className="config-pill">h₀: {Number(exp.configuration.initialHeight)} m</span>
                      <span className="config-pill">g: {Number(exp.configuration.gravity)} m/s²</span>
                    </div>
                  )}

                  {/* RUN HISTORY COLLAPSIBLE SECTION */}
                  {expRuns.length > 0 && (
                    <div
                      style={{
                        marginTop: "4px",
                        borderTop: "1px solid var(--vx-border-subtle)",
                        paddingTop: "6px",
                      }}
                    >
                      <button
                        onClick={() => setExpandedRunExpId(isRunsExpanded ? null : exp.id)}
                        style={{
                          background: "transparent",
                          border: "none",
                          padding: "4px 0",
                          width: "100%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          color: "var(--vx-primary)",
                          fontSize: "10px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        <span>
                          Run History ({expRuns.length} {expRuns.length === 1 ? "run" : "runs"})
                        </span>
                        {isRunsExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>

                      {isRunsExpanded && (
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "6px" }}>
                          {expRuns.map((run) => {
                            const results = run.result_data as Record<string, unknown> | null;
                            const measurements = results?.measurements as Array<{ label: string; value: number; unit: string }> | undefined;
                            const isRun1 = compareRun1?.id === run.id;
                            const isRun2 = compareRun2?.id === run.id;

                            return (
                              <div
                                key={run.id}
                                style={{
                                  padding: "8px",
                                  borderRadius: "4px",
                                  background: "var(--vx-surface)",
                                  border: isRun1
                                    ? "1px solid var(--vx-primary)"
                                    : isRun2
                                    ? "1px solid #c084fc"
                                    : "1px solid var(--vx-border-subtle)",
                                  fontSize: "10px",
                                }}
                              >
                                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                                  <span style={{ color: "#22c55e", fontWeight: 600 }}>Status: {run.status}</span>
                                  <span style={{ color: "var(--vx-text-subtle)" }}>{formatDate(run.created_at)}</span>
                                </div>

                                {measurements && Array.isArray(measurements) && measurements.length > 0 ? (
                                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px", marginTop: "4px" }}>
                                    {measurements.map((m) => (
                                      <div key={m.label} style={{ color: "var(--vx-text-muted)", fontSize: "9px" }}>
                                        {m.label}: <strong style={{ color: "var(--vx-text)" }}>{Number(m.value).toFixed(2)} {m.unit}</strong>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div style={{ color: "var(--vx-text-subtle)", fontSize: "9px" }}>No detailed measurements saved for this run.</div>
                                )}

                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "6px" }}>
                                  {results !== null || run.status.toLowerCase() === "completed" ? (
                                    <div style={{ display: "flex", gap: "4px" }}>
                                      <button
                                        onClick={() => exportRunAsJSON(run, exp)}
                                        title="Download Run Data as JSON"
                                        style={{
                                          padding: "2px 6px",
                                          borderRadius: "4px",
                                          fontSize: "9px",
                                          fontWeight: 600,
                                          cursor: "pointer",
                                          border: "1px solid var(--vx-border-subtle)",
                                          background: "var(--vx-surface-elevated)",
                                          color: "var(--vx-text-muted)",
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "3px",
                                        }}
                                      >
                                        <Download size={10} />
                                        <span>JSON</span>
                                      </button>

                                      <button
                                        onClick={() => exportRunAsCSV(run, exp)}
                                        title="Download Run Data as CSV"
                                        style={{
                                          padding: "2px 6px",
                                          borderRadius: "4px",
                                          fontSize: "9px",
                                          fontWeight: 600,
                                          cursor: "pointer",
                                          border: "1px solid var(--vx-border-subtle)",
                                          background: "var(--vx-surface-elevated)",
                                          color: "var(--vx-text-muted)",
                                          display: "flex",
                                          alignItems: "center",
                                          gap: "3px",
                                        }}
                                      >
                                        <Download size={10} />
                                        <span>CSV</span>
                                      </button>
                                    </div>
                                  ) : (
                                    <div />
                                  )}

                                  <button
                                    onClick={() => handleSelectRunForCompare(run, exp.name)}
                                    style={{
                                      padding: "3px 8px",
                                      borderRadius: "4px",
                                      fontSize: "9px",
                                      fontWeight: 600,
                                      cursor: "pointer",
                                      border: isRun1
                                        ? "1px solid var(--vx-primary)"
                                        : isRun2
                                        ? "1px solid #c084fc"
                                        : "1px solid var(--vx-border)",
                                      background: isRun1
                                        ? "rgba(59, 130, 246, 0.18)"
                                        : isRun2
                                        ? "rgba(168, 85, 247, 0.18)"
                                        : "transparent",
                                      color: isRun1
                                        ? "var(--vx-primary)"
                                        : isRun2
                                        ? "#c084fc"
                                        : "var(--vx-text-muted)",
                                    }}
                                  >
                                    {isRun1 ? "✓ Selected (Run 1)" : isRun2 ? "✓ Selected (Run 2)" : "+ Compare Run"}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                {/* ACTION BUTTONS */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                    marginTop: "6px",
                    paddingTop: "8px",
                    borderTop: "1px solid var(--vx-border-subtle)",
                  }}
                >
                  <button
                    onClick={() => handleOpenExperiment(exp)}
                    style={{
                      flex: 1,
                      height: "30px",
                      borderRadius: "var(--vx-radius-sm)",
                      background: "var(--vx-primary)",
                      color: "#ffffff",
                      border: "none",
                      fontSize: "11px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "5px",
                    }}
                  >
                    <Play size={13} />
                    <span>Open Experiment</span>
                  </button>

                  {!isConfirmingDelete ? (
                    <button
                      onClick={() => setConfirmDeleteId(exp.id)}
                      disabled={isDeleting}
                      title="Delete experiment"
                      style={{
                        height: "30px",
                        padding: "0 10px",
                        borderRadius: "var(--vx-radius-sm)",
                        background: "transparent",
                        border: "1px solid var(--vx-border)",
                        color: "#f87171",
                        fontSize: "11px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <button
                        onClick={() => handleDeleteExperiment(exp.id)}
                        disabled={isDeleting}
                        style={{
                          height: "30px",
                          padding: "0 8px",
                          borderRadius: "var(--vx-radius-sm)",
                          background: "#ef4444",
                          color: "#ffffff",
                          border: "none",
                          fontSize: "10px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {isDeleting ? "Deleting..." : "Confirm Delete"}
                      </button>

                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        style={{
                          height: "30px",
                          padding: "0 8px",
                          borderRadius: "var(--vx-radius-sm)",
                          background: "transparent",
                          border: "1px solid var(--vx-border)",
                          color: "var(--vx-text-muted)",
                          fontSize: "10px",
                          cursor: "pointer",
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>

      {isComparisonOpen && compareRun1 && compareRun2 && (
        <RunComparison
          run1={compareRun1}
          run2={compareRun2}
          experimentName={activeCompareExpName}
          onClose={() => setIsComparisonOpen(false)}
        />
      )}

      <style>{`
        .config-pill {
          padding: 2px 6px;
          border-radius: 4px;
          background: var(--vx-surface);
          border: 1px solid var(--vx-border-subtle);
          color: var(--vx-text-muted);
          font-size: 9px;
          font-family: var(--vx-font-mono, monospace);
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
