import { Link } from "react-router-dom";
import { Atom, ArrowRight, Gauge, Cpu, Sun, Moon, Play } from "lucide-react";
import { ScientificAuthBackground } from "../../components/auth/ScientificAuthBackground";
import { useUIStore } from "../../stores/uiStore";
import { Button, IconButton, Badge, GlassCard } from "../../components/ui";

export default function Welcome() {
  const theme = useUIStore((state) => state.theme);
  const toggleTheme = useUIStore((state) => state.toggleTheme);

  return (
    <ScientificAuthBackground>
      {/* PUBLIC NAVBAR */}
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
              width: "32px",
              height: "32px",
              borderRadius: "var(--vx-radius-sm)",
              background: "linear-gradient(135deg, var(--vx-primary), var(--vx-cyan))",
              color: "#ffffff",
              fontSize: "15px",
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            V
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontWeight: 700, fontSize: "15px", letterSpacing: "0.5px" }}>VERTEX</span>
            <span className="vx-caption" style={{ color: "var(--vx-text-subtle)", fontSize: "9px" }}>
              VIRTUAL LABORATORY
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <IconButton
            variant="outline"
            size="sm"
            icon={theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            onClick={toggleTheme}
          />
          <Link to="/login" style={{ textDecoration: "none" }}>
            <Button variant="ghost" size="sm">
              Log In
            </Button>
          </Link>
          <Link to="/signup" style={{ textDecoration: "none" }}>
            <Button variant="primary" size="sm" icon={<ArrowRight size={14} />}>
              Get Started
            </Button>
          </Link>
        </div>
      </header>

      {/* HERO SECTION */}
      <main
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "var(--vx-space-8) var(--vx-space-6)",
          maxWidth: "1000px",
          margin: "0 auto",
          boxSizing: "border-box",
          gap: "var(--vx-space-8)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "var(--vx-space-3)" }}>
          {/* TECHNICAL HUD TAGS */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", justifyContent: "center" }}>
            <Badge variant="primary">3D SIMULATION</Badge>
            <Badge variant="outline">REAL-TIME PHYSICS</Badge>
            <Badge variant="outline">INTERACTIVE EXPERIMENTS</Badge>
          </div>

          <h1
            className="vx-display"
            style={{
              fontSize: "clamp(28px, 4vw, 42px)",
              lineHeight: "1.15",
              color: "var(--vx-text)",
              maxWidth: "800px",
              margin: "var(--vx-space-2) 0 0 0",
            }}
          >
            VERTEX Interactive Virtual Laboratory
          </h1>

          <p
            className="vx-body"
            style={{
              color: "var(--vx-text-muted)",
              maxWidth: "640px",
              fontSize: "15px",
              lineHeight: "1.6",
              margin: 0,
            }}
          >
            High-precision 3D physical simulation platform. Explore rigid body dynamics, projectile kinematics, analytical vector solvers, and real-time telemetry readouts.
          </p>

          {/* ACTIONS */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginTop: "var(--vx-space-4)", flexWrap: "wrap", justifyContent: "center" }}>
            <Link to="/signup" style={{ textDecoration: "none" }}>
              <Button variant="primary" size="lg" icon={<ArrowRight size={18} />}>
                Enter Laboratory
              </Button>
            </Link>

            <Link to="/" style={{ textDecoration: "none" }}>
              <Button variant="secondary" size="lg" icon={<Play size={16} />}>
                Quick Demo Access
              </Button>
            </Link>
          </div>
        </div>

        {/* SCIENTIFIC FEATURE PREVIEWS */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "var(--vx-space-4)",
            width: "100%",
          }}
        >
          <GlassCard variant="glass" elevation="sm">
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--vx-space-2)" }}>
              <div style={{ width: "32px", height: "32px", borderRadius: "var(--vx-radius-sm)", background: "var(--vx-primary-glow)", color: "var(--vx-primary)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Atom size={18} />
              </div>
              <h3 className="vx-h2" style={{ margin: 0, fontSize: "15px", color: "var(--vx-text)" }}>
                3D Projectile Kinematics
              </h3>
              <p className="vx-body-sm" style={{ margin: 0, color: "var(--vx-text-subtle)", lineHeight: "1.5" }}>
                Simulate 3D ballistics with dynamic launch angle, initial velocity, height, gravity, and mass configuration.
              </p>
            </div>
          </GlassCard>

          <GlassCard variant="glass" elevation="sm">
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--vx-space-2)" }}>
              <div style={{ width: "32px", height: "32px", borderRadius: "var(--vx-radius-sm)", background: "rgba(6, 182, 212, 0.15)", color: "var(--vx-cyan)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Cpu size={18} />
              </div>
              <h3 className="vx-h2" style={{ margin: 0, fontSize: "15px", color: "var(--vx-text)" }}>
                Rapier 3D Physics Solver
              </h3>
              <p className="vx-body-sm" style={{ margin: 0, color: "var(--vx-text-subtle)", lineHeight: "1.5" }}>
                High-performance physics engine integration providing continuous collision detection and trajectory calculations.
              </p>
            </div>
          </GlassCard>

          <GlassCard variant="glass" elevation="sm">
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--vx-space-2)" }}>
              <div style={{ width: "32px", height: "32px", borderRadius: "var(--vx-radius-sm)", background: "rgba(16, 185, 129, 0.15)", color: "var(--vx-emerald)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Gauge size={18} />
              </div>
              <h3 className="vx-h2" style={{ margin: 0, fontSize: "15px", color: "var(--vx-text)" }}>
                Real-Time Telemetry Logs
              </h3>
              <p className="vx-body-sm" style={{ margin: 0, color: "var(--vx-text-subtle)", lineHeight: "1.5" }}>
                Live numerical measurements for flight time, maximum height, total range, landing velocity, and spatial coordinates.
              </p>
            </div>
          </GlassCard>
        </div>
      </main>
    </ScientificAuthBackground>
  );
}
