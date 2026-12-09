import { Link } from "react-router-dom";
import { ArrowRight, Sun, Moon } from "lucide-react";
import { ScientificAuthBackground } from "../../components/auth/ScientificAuthBackground";
import { useUIStore } from "../../stores/uiStore";
import { Button, IconButton } from "../../components/ui";
import "./Welcome.css";

/**
 * Readouts below are the analytical results for the default angled
 * projectile (20 m/s at 45°, g = 9.81 m/s², launched from the ground).
 */
function TrajectoryFigure() {
  return (
    <figure className="wl-figure" aria-label="Projectile launched at 20 metres per second and 45 degrees">
      <div className="wl-figure-head">
        <strong>Angled projectile</strong>
        <span>v₀ 20 m/s · θ 45° · g 9.81 m/s²</span>
      </div>

      <svg className="wl-svg" viewBox="0 0 600 310" role="img" aria-hidden="true">
        <g className="wl-grid">
          {[60, 120, 180, 240].map((y) => (
            <line key={y} x1="40" x2="560" y1={y} y2={y} />
          ))}
        </g>
        <line className="wl-axis" x1="40" x2="560" y1="260" y2="260" />
        <path className="wl-ghost" d="M40 260 Q300 0 560 260" />
        <path className="wl-arc" d="M40 260 Q300 0 560 260" />

        <g className="wl-mark wl-mark--apex">
          <line x1="300" x2="300" y1="130" y2="260" />
          <circle cx="300" cy="130" r="4" />
          <text x="312" y="124">apex 10.19 m</text>
        </g>

        <g className="wl-mark wl-mark--land">
          <circle cx="560" cy="260" r="4" />
          <text x="560" y="286" textAnchor="end">range 40.77 m · 2.88 s</text>
        </g>

        <circle className="wl-ball" r="7" />
        <text className="wl-tick" x="40" y="280">0</text>
      </svg>

      <figcaption className="wl-caption">
        The same equations VERTEX uses to check every simulation result.
      </figcaption>
    </figure>
  );
}

export function Welcome() {
  const theme = useUIStore((state) => state.theme);
  const toggleTheme = useUIStore((state) => state.toggleTheme);

  return (
    <ScientificAuthBackground>
      <header
        style={{
          height: "64px",
          padding: "0 var(--vx-space-8)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "30px",
              height: "30px",
              borderRadius: "var(--vx-radius-sm)",
              background: "linear-gradient(135deg, var(--vx-primary), var(--vx-cyan))",
              color: "#fff",
              fontFamily: "var(--vx-font-display)",
              fontSize: "15px",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            V
          </div>
          <span style={{ fontFamily: "var(--vx-font-display)", fontWeight: 700, fontSize: "16px", letterSpacing: "-0.01em" }}>
            VERTEX
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <IconButton
            variant="outline"
            size="sm"
            icon={theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            onClick={toggleTheme}
          />
          <Link to="/login">
            <Button variant="ghost" size="sm">Log in</Button>
          </Link>
          <Link to="/signup">
            <Button variant="primary" size="sm">Create account</Button>
          </Link>
        </div>
      </header>

      <main className="wl-shell">
        <section className="wl-hero">
          <div className="wl-copy">
            <h1 className="wl-title">Run the experiment, then check the physics.</h1>
            <p className="wl-lede">
              Set up a projectile, a pendulum or a collision, watch it run in 3D,
              and compare what happened with what the equations predict.
            </p>
            <div className="wl-actions">
              <Link to="/signup">
                <Button variant="primary" size="lg" icon={<ArrowRight size={18} />}>
                  Start experimenting
                </Button>
              </Link>
              <Link to="/">
                <Button variant="secondary" size="lg">Try without an account</Button>
              </Link>
            </div>
          </div>

          <TrajectoryFigure />
        </section>

        <ul className="wl-points">
          <li>
            <h3>25 experiments, 7 topics</h3>
            <p>From projectile motion and inclines to collisions, rotation and waves.</p>
          </li>
          <li>
            <h3>Live measurements</h3>
            <p>Position, velocity and acceleration update as the simulation runs, with graphs you can zoom.</p>
          </li>
          <li>
            <h3>Save, compare, explain</h3>
            <p>Keep your runs, compare two side by side, and ask for a plain-language explanation of the results.</p>
          </li>
        </ul>
      </main>
    </ScientificAuthBackground>
  );
}
