import { Link } from "react-router-dom";
import {
  Atom,
  ArrowRight,
  Search,
  Zap,
  Box,
  BookOpen,
  Sparkles,
} from "lucide-react";
import { EXPERIMENT_REGISTRY } from "../../modules/experiments/experimentRegistry";
import "./Physics.css";

function PhysicsHeroVisual() {
  return (
    <div className="hero-visual-wrapper">
      <svg
        viewBox="0 0 800 500"
        className="hero-svg-graphic"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="VERTEX Physics Simulation Visual"
      >
        <defs>
          <linearGradient id="heroBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0b0f19" />
            <stop offset="50%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <pattern id="heroGridPattern" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="1" />
          </pattern>
          <linearGradient id="heroArcGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
          <marker id="heroArrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
          </marker>
        </defs>

        <rect width="800" height="500" fill="url(#heroBgGrad)" />
        <rect width="800" height="500" fill="url(#heroGridPattern)" />

        {/* 3D Grid Axis Perspective Lines */}
        <line x1="400" y1="250" x2="100" y2="450" stroke="rgba(56, 189, 248, 0.2)" strokeWidth="1.5" strokeDasharray="4 4" />
        <line x1="400" y1="250" x2="700" y2="450" stroke="rgba(56, 189, 248, 0.2)" strokeWidth="1.5" strokeDasharray="4 4" />
        <line x1="400" y1="250" x2="400" y2="50" stroke="rgba(56, 189, 248, 0.3)" strokeWidth="2" />

        {/* Parabolic Trajectory Arc */}
        <path
          d="M 120 380 Q 400 80 680 380"
          fill="none"
          stroke="url(#heroArcGrad)"
          strokeWidth="4"
          strokeDasharray="8 4"
        />

        {/* Pendulum Swing Overlay */}
        <line x1="400" y1="50" x2="300" y2="220" stroke="#a78bfa" strokeWidth="2.5" />
        <circle cx="300" cy="220" r="16" fill="#7c3aed" stroke="#a78bfa" strokeWidth="3" />
        <path d="M 240 240 A 160 160 0 0 0 360 240" fill="none" stroke="rgba(167, 139, 250, 0.4)" strokeWidth="2" strokeDasharray="4 4" />

        {/* Projectile Sphere */}
        <circle cx="560" cy="220" r="14" fill="#0284c7" stroke="#38bdf8" strokeWidth="3" />
        <line x1="560" y1="220" x2="640" y2="180" stroke="#38bdf8" strokeWidth="3" markerEnd="url(#heroArrow)" />

        {/* Ground Line */}
        <line x1="60" y1="420" x2="740" y2="420" stroke="#475569" strokeWidth="2" />

        {/* Kinematic Formula Annotations */}
        <g transform="translate(60, 80)">
          <rect width="210" height="75" fill="rgba(15, 23, 42, 0.85)" rx="8" stroke="rgba(56, 189, 248, 0.3)" strokeWidth="1" />
          <text x="16" y="30" fill="#38bdf8" fontSize="13" fontWeight="bold" fontFamily="monospace">
            s = ut + ½at²
          </text>
          <text x="16" y="52" fill="#94a3b8" fontSize="11" fontFamily="sans-serif">
            Kinematic Equation
          </text>
        </g>

        <g transform="translate(530, 360)">
          <rect width="210" height="75" fill="rgba(15, 23, 42, 0.85)" rx="8" stroke="rgba(129, 140, 248, 0.3)" strokeWidth="1" />
          <text x="16" y="30" fill="#818cf8" fontSize="13" fontWeight="bold" fontFamily="monospace">
            F_net = m · a
          </text>
          <text x="16" y="52" fill="#94a3b8" fontSize="11" fontFamily="sans-serif">
            Newton's Second Law
          </text>
        </g>

        {/* Tagline */}
        <text x="400" y="465" textAnchor="middle" fill="#64748b" fontSize="12" fontFamily="monospace" fontWeight="700" letterSpacing="2">
          EXPLORE. SIMULATE. UNDERSTAND.
        </text>
      </svg>
    </div>
  );
}

