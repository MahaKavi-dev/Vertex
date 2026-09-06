interface ToolbarProps {
  canRun?: boolean;
  onRun?: () => void;
}

export default function Toolbar({ canRun = false, onRun }: ToolbarProps) {
import { useUIStore } from "../../stores/uiStore";

export default function Toolbar() {
  const simulationRunning = useUIStore(
    (state) => state.simulationRunning
  );

  const simulationCompleted = useUIStore(
    (state) => state.simulationCompleted
  );

  const theme = useUIStore(
    (state) => state.theme
  );

  const toggleTheme = useUIStore(
    (state) => state.toggleTheme
  );
  const startSimulation = useUIStore(
    (state) => state.startSimulation
  );

  const pauseSimulation = useUIStore(
    (state) => state.pauseSimulation
  );

  const resetSimulation = useUIStore(
    (state) => state.resetSimulation
  );

  return (
    <header 
      className="physics-toolbar"
      style={{
        height: "48px",
        flexShrink: 0,

        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",

        padding: "0 14px",

        boxSizing: "border-box",

        background: "#080d17",

        borderBottom: "1px solid #1c2433",

        color: "#f8fafc",
      }}
    >

      {/* =====================================
          LEFT - BREADCRUMB
      ====================================== */}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "9px",

          minWidth: "220px",
        }}
      >

        {/* VERTEX */}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "7px",
          }}
        >

          <div
            style={{
              width: "24px",
              height: "24px",

              display: "flex",
              alignItems: "center",
              justifyContent: "center",

              borderRadius: "6px",

              background: "#2563eb",

              color: "white",

              fontSize: "11px",
              fontWeight: 800,
            }}
          >
            V
          </div>

          <span
            style={{
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.4px",
            }}
          >
            VERTEX
          </span>

        </div>


        {/* Arrow */}

        <span
          style={{
            color: "#475569",
            fontSize: "13px",
          }}
        >
          ›
        </span>


        {/* Physics */}

        <span
          style={{
            color: "#64748b",
            fontSize: "11px",
          }}
        >
          Physics
        </span>

      </div>


      {/* =====================================
          CENTER - EXPERIMENT NAME
      ====================================== */}

      <div
        style={{
          position: "absolute",
          left: "50%",
          transform: "translateX(-50%)",

          color: "#94a3b8",

          fontSize: "11px",

          pointerEvents: "none",
        }}
      >
        Projectile Motion
      </div>


      {/* =====================================
          RIGHT SIDE
      ====================================== */}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
        }}
      >

        {/* Search */}

        <div
          className="workspace-search"
          style={{
            width: "250px",
            height: "32px",

            display: "flex",
            alignItems: "center",

            gap: "7px",

            padding: "0 9px",

            boxSizing: "border-box",

            background: "var(--vertex-input-bg)",
            border: "1px solid var(--vertex-border-soft)",

            borderRadius: "6px",
          }}
        >

          <span
            style={{
              color: "#64748b",
              fontSize: "14px",
            }}
          >
            ⌕
          </span>

          <input
            type="text"
            placeholder="Search your workspace..."
            style={{
              flex: 1,

              minWidth: 0,

              border: "none",
              outline: "none",

              background: "transparent",

              color: "#cbd5e1",

              fontSize: "9px",
            }}
          />

        </div>


        {/* Run */}

        {!simulationRunning ? (

          <button
            onClick={startSimulation}
            title={
              simulationCompleted
                ? "Run again"
                : "Run simulation"
            }
            style={{
              width: "40px",
              height: "32px",

              border: "1px solid #1e293b",

              borderRadius: "6px",

              background:
                simulationCompleted
                  ? "#14532d"
                  : "#0d1421",

              color:
                simulationCompleted
                  ? "#4ade80"
                  : "#94a3b8",

              cursor: "pointer",

              fontSize: "12px",
            }}
          >
            ▶
          </button>

        ) : (

          <button
            onClick={pauseSimulation}
            title="Pause simulation"
            style={{
              width: "40px",
              height: "32px",

              border: "1px solid #1e293b",

              borderRadius: "6px",

              background: "#451a03",

              color: "#fbbf24",

              cursor: "pointer",

              fontSize: "11px",
            }}
          >
            ⏸
          </button>

        )}


        {/* Reset */}

        <button
          onClick={resetSimulation}
          title="Reset simulation"
          style={{
            width: "40px",
            height: "32px",

            border: "1px solid #1e293b",

            borderRadius: "6px",

            background: "#0d1421",

            color: "#94a3b8",

            cursor: "pointer",

            fontSize: "13px",
          }}
        >
          ↻
        </button>

        <button
          onClick={toggleTheme}
          title={
            theme === "dark"
              ? "Switch to light mode"
              : "Switch to dark mode"
          }
          style={{
            width: "40px",
            height: "32px",

            border: "1px solid #1e293b",
            borderRadius: "6px",

            background: "#0d1421",

            color: "#94a3b8",

            cursor: "pointer",

            fontSize: "14px",
          }}
        >
          {theme === "dark" ? "☀" : "☾"}
        </button>
        
        {/* Settings */}

        <button
          title="Workspace settings"
          style={{
            width: "40px",
            height: "32px",

            border: "1px solid #1e293b",

            borderRadius: "6px",

            background: "#0d1421",

            color: "#64748b",

            cursor: "pointer",

            fontSize: "13px",
          }}
        >
          ⚙
        </button>

      </div>

    </header>
  );
}