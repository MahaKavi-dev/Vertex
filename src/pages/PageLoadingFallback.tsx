export default function PageLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        color: "var(--vx-text-muted, #64748b)",
      }}
    >
      Loading page...
    </div>
  );
}
