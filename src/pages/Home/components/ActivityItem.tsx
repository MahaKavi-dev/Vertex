import type React from "react";
import { ArrowRight, Atom, FlaskConical, Cog } from "lucide-react";

export interface ActivityItemProps {
  title: string;
  time: string;
  type: "physics" | "chemistry" | "mechanics";
  detail?: string;
  graphic?: React.ReactNode;
  onClick?: () => void;
}

export const ActivityItem: React.FC<ActivityItemProps> = ({
  title,
  time,
  type,
  detail,
  graphic,
  onClick,
}) => {
  const icons = {
    physics: Atom,
    chemistry: FlaskConical,
    mechanics: Cog,
  };

  const Icon = icons[type];

  return (
    <div
      className={`activity-item activity-${type}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      <div className="activity-main">

        <div className="activity-icon">
          {graphic || <Icon size={16} />}
        </div>

        <div className="activity-copy">
          <strong>{title}</strong>

          <span>
            {detail || type.charAt(0).toUpperCase() + type.slice(1)}
          </span>
        </div>

      </div>

      <div className="activity-meta">
        <time>{time}</time>

        <span className="activity-arrow">
          <ArrowRight size={14} />
        </span>
      </div>
    </div>
  );
};