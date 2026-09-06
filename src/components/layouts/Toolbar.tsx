interface ToolbarProps {
  canRun?: boolean;
  onRun?: () => void;
}

export default function Toolbar({ canRun = false, onRun }: ToolbarProps) {
  return (
    <div
      style={{
        height: "60px",
        background: "#1e293b",
        color: "white",
        display: "flex",
        alignItems: "center",
        padding: "0 20px",
        gap: "20px",
      }}
    >
      <h2>Vertex Physics Lab</h2>

      <button>Select</button>
      <button>Edit</button>
      <button type="button" disabled={!canRun} onClick={onRun}>Run</button>
    </div>
  );
}