import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, User, Mail, X } from "lucide-react";
import { getCurrentUser, signOut } from "../../lib/auth";
import { useUIStore } from "../../stores/uiStore";

export default function SettingsPanel() {
  const navigate = useNavigate();
  const setActivePanel = useUIStore((state) => state.setActivePanel);

  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    async function loadUser() {
      const user = await getCurrentUser();

      if (user) {
        setEmail(user.email || "");
        setDisplayName(
          user.user_metadata?.display_name ||
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          user.email ||
          "Student Researcher"
        );
      }
    }

    loadUser();
  }, []);

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(0,0,0,0.45)",
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <div
        style={{
          width: "360px",
          height: "100%",
          background: "var(--vx-surface)",
          borderLeft: "1px solid var(--vx-border)",
          padding: "24px",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h2 style={{ margin: 0 }}>Account Settings</h2>

          <button
            onClick={() => setActivePanel(null)}
            title="Close settings"
            style={{
              border: "none",
              background: "transparent",
              cursor: "pointer",
              color: "var(--vx-text-muted)",
            }}
          >
            <X size={20} />
          </button>
        </div>

        <div
          style={{
            padding: "18px",
            border: "1px solid var(--vx-border)",
            borderRadius: "var(--vx-radius-md)",
          }}
        >
          <User size={20} />

          <div style={{ marginTop: "12px" }}>
            <div style={{ fontSize: "12px", color: "var(--vx-text-muted)" }}>
              Name
            </div>
            <div style={{ marginTop: "4px", fontWeight: 600 }}>
              {displayName || "Loading..."}
            </div>
          </div>

          <div style={{ marginTop: "14px" }}>
            <div
              style={{
                fontSize: "12px",
                color: "var(--vx-text-muted)",
                display: "flex",
                gap: "6px",
              }}
            >
              <Mail size={13} />
              Email
            </div>

            <div style={{ marginTop: "4px", wordBreak: "break-word" }}>
              {email || "Loading..."}
            </div>
          </div>
        </div>

        <button
          onClick={handleLogout}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            padding: "10px",
            border: "1px solid var(--vx-border)",
            borderRadius: "var(--vx-radius-sm)",
            background: "transparent",
            cursor: "pointer",
            color: "var(--vx-text)",
          }}
        >
          <LogOut size={16} />
          Log Out
        </button>
      </div>
    </div>
  );
}
