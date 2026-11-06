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
  ...props
}) => (
  <button
    className={`vx-button vx-button--${variant} vx-button--${size} ${className}`.trim()}
    {...props}
  >
    {icon && <span className="vx-button-icon">{icon}</span>}
    {children}
  </button>
);
