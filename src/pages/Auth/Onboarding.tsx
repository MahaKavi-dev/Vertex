import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { User, Atom, FlaskConical, Cog, Binary, ArrowRight, Check } from "lucide-react";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { Input, Button, Badge } from "../../components/ui";

export default function Onboarding() {
  const navigate = useNavigate();
  const location = useLocation();

  const initialName = (location.state as { displayName?: string })?.displayName || "Student Researcher";
  const [displayName, setDisplayName] = useState(initialName);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(["Physics & Kinematics"]);

  const interestOptions = [
    { id: "Physics & Kinematics", icon: Atom, available: true },
    { id: "Chemistry", icon: FlaskConical, available: false },
    { id: "Mechanisms", icon: Cog, available: false },
    { id: "Mathematics", icon: Binary, available: false },
  ];

  const toggleInterest = (id: string) => {
    if (selectedInterests.includes(id)) {
      setSelectedInterests(selectedInterests.filter((item) => item !== id));
    } else {
      setSelectedInterests([...selectedInterests, id]);
    }
  };

  const handleComplete = (e: React.FormEvent) => {
    e.preventDefault();
    navigate("/");
  };

  return (
    <AuthLayout
      title="Laboratory Profile Setup"
      subtitle="Customize your laboratory identification and exploration interests"
      showBackToWelcome={false}
    >
      <form onSubmit={handleComplete} style={{ display: "flex", flexDirection: "column", gap: "var(--vx-space-4)" }}>
        <Input
          label="How should VERTEX identify you in lab logs?"
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          leftIcon={<User size={16} />}
          required
        />

        <div style={{ display: "flex", flexDirection: "column", gap: "var(--vx-space-2)" }}>
          <label className="vx-caption" style={{ color: "var(--vx-text-muted)", fontWeight: 500 }}>
            What would you like to explore?
          </label>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
            {interestOptions.map((opt) => {
              const IconComp = opt.icon;
              const isSelected = selectedInterests.includes(opt.id);

              return (
                <div
                  key={opt.id}
                  onClick={() => toggleInterest(opt.id)}
                  style={{
                    padding: "10px",
                    borderRadius: "var(--vx-radius-sm)",
                    background: isSelected ? "var(--vx-primary-glow)" : "var(--vx-surface-subtle)",
                    border: `1px solid ${isSelected ? "var(--vx-primary)" : "var(--vx-border-subtle)"}`,
                    color: isSelected ? "var(--vx-primary)" : "var(--vx-text-muted)",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <IconComp size={16} />
                  <span className="vx-caption" style={{ flex: 1, fontWeight: isSelected ? 600 : 400 }}>
                    {opt.id}
                  </span>
                  {isSelected ? (
                    <Check size={14} style={{ color: "var(--vx-primary)" }} />
                  ) : (
                    !opt.available && <Badge variant="outline" style={{ fontSize: "9px", padding: "1px 4px" }}>Soon</Badge>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="md"
          icon={<ArrowRight size={16} />}
          style={{ width: "100%", marginTop: "var(--vx-space-3)" }}
        >
          Continue to Command Center
        </Button>
      </form>
    </AuthLayout>
  );
}
