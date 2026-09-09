import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Lock, type LucideIcon } from "lucide-react";
import { Badge } from "../../../components/ui";

export interface SubjectCardProps {
  name: string;
  subtitle: string;
  topics?: string[];
  icon: LucideIcon;
  available: boolean;
  path: string;
  status: string;
  colorAccent?: "primary" | "emerald" | "amber";
}

export const SubjectCard: React.FC<SubjectCardProps> = ({
  name,
  subtitle,
  topics,
  icon: IconComponent,
  available,
  path,
  status,
  colorAccent = "primary",
}) => {
  const getAccentColor = () => {
    switch (colorAccent) {
      case "emerald":
        return "var(--vx-emerald)";
      case "amber":
        return "var(--vx-amber)";
      case "primary":
      default:
        return "var(--vx-primary)";
    }
  };

  const getAccentGlow = () => {
    switch (colorAccent) {
      case "emerald":
        return "rgba(16, 185, 129, 0.1)";
      case "amber":
        return "rgba(245, 158, 11, 0.1)";
      case "primary":
      default:
        return "var(--vx-primary-glow)";
    }
  };

  const accentColor = getAccentColor();
  const accentGlow = getAccentGlow();

  const content = (
    <div
      className={`vx-subject-card ${available ? "vx-subject-available" : "vx-subject-locked"}`}
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        minHeight: "180px",
        padding: "var(--vx-space-4)",
        borderRadius: "var(--vx-radius-md)",
        background: available
          ? `linear-gradient(135deg, ${accentGlow}, var(--vx-surface))`
          : "var(--vx-surface-subtle)",
        border: `1px solid ${available ? "var(--vx-border)" : "var(--vx-border-subtle)"}`,
        opacity: available ? 1 : 0.75,
        cursor: available ? "pointer" : "default",
        transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* CARD TOP HEADER */}
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "var(--vx-space-3)" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "var(--vx-radius-sm)",
              background: available ? accentGlow : "var(--vx-surface-elevated)",
              color: available ? accentColor : "var(--vx-text-subtle)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <IconComponent size={22} />
          </div>

          <div>
            {available ? (
              <Badge variant="primary">{status}</Badge>
            ) : (
              <Badge variant="outline" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <Lock size={10} />
                <span>{status}</span>
              </Badge>
            )}
          </div>
        </div>

        {/* SUBJECT TITLE & SUBTITLE */}
        <h3
          className="vx-h2"
          style={{
            margin: "0 0 4px 0",
            color: "var(--vx-text)",
          }}
        >
          {name}
        </h3>
        <p
          className="vx-caption"
          style={{
            margin: 0,
            color: "var(--vx-text-muted)",
            lineHeight: "1.4",
          }}
        >
          {subtitle}
        </p>

        {/* TOPICS BADGES */}
        {topics && topics.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "12px" }}>
            {topics.map((t) => (
              <span
                key={t}
                style={{
                  fontSize: "10px",
                  padding: "2px 6px",
                  borderRadius: "4px",
                  background: "var(--vx-surface-elevated)",
                  color: "var(--vx-text-subtle)",
                }}
              >
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* CARD FOOTER ACTION LINK */}
      <div
        style={{
          marginTop: "16px",
          paddingTop: "12px",
          borderTop: "1px solid var(--vx-border-subtle)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          color: available ? accentColor : "var(--vx-text-subtle)",
          fontSize: "12px",
          fontWeight: 600,
        }}
      >
        <span>{available ? "Explore Laboratory" : "Coming Soon"}</span>
        {available && (
          <ArrowRight
            size={16}
            className="vx-card-arrow"
            style={{
              transition: "transform 0.2s ease",
            }}
          />
        )}
      </div>
    </div>
  );

  if (available) {
    return (
      <Link to={path} style={{ textDecoration: "none", color: "inherit", display: "block" }}>
        {content}
      </Link>
    );
  }

  return content;
};
