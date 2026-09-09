import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, ShieldCheck, UserPlus } from "lucide-react";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { Input, Button, Divider } from "../../components/ui";
import { signUp } from "../../lib/auth";

export default function Signup() {
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await signUp(email.trim(), password, displayName.trim());
      navigate("/onboarding", { state: { displayName: displayName.trim() } });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("supabase") || msg.includes("supabaseUrl")) {
        // Demo mode fallback when Supabase URL isn't configured
        navigate("/onboarding", { state: { displayName: displayName.trim() || "Student Researcher" } });
      } else {
        setError(msg || "Failed to create account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create Laboratory Account"
      subtitle="Register to save experiments, telemetry logs, and workspace configurations"
    >
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "var(--vx-space-3)" }}>
        <Input
          label="Full Name / Display Name"
          type="text"
          placeholder="e.g. Student Researcher"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          leftIcon={<User size={16} />}
          required
        />

        <Input
          label="Email Address"
          type="email"
          placeholder="researcher@vertex.lab"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={<Mail size={16} />}
          required
        />

        <Input
          label="Password"
          type="password"
          placeholder="At least 6 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          leftIcon={<Lock size={16} />}
          required
        />

        <Input
          label="Confirm Password"
          type="password"
          placeholder="Re-enter password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          leftIcon={<ShieldCheck size={16} />}
          required
        />

        {error && (
          <div
            style={{
              padding: "8px 12px",
              borderRadius: "var(--vx-radius-sm)",
              background: "rgba(239, 68, 68, 0.12)",
              border: "1px solid var(--vx-danger)",
              color: "var(--vx-danger)",
              fontSize: "12px",
              lineHeight: "1.4",
            }}
          >
            {error}
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={loading}
          icon={<UserPlus size={16} />}
          style={{ width: "100%", marginTop: "var(--vx-space-2)" }}
        >
          {loading ? "Creating Account..." : "Create Account"}
        </Button>
      </form>

      <Divider />

      <div style={{ textAlign: "center" }} className="vx-caption">
        <span style={{ color: "var(--vx-text-subtle)" }}>Already have an account? </span>
        <Link to="/login" style={{ color: "var(--vx-primary)", textDecoration: "none", fontWeight: 600 }}>
          Log In
        </Link>
      </div>
    </AuthLayout>
  );
}
