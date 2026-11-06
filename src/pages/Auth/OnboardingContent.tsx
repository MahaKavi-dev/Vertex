import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { User, Atom, FlaskConical, Cog, Binary, ArrowRight, Check } from "lucide-react";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { Input, Button, Badge } from "../../components/ui";
import { supabase } from "../../lib/supabase";

export function Onboarding() {
  const navigate = useNavigate();
  const location = useLocation();

  const initialName = (location.state as { displayName?: string })?.displayName || "Student Researcher";
  const [displayName, setDisplayName] = useState(initialName);
  const [selectedInterests, setSelectedInterests] = useState<string[]>(["Physics & Kinematics"]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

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

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setSaveError("Enter a name for your laboratory profile.");
      return;
    }

    try {
      setSaving(true);
      setSaveError("");
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error("Sign in to save your laboratory profile.");

      const { error: metadataError } = await supabase.auth.updateUser({
        data: { ...user.user_metadata, display_name: trimmedName, interests: selectedInterests },
      });
      if (metadataError) throw metadataError;

      const { error: profileError } = await supabase.from("profiles").upsert(
        { id: user.id, display_name: trimmedName },
        { onConflict: "id" },
      );
      if (profileError) throw profileError;

      navigate("/");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save your laboratory profile.");
    } finally {
      setSaving(false);
    }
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
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={isSelected}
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
                    width: "100%",
                    textAlign: "left",
                    font: "inherit",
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
                </button>
              );
            })}
          </div>
        </div>

        {saveError && <p role="alert" style={{ color: "#f87171", margin: 0 }}>{saveError}</p>}
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={saving}
          icon={<ArrowRight size={16} />}
          style={{ width: "100%", marginTop: "var(--vx-space-3)" }}
        >
          {saving ? "Saving profile…" : "Continue to Command Center"}
        </Button>
      </form>
    </AuthLayout>
  );
}
