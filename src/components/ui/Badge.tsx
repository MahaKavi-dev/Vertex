import React from "react";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "primary" | "success" | "warning" | "danger" | "outline";
  children: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = "default",
  children,
  className = "",
  style,
  ...props
}) => {
  const getBadgeColors = (): React.CSSProperties => {
    switch (variant) {
      case "primary":
        return {
          background: "var(--vx-primary-glow)",
          color: "var(--vx-primary)",
          border: "1px solid var(--vx-primary)",
        };
      case "success":
        return {
          background: "rgba(16, 185, 129, 0.15)",
          color: "var(--vx-emerald)",
          border: "1px solid var(--vx-emerald)",
        };
      case "warning":
        return {
          background: "rgba(245, 158, 11, 0.15)",
          color: "var(--vx-amber)",
          border: "1px solid var(--vx-amber)",
        };
      case "danger":
        return {
          background: "rgba(239, 68, 68, 0.15)",
          color: "var(--vx-danger)",
          border: "1px solid var(--vx-danger)",
        };
      case "outline":
        return {
          background: "transparent",
          color: "var(--vx-text-muted)",
          border: "1px solid var(--vx-border)",
        };
      case "default":
      default:
        return {
          background: "var(--vx-surface-elevated)",
          color: "var(--vx-text-secondary)",
          border: "1px solid var(--vx-border)",
        };
    }
  };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        padding: "2px 8px",
        borderRadius: "var(--vx-radius-full)",
        fontSize: "11px",
        fontWeight: 600,
        fontFamily: "var(--vx-font-sans)",
        lineHeight: "14px",
        ...getBadgeColors(),
        ...style,
      }}
      className={`vx-badge ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};
