import React from "react";

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: "glass" | "solid";
  elevation?: "sm" | "md" | "lg";
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  variant = "glass",
  elevation = "md",
  className = "",
  style,
  ...props
}) => {
  const getElevationShadow = () => {
    switch (elevation) {
      case "sm":
        return "var(--vx-shadow-sm)";
      case "lg":
        return "var(--vx-shadow-lg)";
      case "md":
      default:
        return "var(--vx-shadow-md)";
    }
  };

  return (
    <div
      style={{
        borderRadius: "var(--vx-radius-md)",
        padding: "var(--vx-space-4)",
        background: variant === "glass" ? "var(--vx-glass-bg)" : "var(--vx-surface)",
        border: `1px solid ${variant === "glass" ? "var(--vx-glass-border)" : "var(--vx-border)"}`,
        backdropFilter: variant === "glass" ? "var(--vx-glass-blur)" : "none",
        WebkitBackdropFilter: variant === "glass" ? "var(--vx-glass-blur)" : "none",
        boxShadow: getElevationShadow(),
        transition: "all 0.2s ease",
        ...style,
      }}
      className={`vx-glass-card ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
