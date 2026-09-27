import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { getCurrentUser } from "../../lib/auth";
import {
  Atom,
  FlaskConical,
  Cog,
  FolderOpen,
  Clock3,
  Star,
  Settings,
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { useUIStore } from "../../stores/uiStore";
import { Button, Badge } from "../ui";

export default function Sidebar() {
  const location = useLocation();
  const [userName, setUserName] = useState("Student Researcher");
  const [userEmail, setUserEmail] = useState("");

  useEffect(() => {
    getCurrentUser()
      .then((user) => {
        if (!user) return;

        setUserEmail(user.email || "");

        setUserName(
          user.user_metadata?.display_name ||
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email ||
          "Student Researcher"
        );
      })
      .catch(() => {
        setUserName("Student Researcher");
        setUserEmail("");
      });
  }, []);
  const activePanel = useUIStore((state) => state.activePanel);
  const setActivePanel = useUIStore((state) => state.setActivePanel);

  const sidebarCollapsed = useUIStore((state) => state.sidebarCollapsed);
  const toggleSidebarCollapsed = useUIStore((state) => state.toggleSidebarCollapsed);

  const mobileMenuOpen = useUIStore((state) => state.mobileMenuOpen);
  const setMobileMenuOpen = useUIStore((state) => state.setMobileMenuOpen);

  const libraryItems = [
    {
      id: "my-experiments",
      icon: FolderOpen,
      label: "My Experiments",
    },
    {
      id: "recent",
      icon: Clock3,
      label: "Recent",
    },
    {
      id: "favorites",
      icon: Star,
      label: "Favorites",
    },
  ];

  const subjects = [
    {
      id: "physics",
      name: "Physics",
      path: "/physics",
      icon: Atom,
      available: true,
    },
    {
      id: "chemistry",
      name: "Chemistry",
      path: "#",
      icon: FlaskConical,
      available: false,
    },
    {
      id: "mechanisms",
      name: "Mechanisms",
      path: "#",
      icon: Cog,
      available: false,
    },
  ];

  const handleLinkClick = () => {
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  };

  return (
    <>
      {/* Mobile Drawer Overlay Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 90,
            background: "rgba(0, 0, 0, 0.6)",
            backdropFilter: "blur(4px)",
            WebkitBackdropFilter: "blur(4px)",
          }}
          aria-hidden="true"
        />
      )}

      <aside
        className={`vx-sidebar ${sidebarCollapsed ? "vx-sidebar-collapsed" : ""} ${
          mobileMenuOpen ? "vx-sidebar-mobile-open" : ""
        }`}
        style={{
          width: sidebarCollapsed ? "64px" : "255px",
          height: "100%",
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          padding: sidebarCollapsed ? "16px 8px" : "16px 12px",
          boxSizing: "border-box",
          background: "var(--vx-surface-subtle)",
          borderRight: "1px solid var(--vx-border)",
          color: "var(--vx-text)",
          transition: "width 0.2s cubic-bezier(0.4, 0, 0.2, 1), transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
          zIndex: 100,
        }}
      >
        {/* BRANDING LOGO & COLLAPSE TOGGLE */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: sidebarCollapsed ? "center" : "space-between",
            paddingBottom: "16px",
            marginBottom: "12px",
            borderBottom: "1px solid var(--vx-border-subtle)",
          }}
        >
          <Link
            to="/"
            onClick={handleLinkClick}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
              color: "inherit",
            }}
            title="VERTEX Virtual Laboratory"
          >
            <div
              style={{
                width: "32px",
                height: "32px",
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "var(--vx-radius-sm)",
                background: "linear-gradient(135deg, var(--vx-primary), var(--vx-cyan))",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: "15px",
                fontFamily: "var(--vx-font-sans)",
                boxShadow: "var(--vx-shadow-sm)",
              }}
            >
              V
            </div>

            {!sidebarCollapsed && (
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span
                  style={{
                    fontSize: "14px",
                    fontWeight: 700,
                    letterSpacing: "0.5px",
                    lineHeight: "1.2",
                    fontFamily: "var(--vx-font-sans)",
                    color: "var(--vx-text)",
                  }}
                >
                  VERTEX
                </span>
                <span
                  style={{
                    fontSize: "9px",
                    fontWeight: 600,
                    letterSpacing: "0.8px",
                    color: "var(--vx-text-subtle)",
                    textTransform: "uppercase",
                  }}
                >
                  Virtual Lab
                </span>
              </div>
            )}
          </Link>

          {/* Desktop Collapse Toggle */}
          {!sidebarCollapsed && (
            <button
              onClick={toggleSidebarCollapsed}
              aria-label="Collapse sidebar"
              className="vx-sidebar-collapse-btn"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "24px",
                height: "24px",
                borderRadius: "var(--vx-radius-sm)",
                background: "transparent",
                border: "1px solid transparent",
                color: "var(--vx-text-subtle)",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <ChevronLeft size={16} />
            </button>
          )}

          {/* Mobile Close Button */}
          {mobileMenuOpen && (
            <button
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "28px",
                height: "28px",
                borderRadius: "var(--vx-radius-sm)",
                background: "transparent",
                border: "1px solid var(--vx-border)",
                color: "var(--vx-text-muted)",
                cursor: "pointer",
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Expand Sidebar Button when collapsed */}
        {sidebarCollapsed && (
          <button
            onClick={toggleSidebarCollapsed}
            aria-label="Expand sidebar"
            style={{
              width: "100%",
              height: "28px",
              marginBottom: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "transparent",
              border: "1px solid var(--vx-border-subtle)",
              borderRadius: "var(--vx-radius-sm)",
              color: "var(--vx-text-subtle)",
              cursor: "pointer",
            }}
          >
            <ChevronRight size={14} />
          </button>
        )}

        {/* CREATE EXPERIMENT ACTION BUTTON */}
        <div style={{ marginBottom: "16px" }}>
          {sidebarCollapsed ? (
            <button
              onClick={() => setActivePanel("create")}
              title="Create new experiment"
              aria-label="Create experiment"
              style={{
                width: "100%",
                height: "36px",
                borderRadius: "var(--vx-radius-sm)",
                background: "var(--vx-primary)",
                color: "#ffffff",
                border: "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <Plus size={18} />
            </button>
          ) : (
            <Button
              onClick={() => setActivePanel("create")}
              icon={<Plus size={16} />}
              style={{ width: "100%" }}
            >
              Create Experiment
            </Button>
          )}
        </div>

        {/* NAVIGATION SCROLLABLE AREA */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: "16px",
            overflowY: "auto",
            overflowX: "hidden",
          }}
        >
          {/* EXPLORE SECTION */}
          <div>
            {!sidebarCollapsed && (
              <div
                className="vx-caption"
                style={{
                  padding: "0 8px",
                  marginBottom: "6px",
                  color: "var(--vx-text-subtle)",
                  fontWeight: 700,
                  letterSpacing: "0.8px",
                  textTransform: "uppercase",
                }}
              >
                  EXPLORE
              </div>
            )}

            <nav style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
              {subjects.map((sub) => {
                const IconComponent = sub.icon;
                const isActive = location.pathname === sub.path;

                if (!sub.available) {
                  return (
                    <div
                      key={sub.id}
                      title={`${sub.name} (Coming Soon)`}
                      style={{
                        height: "36px",
                        padding: sidebarCollapsed ? "0" : "0 10px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: sidebarCollapsed ? "center" : "space-between",
                        borderRadius: "var(--vx-radius-sm)",
                        color: "var(--vx-text-subtle)",
                        fontSize: "13px",
                        cursor: "not-allowed",
                        opacity: 0.6,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <IconComponent size={16} />
                        {!sidebarCollapsed && <span>{sub.name}</span>}
                      </div>
                      {!sidebarCollapsed && <Badge variant="outline">Soon</Badge>}
                    </div>
                  );
                }

                return (
                  <Link
                    key={sub.id}
                    to={sub.path}
                    onClick={handleLinkClick}
                    style={{
                      height: "36px",
                      padding: sidebarCollapsed ? "0" : "0 10px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: sidebarCollapsed ? "center" : "flex-start",
                      gap: "10px",
                      borderRadius: "var(--vx-radius-sm)",
                      background: isActive ? "var(--vx-primary-glow)" : "transparent",
                      color: isActive ? "var(--vx-primary)" : "var(--vx-text-muted)",
                      fontWeight: isActive ? 600 : 400,
                      fontSize: "13px",
                      textDecoration: "none",
                      position: "relative",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {isActive && (
                      <span
                        style={{
                          position: "absolute",
                          left: "0",
                          top: "6px",
                          bottom: "6px",
                          width: "3px",
                          borderRadius: "var(--vx-radius-full)",
                          background: "var(--vx-primary)",
                        }}
                      />
                    )}
                    <IconComponent size={16} style={{ color: isActive ? "var(--vx-primary)" : "inherit" }} />
                    {!sidebarCollapsed && <span>{sub.name}</span>}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* LIBRARY SECTION */}
          <div>
            {!sidebarCollapsed && (
              <div
                className="vx-caption"
                style={{
                  padding: "0 8px",
                  marginBottom: "6px",
                  color: "var(--vx-text-subtle)",
                  fontWeight: 700,
                  letterSpacing: "0.8px",
                  textTransform: "uppercase",
                }}
              >
                LIBRARY
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
              {libraryItems.map((item) => {
                const IconComponent = item.icon;
                const isSelected = activePanel === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => setActivePanel(item.id)}
                    title={item.label}
                    style={{
                      height: "36px",
                      padding: sidebarCollapsed ? "0" : "0 10px",
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: sidebarCollapsed ? "center" : "flex-start",
                      gap: "10px",
                      border: "none",
                      borderRadius: "var(--vx-radius-sm)",
                      background: isSelected ? "var(--vx-surface-elevated)" : "transparent",
                      color: isSelected ? "var(--vx-primary)" : "var(--vx-text-muted)",
                      fontWeight: isSelected ? 600 : 400,
                      fontSize: "13px",
                      cursor: "pointer",
                      textAlign: "left",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <IconComponent size={16} style={{ color: isSelected ? "var(--vx-primary)" : "inherit" }} />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* FOOTER & USER PROFILE */}
        <div
          style={{
            marginTop: "auto",
            paddingTop: "12px",
            borderTop: "1px solid var(--vx-border-subtle)",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          {/* Settings button */}
          <button
            onClick={() => setActivePanel("settings")}
            title="Settings"
            style={{
              height: "36px",
              padding: sidebarCollapsed ? "0" : "0 10px",
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: sidebarCollapsed ? "center" : "flex-start",
              gap: "10px",
              border: "none",
              borderRadius: "var(--vx-radius-sm)",
              background: activePanel === "settings" ? "var(--vx-surface-elevated)" : "transparent",
              color: activePanel === "settings" ? "var(--vx-primary)" : "var(--vx-text-muted)",
              fontSize: "13px",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            <Settings size={16} />
            {!sidebarCollapsed && <span>Settings</span>}
          </button>

          {/* Compact User Profile */}
          <div
            style={{
              padding: sidebarCollapsed ? "4px 0" : "8px 10px",
              display: "flex",
              alignItems: "center",
              justifyContent: sidebarCollapsed ? "center" : "flex-start",
              gap: "10px",
              borderRadius: "var(--vx-radius-sm)",
              background: "var(--vx-surface)",
              border: "1px solid var(--vx-border)",
            }}
          >
            <div
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "var(--vx-radius-full)",
                background: "linear-gradient(135deg, #312e81, #4338ca)",
                color: "#c4b5fd",
                fontWeight: 700,
                fontSize: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {userName.charAt(0).toUpperCase()}
            </div>

            {!sidebarCollapsed && (
              <div style={{ display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "var(--vx-text)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {userName}
                </span>
                <span
                  style={{
                    fontSize: "10px",
                    color: "var(--vx-text-subtle)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {userEmail}
                </span>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
