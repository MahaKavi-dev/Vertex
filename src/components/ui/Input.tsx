import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, leftIcon, rightIcon, className = "", style, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--vx-space-1)", width: "100%" }}>
        {label && (
          <label
            htmlFor={inputId}
            className="vx-caption"
            style={{ color: "var(--vx-text-muted)", fontWeight: 500 }}
          >
            {label}
          </label>
        )}

        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            width: "100%",
          }}
        >
          {leftIcon && (
            <span
              style={{
                position: "absolute",
                left: "var(--vx-space-3)",
                color: "var(--vx-text-subtle)",
                display: "flex",
                alignItems: "center",
                pointerEvents: "none",
              }}
            >
              {leftIcon}
            </span>
          )}

          <input
            id={inputId}
            ref={ref}
            style={{
              width: "100%",
              height: "36px",
              paddingLeft: leftIcon ? "var(--vx-space-8)" : "var(--vx-space-3)",
              paddingRight: rightIcon ? "var(--vx-space-8)" : "var(--vx-space-3)",
              background: "var(--vx-surface)",
              border: `1px solid ${error ? "var(--vx-danger)" : "var(--vx-border)"}`,
              borderRadius: "var(--vx-radius-sm)",
              color: "var(--vx-text)",
              fontSize: "13px",
              fontFamily: "var(--vx-font-sans)",
              outline: "none",
              transition: "border-color 0.15s ease, box-shadow 0.15s ease",
              ...style,
            }}
            className={`vx-input ${className}`}
            {...props}
          />

          {rightIcon && (
            <span
              style={{
                position: "absolute",
                right: "var(--vx-space-3)",
                color: "var(--vx-text-subtle)",
                display: "flex",
                alignItems: "center",
              }}
            >
              {rightIcon}
            </span>
          )}
        </div>

        {error && (
          <span className="vx-caption" style={{ color: "var(--vx-danger)" }}>
            {error}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
