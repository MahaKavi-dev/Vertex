import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, leftIcon, rightIcon, className = "", id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
    const errorId = error && inputId ? `${inputId}-error` : undefined;

    const classes = [
      "vx-input",
      leftIcon ? "vx-input--has-left" : "",
      rightIcon ? "vx-input--has-right" : "",
      className,
    ].filter(Boolean).join(" ");

    return (
      <div className="vx-field">
        {label && (
          <label htmlFor={inputId} className="vx-caption vx-field-label">
            {label}
          </label>
        )}

        <div className="vx-field-control">
          {leftIcon && <span className="vx-field-icon vx-field-icon--left">{leftIcon}</span>}
          <input
            id={inputId}
            ref={ref}
            className={classes}
            aria-invalid={error ? true : undefined}
            aria-describedby={errorId}
            {...props}
          />
          {rightIcon && <span className="vx-field-icon vx-field-icon--right">{rightIcon}</span>}
        </div>

        {error && (
          <span id={errorId} className="vx-caption vx-field-error" role="alert">
            {error}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
