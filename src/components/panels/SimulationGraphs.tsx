import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Plus, Minus, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";

import { useUIStore } from "../../stores/uiStore";
import {
  getFullDomain,
  zoomIn,
  zoomOut,
  panLeft,
  panRight,
  type ViewportDomain,
} from "../../lib/graphViewport";

interface GraphProps {
  title: string;
  dataKey: string;
  unit: string;
  domain?: [number, number];
}

function SimulationGraph({ title, dataKey, unit, domain }: GraphProps) {
  const snapshots = useUIStore((state) => state.simulationSnapshots);

  const data = snapshots.map((snapshot) => ({
    time: Number(snapshot.time.toFixed(3)),
    value:
      dataKey === "height"
        ? (snapshot.height ?? snapshot.position.y)
        : dataKey === "position"
        ? snapshot.position.x
        : snapshot.speed,
  }));

  return (
    <div
      style={{
        padding: "10px",
        borderRadius: "6px",
        background: "var(--vertex-surface-2)",
        border: "1px solid var(--vertex-border-soft)",
      }}
    >
      <div
        style={{
          color: "var(--vertex-text)",
          fontSize: "10px",
          fontWeight: 600,
          marginBottom: "8px",
        }}
      >
        {title}
      </div>

      {data.length < 2 ? (
        <div
          style={{
            height: "150px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--vertex-text-muted)",
            fontSize: "9px",
          }}
        >
          Run the simulation to generate graph data.
        </div>
      ) : (
        <div className="simulation-graph-container" style={{ width: "100%", height: "170px", minWidth: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{
                top: 5,
                right: 8,
                left: -20,
                bottom: 5,
              }}
            >
              <CartesianGrid stroke="var(--vertex-border-soft)" strokeDasharray="3 3" />

              <XAxis
                type="number"
                dataKey="time"
                domain={domain ? domain : ["dataMin", "dataMax"]}
                allowDataOverflow={Boolean(domain)}
                tick={{
                  fill: "var(--vertex-text-muted)",
                  fontSize: 8,
                }}
                tickLine={false}
                axisLine={{
                  stroke: "var(--vertex-border)",
                }}
                label={{
                  value: "Time (s)",
                  position: "insideBottom",
                  offset: -2,
                  fill: "var(--vertex-text-muted)",
                  fontSize: 8,
                }}
              />

              <YAxis
                tick={{
                  fill: "var(--vertex-text-muted)",
                  fontSize: 8,
                }}
                tickLine={false}
                axisLine={{
                  stroke: "var(--vertex-border)",
                }}
              />

              <Tooltip
                contentStyle={{
                  background: "var(--vertex-surface)",
                  border: "1px solid var(--vertex-border)",
                  borderRadius: "6px",
                  color: "var(--vertex-text)",
                  fontSize: "9px",
                }}
                formatter={(value) => [`${Number(value).toFixed(2)} ${unit}`, title]}
                labelFormatter={(value) => `Time: ${Number(value).toFixed(2)} s`}
              />

              <Line
                type="monotone"
                dataKey="value"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export default function SimulationGraphs() {
  const snapshots = useUIStore((state) => state.simulationSnapshots);
  const resetKey = useUIStore((state) => state.resetKey);
  const replayKey = useUIStore((state) => state.replayKey);

  const [customDomain, setCustomDomain] = useState<ViewportDomain | null>(null);
  const [prevKeys, setPrevKeys] = useState({ resetKey, replayKey });

  // Reset custom domain when resetKey or replayKey changes, or when snapshots are cleared
  if (
    prevKeys.resetKey !== resetKey ||
    prevKeys.replayKey !== replayKey ||
    (snapshots.length < 2 && customDomain !== null)
  ) {
    setPrevKeys({ resetKey, replayKey });
    setCustomDomain(null);
  }

  if (snapshots.length === 0) {
    return null;
  }

  const fullDomain = getFullDomain(snapshots);
  const activeDomain = customDomain || fullDomain;

  const handleZoomIn = () => {
    setCustomDomain((prev) => zoomIn(prev || fullDomain, fullDomain));
  };

  const handleZoomOut = () => {
    setCustomDomain((prev) => zoomOut(prev || fullDomain, fullDomain));
  };

  const handlePanLeft = () => {
    setCustomDomain((prev) => panLeft(prev || fullDomain, fullDomain));
  };

  const handlePanRight = () => {
    setCustomDomain((prev) => panRight(prev || fullDomain, fullDomain));
  };

  const handleReset = () => {
    setCustomDomain(null);
  };

  const btnStyle = {
    padding: "2px 5px",
    borderRadius: "4px",
    background: "var(--vertex-surface-2)",
    border: "1px solid var(--vertex-border-soft)",
    color: "var(--vertex-text)",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "3px",
    fontSize: "9px",
  };

  return (
    <section
      className="simulation-graphs-panel"
      style={{
        padding: "14px",
        borderBottom: "1px solid var(--vertex-border)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "10px",
        }}
      >
        <div
          style={{
            color: "var(--vertex-text-secondary)",
            fontSize: "10px",
            fontWeight: 700,
            letterSpacing: "0.8px",
          }}
        >
          GRAPHS
        </div>

        {snapshots.length >= 2 && (
          <div style={{ display: "flex", alignItems: "center", gap: "3px" }}>
            <button onClick={handlePanLeft} title="Pan Left" style={btnStyle}>
              <ChevronLeft size={11} />
            </button>
            <button onClick={handleZoomOut} title="Zoom Out" style={btnStyle}>
              <Minus size={11} />
            </button>
            <button onClick={handleReset} title="Reset View" style={btnStyle}>
              <RotateCcw size={9} />
              <span>Reset</span>
            </button>
            <button onClick={handleZoomIn} title="Zoom In" style={btnStyle}>
              <Plus size={11} />
            </button>
            <button onClick={handlePanRight} title="Pan Right" style={btnStyle}>
              <ChevronRight size={11} />
            </button>
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "8px",
        }}
      >
        <SimulationGraph
          title="Height vs Time"
          dataKey="height"
          unit="m"
          domain={[activeDomain.min, activeDomain.max]}
        />

        <SimulationGraph
          title="Position vs Time"
          dataKey="position"
          unit="m"
          domain={[activeDomain.min, activeDomain.max]}
        />

        <SimulationGraph
          title="Velocity vs Time"
          dataKey="speed"
          unit="m/s"
          domain={[activeDomain.min, activeDomain.max]}
        />
      </div>
    </section>
  );
}