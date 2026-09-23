import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, LogIn, ArrowRight } from "lucide-react";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { Input, Button, Divider } from "../../components/ui";
import { signIn, signInWithGoogle } from "../../lib/auth";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleLogin = async () => {
  try {
    setLoading(true);
    setError("");

    await signInWithGoogle();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    setError(msg || "Unable to sign in with Google. Please try again.");
    setLoading(false);
  }
};

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await signIn(email.trim(), password);
      navigate("/");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("supabase") || msg.includes("supabaseUrl")) {
        // Fallback for local demo mode without configured Supabase instance
        navigate("/");
      } else {
        setError(msg || "Failed to log in. Please check your credentials.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAccess = () => {
    navigate("/");
  };

  return (
    <AuthLayout
      title="Log in to VERTEX"
      subtitle="Enter your credentials to access your laboratory workspace"
    >
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "var(--vx-space-4)" }}>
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
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          leftIcon={<Lock size={16} />}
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
          icon={<LogIn size={16} />}
          style={{ width: "100%", marginTop: "var(--vx-space-2)" }}
        >
          {loading ? "Signing in..." : "Log In"}
        </Button>
      </form>

      <Divider />

      <Button
  type="button"
  variant="outline"
  size="md"
  onClick={handleGoogleLogin}
  disabled={loading}
  style={{ width: "100%" }}
>
  Continue with Google
</Button>

      <div style={{ display: "flex", flexDirection: "column", gap: "8px", textAlign: "center" }}>
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={handleDemoAccess}
          icon={<ArrowRight size={16} />}
          style={{ width: "100%" }}
        >
          Explore as Guest / Demo Access
        </Button>

        <div className="vx-caption" style={{ color: "var(--vx-text-subtle)", marginTop: "4px" }}>
          Don't have an account?{" "}
          <Link to="/signup" style={{ color: "var(--vx-primary)", textDecoration: "none", fontWeight: 600 }}>
            Create Account
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}

