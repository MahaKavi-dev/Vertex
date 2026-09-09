import React from "react";
import { FlaskConical, Cog } from "lucide-react";

export const SecondaryDomainsSection: React.FC = () => {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--vx-space-4)" }}>
      <div>
        <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 600, color: "var(--vx-text)" }}>
          Upcoming Subjects
        </h3>
        <p style={{ margin: "2px 0 0 0", fontSize: "13px", color: "var(--vx-text-subtle)" }}>
          Additional laboratories currently in development.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "var(--vx-space-4)" }}>
        <div
          className="vx-card"
          style={{
            padding: "var(--vx-space-4) var(--vx-space-5)",
            borderRadius: "10px",
            background: "var(--vx-surface-subtle)",
            border: "1px solid var(--vx-border-subtle)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            opacity: 0.8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                background: "rgba(16, 185, 129, 0.1)",
                color: "var(--vx-emerald)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <FlaskConical size={18} />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
              <span style={{ fontSize: "14px", fontWeight: 600, color: "var(--vx-text-muted)" }}>
                Chemistry
              </span>
              <span style={{ fontSize: "12px", color: "var(--vx-text-subtle)" }}>
                Reactions & molecular equilibrium
              </span>
            </div>
          </div>

          <span
            style={{
              fontSize: "11px",
              fontWeight: 500,
              color: "var(--vx-amber)",
              background: "rgba(245, 158, 11, 0.1)",
              padding: "2px 8px",
              borderRadius: "9999px",
            }}
          >
            Coming Soon
          </span>
        </div>

        <div
          className="vx-card"
          style={{
            padding: "var(--vx-space-4) var(--vx-space-5)",
            borderRadius: "10px",
            background: "var(--vx-surface-subtle)",
            border: "1px solid var(--vx-border-subtle)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            opacity: 0.8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                background: "rgba(245, 158, 11, 0.1)",
                color: "var(--vx-amber)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Cog size={18} />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1px" }}>
              <span style={{ fontSize: "14px", fontWeight: 600, color: "var(--vx-text-muted)" }}>
                Mechanisms
              </span>
              <span style={{ fontSize: "12px", color: "var(--vx-text-subtle)" }}>
                Gear trains & mechanical linkages
              </span>
            </div>
          </div>

          <span
            style={{
              fontSize: "11px",
              fontWeight: 500,
              color: "var(--vx-amber)",
              background: "rgba(245, 158, 11, 0.1)",
              padding: "2px 8px",
              borderRadius: "9999px",
            }}
          >
            Coming Soon
          </span>
        </div>
      </div>
    </div>
  );
};
