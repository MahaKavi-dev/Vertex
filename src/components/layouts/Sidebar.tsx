import { useUIStore } from "../../stores/uiStore";

export default function Sidebar() {
  const activePanel = useUIStore(
    (state) => state.activePanel
  );

  const setActivePanel = useUIStore(
    (state) => state.setActivePanel
  );

  const libraryItems = [
    {
      id: "my-experiments",
      icon: "▣",
      label: "My Experiments",
    },
    {
      id: "recent",
      icon: "◷",
      label: "Recent",
    },
    {
      id: "favorites",
      icon: "☆",
      label: "Favorites",
    },
  ];

  return (
    <aside
       className="physics-sidebar"
      style={{
        width: "210px",
        height: "100%",
        flexShrink: 0,

        display: "flex",
        flexDirection: "column",

        padding: "18px 10px",

        boxSizing: "border-box",

        background: "#0b101b",

        borderRight: "1px solid #1c2433",

        color: "#f8fafc",

        overflowY: "auto",
      }}
    >

      {/* ===============================
          LOGO
      ================================ */}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "4px 8px 20px",
        }}
      >

        <div
          style={{
            width: "34px",
            height: "34px",

            display: "flex",
            alignItems: "center",
            justifyContent: "center",

            borderRadius: "8px",

            background: "#2563eb",

            color: "white",

            fontWeight: 800,
            fontSize: "16px",

            boxShadow:
              "0 0 18px rgba(37, 99, 235, 0.3)",
          }}
        >
          V
        </div>

        <div>
          <div
            style={{
              fontSize: "15px",
              fontWeight: 800,
              letterSpacing: "0.8px",
            }}
          >
            VERTEX
          </div>

          <div
            style={{
              marginTop: "2px",
              color: "#64748b",
              fontSize: "8px",
              letterSpacing: "0.6px",
            }}
          >
            VIRTUAL LABORATORY
          </div>
        </div>

      </div>


      {/* ===============================
          CREATE
      ================================ */}

      <button
        onClick={() => setActivePanel("create")}
        style={{
          width: "100%",
          height: "36px",

          border: "none",
          borderRadius: "6px",

          background: "#2563eb",

          color: "white",

          fontSize: "13px",
          fontWeight: 600,

          cursor: "pointer",

          display: "flex",
          alignItems: "center",
          justifyContent: "center",

          gap: "8px",
        }}
      >
        <span
          style={{
            fontSize: "20px",
            fontWeight: 300,
          }}
        >
          +
        </span>

        Create
      </button>


      {/* ===============================
          SUBJECT
      ================================ */}

      <div
        style={{
          marginTop: "28px",
        }}
      >

        <div
          style={{
            padding: "0 10px",
            marginBottom: "8px",

            color: "#475569",

            fontSize: "9px",
            fontWeight: 700,

            letterSpacing: "1px",
          }}
        >
          SUBJECT
        </div>


        <div
          style={{
            height: "38px",

            padding: "0 10px",

            display: "flex",
            alignItems: "center",

            gap: "11px",

            borderRadius: "7px",

            background:
              "rgba(37, 99, 235, 0.13)",

            color: "#60a5fa",

            borderLeft:
              "2px solid #3b82f6",

            boxSizing: "border-box",

            fontSize: "13px",
          }}
        >
          <span>⚛</span>

          <span>Physics</span>
        </div>

      </div>


      {/* ===============================
          LIBRARY
      ================================ */}

      <div
        style={{
          marginTop: "28px",
        }}
      >

        <div
          style={{
            padding: "0 10px",
            marginBottom: "8px",

            color: "#475569",

            fontSize: "9px",
            fontWeight: 700,

            letterSpacing: "1px",
          }}
        >
          LIBRARY
        </div>


        {libraryItems.map((item) => (

          <button
            key={item.id}
            onClick={() =>
              setActivePanel(item.id)
            }
            style={{
              width: "100%",
              height: "36px",

              padding: "0 10px",

              border: "none",

              borderRadius: "6px",

              background:
                activePanel === item.id
                  ? "#111827"
                  : "transparent",

              color:
                activePanel === item.id
                  ? "#60a5fa"
                  : "#94a3b8",

              display: "flex",
              alignItems: "center",

              gap: "11px",

              fontSize: "12px",

              cursor: "pointer",

              textAlign: "left",
            }}
          >
            <span>{item.icon}</span>

            <span>{item.label}</span>
          </button>

        ))}

      </div>


      {/* ===============================
          BOTTOM
      ================================ */}

      <div
        style={{
          marginTop: "auto",

          paddingTop: "14px",

          borderTop:
            "1px solid #1c2433",
        }}
      >

        {/* Settings */}

        <button
          onClick={() =>
            setActivePanel("settings")
          }
          style={{
            width: "100%",
            height: "36px",

            padding: "0 10px",

            border: "none",

            borderRadius: "6px",

            background:
              activePanel === "settings"
                ? "#111827"
                : "transparent",

            color:
              activePanel === "settings"
                ? "#60a5fa"
                : "#94a3b8",

            display: "flex",
            alignItems: "center",

            gap: "11px",

            fontSize: "12px",

            cursor: "pointer",

            textAlign: "left",
          }}
        >
          <span>⚙</span>

          <span>Settings</span>
        </button>


        {/* User */}

        <div
          style={{
            marginTop: "10px",

            display: "flex",
            alignItems: "center",

            gap: "9px",

            padding: "8px",

            borderRadius: "7px",
          }}
        >

          <div
            style={{
              width: "30px",
              height: "30px",

              flexShrink: 0,

              display: "flex",
              alignItems: "center",
              justifyContent: "center",

              borderRadius: "50%",

              background: "#312e81",

              color: "#c4b5fd",

              fontWeight: 700,
              fontSize: "12px",
            }}
          >
            K
          </div>

          <div
            style={{
              minWidth: 0,

              display: "flex",
              flexDirection: "column",
            }}
          >

            <strong
              style={{
                color: "#cbd5e1",

                fontSize: "10px",

                fontWeight: 600,
              }}
            >
              Student Researcher
            </strong>

            <span
              style={{
                marginTop: "2px",

                color: "#475569",

                fontSize: "9px",
              }}
            >
              VERTEX User
            </span>

          </div>

        </div>

      </div>

    </aside>
  );
}