export default function Physics() {
  const curatedExperiments = EXPERIMENT_REGISTRY.slice(0, 4);

  return (
    <div className="physics-page-wrapper">
      {/* Header Bar (Screen #2 Navigation Header) */}
      <header className="physics-nav-header">
        <div className="physics-nav-left">
          <Link to="/" className="physics-brand-logo">
            <div className="brand-icon-box">
              <Atom size={18} />
            </div>
            VERTEX
          </Link>

          <nav className="physics-nav-links">
            <Link to="/" className="physics-nav-link">Home</Link>
            <Link to="/physics/experiments" className="physics-nav-link">Experiments</Link>
            <Link to="/physics" className="physics-nav-link active">Learn</Link>
            <Link to="/" className="physics-nav-link">About</Link>
          </nav>
        </div>

        <div className="physics-nav-right">
          <button className="icon-btn-ghost" title="Search experiments" aria-label="Search experiments">
            <Search size={18} />
          </button>
          <div className="user-avatar-badge" title="User Profile">K</div>
        </div>
      </header>

      {/* Main Content */}
      <main className="physics-main-container">
        {/* Hero Section */}
        <section className="physics-hero-section">
          <div className="hero-left-content">
            <span className="hero-eyebrow">
              <Atom size={14} />
              › PHYSICS
            </span>
            <h1 className="hero-main-title">
              See Physics <br />
              <span className="highlight-blue">Come to Life</span>
            </h1>
            <p className="hero-description">
              Interactive 3D simulations that make abstract physics concepts clear, tangible, and intuitive.
            </p>
            <div className="hero-cta-group">
              <Link to="/physics/experiments" className="cta-btn-primary">
                Browse Experiments <ArrowRight size={16} />
              </Link>
              <Link to="/physics/lab" className="cta-btn-secondary">
                Learn More
              </Link>
            </div>
          </div>

          <PhysicsHeroVisual />
        </section>

        {/* Feature Cards Grid (4 items) */}
        <section className="physics-features-grid">
          <div className="feature-card-item">
            <div className="feature-icon-badge">
              <Zap size={20} />
            </div>
            <div className="feature-card-info">
              <h4>Real Physics</h4>
              <p>Accurate numerical & analytical solvers</p>
            </div>
          </div>

          <div className="feature-card-item">
            <div className="feature-icon-badge">
              <Box size={20} />
            </div>
            <div className="feature-card-info">
              <h4>Interactive 3D</h4>
              <p>Manipulate angles, velocities & forces</p>
            </div>
          </div>

          <div className="feature-card-item">
            <div className="feature-icon-badge">
              <BookOpen size={20} />
            </div>
            <div className="feature-card-info">
              <h4>Step-by-Step Learning</h4>
              <p>Guided experiment modules & insights</p>
            </div>
          </div>

          <div className="feature-card-item">
            <div className="feature-icon-badge">
              <Sparkles size={20} />
            </div>
            <div className="feature-card-info">
              <h4>AI Explanations</h4>
              <p>Instant conceptual help & analysis</p>
            </div>
          </div>
        </section>

        {/* Explore Experiments Section */}
        <section className="explore-experiments-section">
          <div className="explore-section-header">
            <div className="explore-section-title-group">
              <h2>Explore Physics Experiments</h2>
              <p>Choose an experiment to start simulating and discovering physics principles.</p>
            </div>
            <Link to="/physics/experiments" className="view-all-link">
              View All <ArrowRight size={16} />
            </Link>
          </div>

          <div className="experiment-cards-grid">
            {curatedExperiments.map((exp) => (
              <Link
                key={exp.id}
                to={exp.available ? `/physics/experiments/${exp.id}` : "/physics/experiments"}
                className="experiment-showcase-card"
              >
                <div className="showcase-thumb-container">
                  <svg
                    viewBox="0 0 400 225"
                    className="showcase-svg-thumb"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <rect width="400" height="225" fill="#0f172a" />
                    <circle cx="200" cy="112" r="80" fill="none" stroke="rgba(56, 189, 248, 0.15)" strokeWidth="1.5" />
                    <path
                      d="M 60 160 Q 200 40 340 160"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                      strokeDasharray="4 4"
                    />
                    <circle cx="200" cy="100" r="10" fill="#0284c7" stroke="#38bdf8" strokeWidth="2" />
                    <line x1="40" y1="180" x2="360" y2="180" stroke="#334155" strokeWidth="2" />
                  </svg>
                </div>
                <div className="showcase-card-body">
                  <span className="showcase-category-tag">{exp.categoryName}</span>
                  <h3 className="showcase-card-title">
                    {exp.name}
                    <ArrowRight size={16} className="showcase-arrow" />
                  </h3>
                  <p className="showcase-card-desc">{exp.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}