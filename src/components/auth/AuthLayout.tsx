import React from "react";
import { Link } from "react-router-dom";
import { Sun, Moon, ArrowLeft } from "lucide-react";
import { ScientificAuthBackground } from "./ScientificAuthBackground";
import { useUIStore } from "../../stores/uiStore";
import { IconButton, Badge } from "../ui";

export interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  showBackToWelcome?: boolean;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  children,
  title,
  subtitle,
  showBackToWelcome = true,
}) => {
  const theme = useUIStore((state) => state.theme);
  const toggleTheme = useUIStore((state) => state.toggleTheme);

  return (
    <ScientificAuthBackground>
      {/* HEADER NAV */}
      <header
        style={{
          height: "60px",
          padding: "0 var(--vx-space-6)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxSizing: "border-box",
          zIndex: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {showBackToWelcome && (
            <Link to="/welcome" style={{ textDecoration: "none" }}>
              <IconButton
                variant="outline"
                size="sm"
                icon={<ArrowLeft size={16} />}
                aria-label="Back to welcome page"
                title="Back to Welcome Page"
              />
            </Link>
          )}

          <Link
            to="/welcome"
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
                width: "28px",
                height: "28px",
                borderRadius: "var(--vx-radius-sm)",
                background: "linear-gradient(135deg, var(--vx-primary), var(--vx-cyan))",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              V
            </div>
            <span style={{ fontWeight: 700, fontSize: "15px", letterSpacing: "0.5px" }}>
              VERTEX
            </span>
          </Link>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Badge variant="outline" style={{ fontSize: "10px" }}>
            v1.0 Laboratory Workstation
          </Badge>

          <IconButton
            variant="outline"
            size="sm"
            icon={theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            onClick={toggleTheme}
          />
        </div>
      </header>

      {/* CENTERED AUTH CARD CONTAINER */}
      <main
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "var(--vx-space-6) var(--vx-space-4)",
          boxSizing: "border-box",
        }}
      >
        <div
          className="vx-card vx-glass"
          style={{
            width: "100%",
            maxWidth: "420px",
            padding: "var(--vx-space-6)",
            borderRadius: "var(--vx-radius-md)",
            background: "var(--vx-glass-bg)",
            border: "1px solid var(--vx-glass-border)",
            backdropFilter: "var(--vx-glass-blur)",
            WebkitBackdropFilter: "var(--vx-glass-blur)",
            boxShadow: "var(--vx-shadow-panel)",
            display: "flex",
            flexDirection: "column",
            gap: "var(--vx-space-4)",
          }}
        >
          {/* TITLE HEADER */}
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <h2 className="vx-h1" style={{ margin: 0, color: "var(--vx-text)", fontSize: "20px" }}>
              {title}
            </h2>
            <p className="vx-caption" style={{ margin: 0, color: "var(--vx-text-muted)", lineHeight: "1.4" }}>
              {subtitle}
            </p>
          </div>

          {/* FORM CONTENT */}
          {children}
        </div>
      </main>
    </ScientificAuthBackground>
  );
};
