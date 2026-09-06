import { Link } from "react-router-dom";
import "./Home.css";
import { useUIStore } from "../../stores/uiStore";

const subjects = [
  {
    name: "Physics",
    subtitle: "Motion · Forces · Energy",
    icon: "⚛",
    className: "physics-card",
    status: "8 Experiments",
    available: true,
  },
  {
    name: "Chemistry",
    subtitle: "Molecules · Reactions · Solutions",
    icon: "⚗",
    className: "chemistry-card",
    status: "Coming Soon",
    available: false,
  },
  {
    name: "Mechanisms",
    subtitle: "Gear & Pulley · Train",
    icon: "⚙",
    className: "mechanics-card",
    status: "Coming Soon",
    available: false,
  },
];

const recentActivities = [
  {
    icon: "⚛",
    title: "Projectile motion simulation",
    description: "Physics · Modified angle and velocity",
    time: "2 hours ago",
    type: "physics",
  },
  {
    icon: "⚗",
    title: "Titration lab",
    description: "Chemistry · Added notes",
    time: "1 day ago",
    type: "chemistry",
  },
  {
    icon: "⚙",
    title: "Vector fields",
    description: "Mechanisms · Edited parameters",
    time: "3 days ago",
    type: "mechanics",
  },
  {
    icon: "⚛",
    title: "Free fall experiment",
    description: "Physics · Completed simulation",
    time: "5 days ago",
    type: "physics",
  },
];

export default function Home() {
const theme = useUIStore(
  (state) => state.theme
);

const toggleTheme = useUIStore(
  (state) => state.toggleTheme
);

const darkMode = theme === "dark";

  return (
    <div className="home-page">

      {/* SIDEBAR */}

      <aside className="home-sidebar">

        <div className="home-logo">
          <div className="home-logo-icon">V</div>

          <div>
            <div className="home-logo-title">
              VERTEX
            </div>

            <div className="home-logo-subtitle">
              VIRTUAL LABORATORY
            </div>
          </div>
        </div>

        <button className="create-button">
          <span className="create-plus">+</span>
          Create
        </button>

        <div className="sidebar-section">

          <div className="sidebar-heading">
            SUBJECTS
          </div>

          <Link
            to="/physics"
            className="sidebar-item active"
          >
            <span>⚛</span>
            <span>Physics</span>
          </Link>

          <div className="sidebar-item">
            <span>⚗</span>
            <span>Chemistry</span>
          </div>

          <div className="sidebar-item">
            <span>⚙</span>
            <span>Mechanisms</span>
          </div>

        </div>

        <div className="sidebar-section">

          <div className="sidebar-heading">
            MY LAB
          </div>

          <div className="sidebar-item">
            <span>▣</span>
            <span>My Experiments</span>
          </div>

          <div className="sidebar-item">
            <span>◷</span>
            <span>Recent</span>
          </div>

          <div className="sidebar-item">
            <span>☆</span>
            <span>Favorites</span>
          </div>

        </div>

        <div className="sidebar-bottom">

          <div className="sidebar-item">
            <span>⚙</span>
            <span>Settings</span>
          </div>

          <div className="user-profile">

            <div className="user-avatar">
              K
            </div>

            <div className="user-info">
              <strong>
                Student Researcher
              </strong>

              <span>
                VERTEX User
              </span>
            </div>

            <span className="user-arrow">
              ›
            </span>

          </div>

        </div>

      </aside>


      {/* MAIN */}

      <main className="home-main">

        {/* TOP BAR */}

        <header className="home-topbar">

          <div className="topbar-brand">

            <span className="topbar-sun">
              ☼
            </span>

            <div>
              <strong>
                VERTEX
              </strong>

              <span>
                Interactive · Experiments · Real Understanding
              </span>
            </div>

          </div>

          <div className="topbar-actions">

            <div className="search-box">

              <span>
                ⌕
              </span>

              <input
                type="text"
                placeholder="Search experiments..."
              />

              <kbd>
                Ctrl K
              </kbd>

            </div>

            {/* THEME BUTTON */}

            <button
              className="topbar-icon theme-button"
              onClick={toggleTheme}
              title={
                darkMode
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
            >
              {darkMode ? "☀" : "☾"}
            </button>

            <button className="topbar-icon">
              ♧
            </button>

          </div>

        </header>


        {/* CONTENT */}

        <div className="home-content">

          <section className="welcome-section">

            <div className="welcome-small">
              Welcome back,
            </div>

            <h1>
              What are we exploring today?
            </h1>

            <p>
              Choose a subject, start an experiment,
              or ask VERTEX for help.
            </p>

          </section>


          {/* ASK VERTEX */}

          <section className="ask-box">

            <div className="ask-icon">
              ✦
            </div>

            <input
              type="text"
              placeholder="Ask VERTEX what you want to do..."
            />

            <button>
              Ask
            </button>

          </section>


          {/* SUBJECTS */}

          <section className="subjects-section">

            <div className="section-header">

              <div className="section-title">
                SUBJECTS
              </div>

              <button className="view-all">
                View all →
              </button>

            </div>


            <div className="subject-grid">

              {subjects.map((subject) => {

                const cardContent = (
                  <>
                    <div className="subject-card-top">

                      <div className="subject-icon">
                        {subject.icon}
                      </div>

                      <div className="subject-arrow">
                        →
                      </div>

                    </div>

                    <div className="subject-name">
                      {subject.name}
                    </div>

                    <div className="subject-description">
                      {subject.subtitle}
                    </div>

                    <div className="subject-status">
                      {subject.available
                        ? subject.status
                        : subject.status}
                    </div>
                  </>
                );

                return subject.available ? (
                  <Link
                    key={subject.name}
                    to="/physics"
                    className={`subject-card ${subject.className}`}
                  >
                    {cardContent}
                  </Link>
                ) : (
                  <div
                    key={subject.name}
                    className={`subject-card ${subject.className}`}
                  >
                    {cardContent}
                  </div>
                );
              })}

            </div>

          </section>


          {/* RECENT ACTIVITY */}

          <section className="recent-section">

            <div className="section-header">

              <div className="section-title">
                RECENT ACTIVITY
              </div>

              <button className="view-all">
                View all →
              </button>

            </div>

            <div className="activity-list">

              {recentActivities.map((activity) => (

                <div
                  key={activity.title}
                  className="activity-item"
                >

                  <div
                    className={`activity-icon ${activity.type}`}
                  >
                    {activity.icon}
                  </div>

                  <div className="activity-info">

                    <strong>
                      {activity.title}
                    </strong>

                    <span>
                      {activity.description}
                    </span>

                  </div>

                  <div className="activity-time">
                    {activity.time}
                  </div>

                  <div className="activity-arrow">
                    ›
                  </div>

                </div>

              ))}

            </div>

          </section>

        </div>

      </main>

    </div>
  );
}