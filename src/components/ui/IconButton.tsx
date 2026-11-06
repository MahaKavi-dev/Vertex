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
  ...props
}) => (
  <button
    className={`vx-icon-button vx-icon-button--${variant} vx-icon-button--${size} ${className}`.trim()}
    {...props}
  >
    {icon}
  </button>
);
