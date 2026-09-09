import React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "outline" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = "primary",
  size = "md",
  icon,
  children,
  className = "",
  style,
  disabled,
  ...props
}) => {
  const getVariantStyles = (): React.CSSProperties => {
    switch (variant) {
      case "secondary":
        return {
          background: "var(--vx-surface-elevated)",
          color: "var(--vx-text)",
          border: "1px solid var(--vx-border)",
        };
      case "ghost":
        return {
          background: "transparent",
          color: "var(--vx-text-muted)",
          border: "1px solid transparent",
        };
      case "outline":
        return {
          background: "transparent",
          color: "var(--vx-primary)",
          border: "1px solid var(--vx-primary)",
        };
      case "danger":
        return {
          background: "var(--vx-danger)",
          color: "#ffffff",
          border: "1px solid transparent",
        };
      case "primary":
      default:
        return {
          background: "var(--vx-primary)",
          color: "#ffffff",
          border: "1px solid transparent",
        };
    }
  };

  const getSizeStyles = (): React.CSSProperties => {
    switch (size) {
      case "sm":
        return {
          height: "28px",
          padding: "0 var(--vx-space-2)",
          fontSize: "12px",
          borderRadius: "var(--vx-radius-sm)",
        };
      case "lg":
        return {
          height: "44px",
          padding: "0 var(--vx-space-6)",
          fontSize: "16px",
          borderRadius: "var(--vx-radius-md)",
        };
      case "md":
      default:
        return {
          height: "36px",
          padding: "0 var(--vx-space-4)",
          fontSize: "14px",
          borderRadius: "var(--vx-radius-sm)",
        };
    }
  };

  return (
    <button
      disabled={disabled}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "var(--vx-space-2)",
        fontWeight: 600,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        transition: "all 0.15s ease",
        fontFamily: "var(--vx-font-sans)",
        ...getVariantStyles(),
        ...getSizeStyles(),
        ...style,
      }}
      className={`vx-button ${className}`}
      {...props}
    >
      {icon && <span className="vx-button-icon">{icon}</span>}
      {children}
    </button>
  );
};
