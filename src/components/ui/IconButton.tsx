import React from "react";

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "outline";
  size?: "sm" | "md" | "lg";
  icon: React.ReactNode;
  "aria-label": string;
}

export const IconButton: React.FC<IconButtonProps> = ({
  variant = "ghost",
  size = "md",
  icon,
  className = "",
  style,
  disabled,
  "aria-label": ariaLabel,
  ...props
}) => {
  const getDimension = () => {
    switch (size) {
      case "sm":
        return "28px";
      case "lg":
        return "40px";
      case "md":
      default:
        return "34px";
    }
  };

  const getVariantStyles = (): React.CSSProperties => {
    switch (variant) {
      case "primary":
        return {
          background: "var(--vx-primary)",
          color: "#ffffff",
          border: "1px solid transparent",
        };
      case "secondary":
        return {
          background: "var(--vx-surface-elevated)",
          color: "var(--vx-text)",
          border: "1px solid var(--vx-border)",
        };
      case "outline":
        return {
          background: "transparent",
          color: "var(--vx-text)",
          border: "1px solid var(--vx-border)",
        };
      case "ghost":
      default:
        return {
          background: "transparent",
          color: "var(--vx-text-muted)",
          border: "1px solid transparent",
        };
    }
  };

  const dim = getDimension();

  return (
    <button
      aria-label={ariaLabel}
      disabled={disabled}
      style={{
        width: dim,
        height: dim,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "var(--vx-radius-sm)",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        transition: "all 0.15s ease",
        ...getVariantStyles(),
        ...style,
      }}
      className={`vx-icon-button ${className}`}
      {...props}
    >
      {icon}
    </button>
  );
};
