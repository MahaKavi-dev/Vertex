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
  ...props
}) => (
  <div
    className={`vx-glass-card vx-glass-card--${variant} vx-glass-card--${elevation} ${className}`.trim()}
    {...props}
  >
    {children}
  </div>
);
