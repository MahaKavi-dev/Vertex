import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, ShieldCheck, UserPlus } from "lucide-react";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { Input, Button, Divider } from "../../components/ui";
import { signUp, signInWithGoogle } from "../../lib/auth";

export default function Signup() {
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleSignup = async () => {
    try {
      setLoading(true);
      setError("");

      await signInWithGoogle();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      setError(msg || "Unable to sign up with Google. Please try again.");
      setLoading(false);
    }
  };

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

      navigate("/onboarding", {
        state: { displayName: displayName.trim() },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";

      if (msg.includes("supabase") || msg.includes("supabaseUrl")) {
        navigate("/onboarding", {
          state: {
            displayName: displayName.trim() || "Student Researcher",
          },
        });
      } else {
        setError(msg || "Failed to create account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start building and running experiments"
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--vx-space-4)",
        }}
      >
        {/* Google Signup */}
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={handleGoogleSignup}
          disabled={loading}
          style={{
            width: "100%",
            height: "48px",
            fontWeight: 600,
          }}
        >
          <span
            style={{
              fontSize: "18px",
              fontWeight: 700,
              marginRight: "8px",
            }}
          >
            G
          </span>
          Continue with Google
        </Button>

        {/* Divider */}
        <Divider />

        {/* Signup Form */}
        <form
          onSubmit={handleSubmit}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--vx-space-3)",
          }}
        >
          <Input
            label="Full Name"
            type="text"
            placeholder="Enter your full name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            leftIcon={<User size={16} />}
            required
          />

          <Input
            label="Email Address"
            type="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail size={16} />}
            required
          />

          <Input
            label="Password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock size={16} />}
            required
          />

          <Input
            label="Confirm Password"
            type="password"
            placeholder="Confirm your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            leftIcon={<ShieldCheck size={16} />}
            required
          />

          {/* Error */}
          {error && (
            <div
              style={{
                padding: "10px 12px",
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

          {/* Create Account */}
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={loading}
            icon={<UserPlus size={16} />}
            style={{
              width: "100%",
              height: "48px",
              marginTop: "var(--vx-space-2)",
              fontWeight: 600,
            }}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </Button>
        </form>

        {/* Terms */}
        <div
          style={{
            textAlign: "center",
            fontSize: "12px",
            lineHeight: "1.5",
            color: "var(--vx-text-subtle)",
            padding: "0 12px",
          }}
        >
          By creating an account, you agree to our{" "}
          <span
            style={{
              color: "var(--vx-primary)",
              fontWeight: 600,
            }}
          >
            Terms of Service
          </span>{" "}
          and{" "}
          <span
            style={{
              color: "var(--vx-primary)",
              fontWeight: 600,
            }}
          >
            Privacy Policy
          </span>
          .
        </div>

        {/* Login */}
        <div
          style={{
            textAlign: "center",
            paddingTop: "var(--vx-space-3)",
            borderTop: "1px solid var(--vx-border)",
          }}
          className="vx-caption"
        >
          <span style={{ color: "var(--vx-text-subtle)" }}>
            Already have an account?{" "}
          </span>

          <Link
            to="/login"
            style={{
              color: "var(--vx-primary)",
              textDecoration: "none",
              fontWeight: 600,
            }}
          >
            Log In
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
