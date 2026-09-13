import React from "react";
import { Link } from "react-router-dom";
import { Atom, ArrowRight } from "lucide-react";
import { Button } from "../../../components/ui";

export const PhysicsLabHeroCard: React.FC = () => {
  return (
    <div
      className="vx-card"
      style={{
        padding: "var(--vx-space-6)",
        borderRadius: "12px",
        background: "var(--vx-surface)",
        border: "1px solid var(--vx-border)",
        boxShadow: "var(--vx-shadow-sm)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "var(--vx-space-6)",
        flexWrap: "wrap",
        transition: "all 0.2s ease",
      }}
    >
      <div style={{ flex: 1, minWidth: "280px", display: "flex", alignItems: "flex-start", gap: "16px" }}>
        <div
          style={{
            width: "44px",
            height: "44px",
            borderRadius: "10px",
            background: "var(--vx-primary-glow)",
            color: "var(--vx-primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Atom size={24} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 600, color: "var(--vx-text)" }}>
              Physics
            </h2>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 600,
                color: "var(--vx-emerald)",
                background: "rgba(16, 185, 129, 0.12)",
                padding: "2px 8px",
                borderRadius: "9999px",
              }}
            >
              Available
            </span>
          </div>

          <p style={{ margin: 0, fontSize: "14px", color: "var(--vx-text-muted)", lineHeight: "1.5" }}>
            Explore mechanics, motion, vectors, and gravitational forces.
          </p>

          <span style={{ fontSize: "12px", color: "var(--vx-text-subtle)", marginTop: "2px" }}>
            8 Interactive Experiments
          </span>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center" }}>
        <Link to="/physics" style={{ textDecoration: "none" }}>
          <Button variant="primary" size="md" icon={<ArrowRight size={16} />}>
            Enter Laboratory
          </Button>
        </Link>
      </div>
    </div>
  );
};
