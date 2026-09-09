import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

function ProjectileIcon() {
  return (
    <svg viewBox="0 0 42 42" fill="none" aria-hidden="true">
      <path
        d="M6 31 Q19 7 35 18"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M6 31 Q20 3 36 31"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeDasharray="3 3"
      />
      <circle cx="24" cy="12" r="3" fill="currentColor" />
      <circle cx="24" cy="12" r="6" stroke="currentColor" strokeOpacity="0.15" />
    </svg>
  );
}

function FreeFallIcon() {
  return (
    <svg viewBox="0 0 42 42" fill="none" aria-hidden="true">
      <path
        d="M21 6V31"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M15 25L21 31L27 25"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="21" cy="10" r="3" fill="currentColor" />
      <path
        d="M13 36H29"
        stroke="currentColor"
        strokeOpacity="0.2"
      />
    </svg>
  );
}

function GravityIcon() {
  return (
    <svg viewBox="0 0 42 42" fill="none" aria-hidden="true">
      <circle
        cx="21"
        cy="21"
        r="6"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <ellipse
        cx="21"
        cy="21"
        rx="16"
        ry="7"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <ellipse
        cx="21"
        cy="21"
        rx="8"
        ry="16"
        stroke="currentColor"
        strokeOpacity="0.35"
      />
      <circle cx="35" cy="21" r="2.5" fill="currentColor" />
    </svg>
  );
}

export const QuickExperimentsSection: React.FC = () => {
  const experiments = [
    {
      title: "Projectile Motion",
      subtitle: "2D motion, launch angle and trajectory",
      icon: <ProjectileIcon />,
    },
    {
      title: "Free Fall",
      subtitle: "Gravitational acceleration and velocity",
      icon: <FreeFallIcon />,
    },
    {
      title: "Gravity & Mass",
      subtitle: "Force fields and gravitational effects",
      icon: <GravityIcon />,
    },
  ];

  return (
    <section className="quick-section">

      <div className="home-section-heading">
        <div>
          <h2>Continue Exploring</h2>
          <p>Jump directly into an experiment.</p>
        </div>

        <Link to="/physics">
          View all experiments
          <ArrowRight size={14} />
        </Link>
      </div>

      <div className="quick-grid">
        {experiments.map((experiment) => (
          <Link
            key={experiment.title}
            to="/physics"
            className="quick-card home-card-interactive"
          >
            <div className="quick-icon">
              {experiment.icon}
            </div>

            <div className="quick-content">
              <h3>{experiment.title}</h3>
              <p>{experiment.subtitle}</p>
            </div>

            <span className="quick-arrow home-arrow">
              <ArrowRight size={15} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};