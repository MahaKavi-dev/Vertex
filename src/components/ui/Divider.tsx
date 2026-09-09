import React from "react";

export interface DividerProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
}

export const Divider: React.FC<DividerProps> = ({
  orientation = "horizontal",
  className = "",
  style,
  ...props
}) => {
  return (
    <div
      style={{
        background: "var(--vx-border)",
        ...(orientation === "horizontal"
          ? { width: "100%", height: "1px", margin: "var(--vx-space-2) 0" }
          : { width: "1px", height: "100%", margin: "0 var(--vx-space-2)" }),
        ...style,
      }}
      className={`vx-divider ${className}`}
      {...props}
    />
  );
};
