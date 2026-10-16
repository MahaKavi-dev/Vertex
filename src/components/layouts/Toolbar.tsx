import { useLocation, Link } from "react-router-dom";
import { useState } from "react";
import {
  Search,
  Sun,
  Moon,
  Play,
  Pause,
  RotateCcw,
  Settings,
  Menu,
  ChevronRight,
  Save,
} from "lucide-react";
import { useUIStore } from "../../stores/uiStore";
import { IconButton } from "../ui";
import SaveExperimentDialog from "../panels/SaveExperimentDialog";

export default function Toolbar() {
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const location = useLocation();

  const simulationRunning = useUIStore((state) => state.simulationRunning);
  const simulationCompleted = useUIStore((state) => state.simulationCompleted);
  const simulationTime = useUIStore((state) => state.simulationTime);
  const simulationInitializing = useUIStore((state) => state.simulationInitializing);

  const theme = useUIStore((state) => state.theme);
  const toggleTheme = useUIStore((state) => state.toggleTheme);

  const startSimulation = useUIStore((state) => state.startSimulation);
  const pauseSimulation = useUIStore((state) => state.pauseSimulation);
  const resetSimulation = useUIStore((state) => state.resetSimulation);
  const setMobileMenuOpen = useUIStore((state) => state.setMobileMenuOpen);

  const isPaused = !simulationRunning && !simulationCompleted && simulationTime > 0;
  const isPhysicsPage = location.pathname.startsWith("/physics");

  const runButtonTitle = simulationCompleted
    ? "Run again"
    : isPaused
    ? "Resume simulation"
    : "Run simulation";

  return (
    <header
      className="vx-toolbar"
      style={{
        height: "68px",
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 16px",
        boxSizing: "border-box",
        background: "var(--vx-surface)",
        borderBottom: "1px solid var(--vx-border)",
        color: "var(--vx-text)",
        zIndex: 40,
        gap: "16px",
      }}
    >
      {/* LEFT - breadcrumb on laboratory pages; empty spacer on the dashboard. */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1 }}>
        {/* Mobile menu trigger button */}
        <button
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open mobile navigation menu"
          className="vx-mobile-menu-trigger"
          style={{
            display: "none",
            alignItems: "center",
            justifyContent: "center",
            width: "36px",
            height: "36px",
            borderRadius: "var(--vx-radius-sm)",
            background: "transparent",
            border: "1px solid var(--vx-border)",
            color: "var(--vx-text-muted)",
            cursor: "pointer",
          }}
        >
          <Menu size={18} />
        </button>

        {/* Breadcrumb path */}
        {isPhysicsPage && <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Link
            to="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              textDecoration: "none",
              color: "inherit",
            }}
          >
            <div
              style={{
                width: "24px",
                height: "24px",
                borderRadius: "var(--vx-radius-sm)",
                background: "linear-gradient(135deg, var(--vx-primary), var(--vx-cyan))",
                color: "#ffffff",
                fontSize: "12px",
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              V
            </div>
            <span style={{ fontWeight: 700, fontSize: "14px", letterSpacing: "0.4px" }}>
              VERTEX
            </span>
          </Link>

          <ChevronRight size={14} style={{ color: "var(--vx-text-subtle)" }} />

          <span
            style={{
              color: isPhysicsPage ? "var(--vx-primary)" : "var(--vx-text-muted)",
              fontSize: "13px",
              fontWeight: 500,
            }}
          >
            {isPhysicsPage ? "Physics Laboratory" : "Dashboard"}
          </span>
        </div>}
      </div>

      {/* CENTER - EXPERIMENT TITLE OR SEARCH BAR */}
      <div
        className="vx-toolbar-search-wrap"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          maxWidth: "438px",
          width: "100%",
          justifyContent: "center",
          minWidth: 0,
        }}
      >
        <div
          className="vx-search-box"
          style={{
            width: "100%",
            height: "36px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "0 12px",
            background: "var(--vx-surface-subtle)",
            border: "1px solid var(--vx-border)",
            borderRadius: "var(--vx-radius-sm)",
            transition: "border-color 0.15s ease",
          }}
        >
          <Search size={15} style={{ color: "var(--vx-text-subtle)", flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Search experiments, concepts, tools..."
            aria-label="Search experiments"
            style={{
              flex: 1,
              minWidth: 0,
              border: "none",
              outline: "none",
              background: "transparent",
              color: "var(--vx-text)",
              fontSize: "12px",
              fontFamily: "var(--vx-font-sans)",
            }}
          />
          <kbd
            style={{
              padding: "2px 6px",
              borderRadius: "4px",
              background: "var(--vx-surface-elevated)",
              border: "1px solid var(--vx-border)",
              color: "var(--vx-text-subtle)",
              fontSize: "10px",
              fontFamily: "var(--vx-font-mono)",
            }}
          >
            Ctrl K
          </kbd>
        </div>
      </div>

      {/* RIGHT - SIMULATION CONTROLS & UTILITIES */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, justifyContent: "flex-end" }}>
        {/* Physics Simulation Controls (when on /physics) */}
        {isPhysicsPage && (
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <button
              type="button"
              onClick={() => setSaveDialogOpen(true)}
              title="Save experiment"
              aria-label="Save experiment"
              style={{
                height: "34px",
                padding: "0 12px",
                border: "none",
                borderRadius: "var(--vx-radius-sm)",
                background: "var(--vx-emerald)",
                color: "#ffffff",
                cursor: "pointer",
                fontSize: "13px",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: "6px",
                transition: "all 0.15s ease",
              }}
            >
              <Save size={15} />
              <span>Save</span>
            </button>
            {!simulationRunning ? (
              <button
                onClick={startSimulation}
                disabled={simulationInitializing}
                title={simulationInitializing ? "Preparing simulation" : runButtonTitle}
                aria-label={runButtonTitle}
                style={{
                  height: "34px",
                  padding: "0 12px",
                  border: "none",
                  borderRadius: "var(--vx-radius-sm)",
                  background: simulationCompleted ? "var(--vx-emerald)" : "var(--vx-primary)",
                  color: "#ffffff",
                  cursor: simulationInitializing ? "not-allowed" : "pointer",
                  opacity: simulationInitializing ? 0.6 : 1,
                  fontSize: "13px",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  transition: "all 0.15s ease",
                }}
              >
                {simulationInitializing ? <RotateCcw size={15} className="spin" /> : simulationCompleted ? <RotateCcw size={15} /> : <Play size={15} />}
                <span>{simulationInitializing ? "Preparing" : simulationCompleted ? "Run Again" : isPaused ? "Resume" : "Run"}</span>
              </button>
            ) : (
              <button
                onClick={pauseSimulation}
                title="Pause simulation"
                aria-label="Pause simulation"
                style={{
                  height: "34px",
                  padding: "0 12px",
                  border: "none",
                  borderRadius: "var(--vx-radius-sm)",
                  background: "var(--vx-amber)",
                  color: "#ffffff",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  transition: "all 0.15s ease",
                }}
              >
                <Pause size={15} />
                <span>Pause</span>
              </button>
            )}

            <IconButton
              variant="outline"
              size="md"
              icon={<RotateCcw size={16} />}
              aria-label="Reset simulation"
              onClick={resetSimulation}
              title="Reset simulation"
            />
          </div>
        )}

        {/* Theme Switcher Button */}
        <IconButton
          variant="outline"
          size="md"
          icon={theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          onClick={toggleTheme}
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        />

        {/* Workspace Settings Button */}
        <IconButton
          variant="outline"
          size="md"
          icon={<Settings size={16} />}
          aria-label="Workspace settings"
          title="Workspace settings"
        />
      </div>

      <SaveExperimentDialog
        open={saveDialogOpen}
        onClose={() => setSaveDialogOpen(false)}
      />
    </header>
  );
}
