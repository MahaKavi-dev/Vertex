import "./Home.css";
import Sidebar from "../../components/layouts/Sidebar";
import Toolbar from "../../components/layouts/Toolbar";
import { ExploreVertexSection } from "./components/ExploreVertexSection";
import { ActivityItem } from "./components/ActivityItem";
import { AskVertexSurface } from "./components/AskVertexSurface";
import { UpcomingFutureBanner } from "./components/UpcomingFutureBanner";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const recentActivities = [
  {
    title: "Projectile motion simulation",
    time: "2 hours ago",
    type: "physics" as const,
    detail: "Projectile Motion · 20 m/s · 45°",
    graphic: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 18 Q10 4 20 9" />
        <path d="M3 18 Q12 2 21 18" strokeDasharray="2.5 2.5" />
        <circle cx="14" cy="7" r="2.2" />
      </svg>
    ),
  },
  {
    title: "Free fall experiment",
    time: "5 days ago",
    type: "physics" as const,
    detail: "Free Fall · Gravity · 9.81 m/s²",
    graphic: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3v15" />
        <path d="M8.5 14.5L12 18l3.5-3.5" />
        <circle cx="12" cy="6" r="2" />
      </svg>
    ),
  },
];

export default function Home() {
  return (
    <div className="home-page">
      <Sidebar />

      <div className="home-shell">
        <Toolbar />

        <main className="home-main">
          <div className="home-content">
            <div className="home-container">

              {/* =====================================================
                  HERO
                  ===================================================== */}
              <section className="home-hero">

                <div className="home-hero-glow home-hero-glow-one" />
                <div className="home-hero-glow home-hero-glow-two" />

                <div className="home-hero-copy">
                  <div className="home-eyebrow">
                    <span className="home-eyebrow-dot" />
                    WELCOME BACK
                  </div>

                  <h1>
                    What would you like
                    <br className="home-desktop-break" />
                    to explore?
                  </h1>

                  <p>
                    Discover interactive experiments, deepen your
                    understanding, and bring science to life.
                  </p>
                </div>

                {/* Decorative scientific landscape */}
                <div className="home-hero-art" aria-hidden="true">
                  <svg
                    viewBox="0 0 620 180"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient
                        id="heroWaveA"
                        x1="0"
                        y1="0"
                        x2="1"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="var(--vx-primary)"
                          stopOpacity="0.18"
                        />
                        <stop
                          offset="100%"
                          stopColor="var(--vx-primary)"
                          stopOpacity="0"
                        />
                      </linearGradient>

                      <linearGradient
                        id="heroWaveB"
                        x1="0"
                        y1="0"
                        x2="1"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="var(--vx-cyan)"
                          stopOpacity="0.12"
                        />
                        <stop
                          offset="100%"
                          stopColor="var(--vx-primary)"
                          stopOpacity="0"
                        />
                      </linearGradient>
                    </defs>

                    <path
                      d="M0 150 L90 105 L160 125 L245 62 L320 105 L405 48 L480 85 L550 35 L620 62 L620 180 L0 180Z"
                      fill="url(#heroWaveA)"
                    />

                    <path
                      d="M70 180 L145 120 L215 145 L300 80 L365 118 L445 72 L520 110 L620 55 L620 180Z"
                      fill="url(#heroWaveB)"
                    />

                    <path
                      d="M0 151 L90 106 L160 126 L245 63 L320 106 L405 49 L480 86 L550 36 L620 63"
                      fill="none"
                      stroke="var(--vx-primary)"
                      strokeOpacity="0.12"
                      strokeWidth="1"
                    />

                    <circle
                      cx="470"
                      cy="76"
                      r="2"
                      fill="var(--vx-primary)"
                      opacity="0.45"
                    />

                    <circle
                      cx="522"
                      cy="52"
                      r="1.5"
                      fill="var(--vx-cyan)"
                      opacity="0.4"
                    />
                  </svg>

                  <div className="home-quote">
                    <span>
                      “Science is not just a body of knowledge,
                      <br />
                      but a way of thinking.”
                    </span>
                    <strong>— CARL SAGAN</strong>
                  </div>
                </div>
              </section>

              {/* =====================================================
                  EXPLORE VERTEX
                  ===================================================== */}
              <ExploreVertexSection />

              {/* =====================================================
                  ASK VERTEX
                  ===================================================== */}
              <AskVertexSurface />

              {/* =====================================================
                  RECENT ACTIVITY
                  ===================================================== */}
              <section className="home-section home-activity-section">
                <div className="home-section-heading">
                  <div>
                    <h2>Recent Activity</h2>
                    <p>Your latest laboratory work.</p>
                  </div>

                  <Link to="/physics">
                    View all
                    <ArrowRight size={14} />
                  </Link>
                </div>

                <div className="home-activity-list">
                  {recentActivities.map((activity) => (
                    <ActivityItem
                      key={activity.title}
                      {...activity}
                    />
                  ))}
                </div>
              </section>

              {/* =====================================================
                  FUTURE
                  ===================================================== */}
              <UpcomingFutureBanner />

            </div>
          </div>
        </main>
      </div>
    </div>
  );
}