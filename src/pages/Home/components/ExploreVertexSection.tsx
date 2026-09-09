import { Link } from "react-router-dom";
import {
  Atom,
  FlaskConical,
  Cog,
  ArrowRight,
  LockKeyhole,
} from "lucide-react";

function PhysicsArtwork() {
  return (
    <svg
      className="subject-art-svg"
      viewBox="0 0 260 180"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="physicsArtLine" x1="20" y1="160" x2="230" y2="25">
          <stop stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="1" stopColor="#93c5fd" stopOpacity="0.8" />
        </linearGradient>

        <radialGradient id="physicsBallGlow">
          <stop stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="1" stopColor="#60a5fa" stopOpacity="0" />
        </radialGradient>
      </defs>

      <path
        d="M10 160 Q110 10 238 122"
        stroke="rgba(255,255,255,.18)"
        strokeWidth="1.5"
        strokeDasharray="5 5"
      />

      <path
        d="M10 160 Q110 10 174 70"
        stroke="url(#physicsArtLine)"
        strokeWidth="2.5"
      />

      <circle
        cx="174"
        cy="70"
        r="28"
        fill="url(#physicsBallGlow)"
      />

      <circle
        cx="174"
        cy="70"
        r="5.5"
        fill="#ffffff"
      />

      <path
        d="M20 160H240"
        stroke="rgba(255,255,255,.12)"
      />

      <path
        d="M35 145V160M65 145V160M95 145V160M125 145V160M155 145V160M185 145V160M215 145V160"
        stroke="rgba(255,255,255,.08)"
      />
    </svg>
  );
}

function ChemistryArtwork() {
  return (
    <svg
      className="subject-art-svg"
      viewBox="0 0 260 180"
      fill="none"
      aria-hidden="true"
    >
      <g opacity="0.22">
        <line x1="155" y1="52" x2="205" y2="86" stroke="#3b82f6" strokeWidth="2" />
        <line x1="205" y1="86" x2="166" y2="133" stroke="#3b82f6" strokeWidth="2" />
        <line x1="205" y1="86" x2="230" y2="122" stroke="#3b82f6" strokeWidth="2" />
        <line x1="155" y1="52" x2="125" y2="108" stroke="#3b82f6" strokeWidth="2" />

        <circle cx="155" cy="52" r="18" fill="#60a5fa" />
        <circle cx="205" cy="86" r="25" fill="#93c5fd" />
        <circle cx="166" cy="133" r="17" fill="#60a5fa" />
        <circle cx="230" cy="122" r="12" fill="#bfdbfe" />
        <circle cx="125" cy="108" r="13" fill="#93c5fd" />
      </g>
    </svg>
  );
}

function MechanismsArtwork() {
  return (
    <svg
      className="subject-art-svg"
      viewBox="0 0 260 180"
      fill="none"
      aria-hidden="true"
    >
      <g opacity="0.2">
        <circle
          cx="185"
          cy="82"
          r="43"
          stroke="#60a5fa"
          strokeWidth="3"
          strokeDasharray="7 5"
        />

        <circle
          cx="185"
          cy="82"
          r="16"
          fill="#60a5fa"
          fillOpacity="0.45"
        />

        <circle
          cx="105"
          cy="125"
          r="29"
          stroke="#93c5fd"
          strokeWidth="3"
          strokeDasharray="6 5"
        />

        <circle
          cx="105"
          cy="125"
          r="10"
          fill="#93c5fd"
          fillOpacity="0.45"
        />

        <line
          x1="126"
          y1="108"
          x2="164"
          y2="92"
          stroke="#93c5fd"
          strokeWidth="4"
        />
      </g>
    </svg>
  );
}

export const ExploreVertexSection: React.FC = () => {
  return (
    <section className="explore-section">

      <div className="home-section-heading">
        <div>
          <h2>Explore VERTEX</h2>
          <p>Choose a laboratory to begin exploring.</p>
        </div>

        <Link to="/physics">
          View all laboratories
          <ArrowRight size={14} />
        </Link>
      </div>

      <div className="subject-grid">

        {/* PHYSICS */}
        <Link
          to="/physics"
          className="subject-card subject-card-physics home-card-interactive"
        >
          <div className="subject-art">
            <PhysicsArtwork />
          </div>

          <div className="subject-content">

            <div className="subject-top">
              <div className="subject-icon subject-icon-light">
                <Atom size={21} />
              </div>

              <span className="subject-status subject-status-available">
                <span className="status-dot" />
                Available
              </span>
            </div>

            <div className="subject-title-row">
              <h3>Physics</h3>
            </div>

            <p>
              Explore mechanics, motion and gravitational forces.
            </p>
          </div>

          <div className="subject-footer">
            <span className="subject-count">
              <Atom size={13} />
              8 Experiments
            </span>

            <span className="subject-arrow home-arrow">
              <ArrowRight size={17} />
            </span>
          </div>
        </Link>

        {/* CHEMISTRY */}
        <div className="subject-card subject-card-muted">

          <div className="subject-art">
            <ChemistryArtwork />
          </div>

          <div className="subject-content">

            <div className="subject-top">
              <div className="subject-icon">
                <FlaskConical size={21} />
              </div>

              <span className="subject-status subject-status-soon">
                Coming Soon
              </span>
            </div>

            <h3>Chemistry</h3>

            <p>
              Explore molecules, reactions and chemical systems.
            </p>
          </div>

          <div className="subject-footer">
            <span className="subject-count subject-count-muted">
              <FlaskConical size={13} />
              Laboratory in development
            </span>

            <span className="subject-arrow subject-arrow-muted">
              <LockKeyhole size={14} />
            </span>
          </div>
        </div>

        {/* MECHANISMS */}
        <div className="subject-card subject-card-muted">

          <div className="subject-art">
            <MechanismsArtwork />
          </div>

          <div className="subject-content">

            <div className="subject-top">
              <div className="subject-icon">
                <Cog size={21} />
              </div>

              <span className="subject-status subject-status-soon">
                Coming Soon
              </span>
            </div>

            <h3>Mechanisms</h3>

            <p>
              Explore machines, gears and mechanical systems.
            </p>
          </div>

          <div className="subject-footer">
            <span className="subject-count subject-count-muted">
              <Cog size={13} />
              Laboratory in development
            </span>

            <span className="subject-arrow subject-arrow-muted">
              <LockKeyhole size={14} />
            </span>
          </div>
        </div>

      </div>
    </section>
  );
};