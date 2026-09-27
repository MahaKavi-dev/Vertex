import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Lock,
  ShieldCheck,
  UserPlus,
  KeyRound,
} from "lucide-react";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { Input, Button, Divider } from "../../components/ui";
import {
  signUp,
  verifyEmailOtp,
  signInWithGoogle,
} from "../../lib/auth";

export default function Signup() {
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");

  const [verificationStep, setVerificationStep] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleGoogleSignup = async () => {
    try {
      setLoading(true);
      setError("");

      await signInWithGoogle();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";

      setError(
        msg || "Unable to sign up with Google. Please try again."
      );

      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    setError("");
    setMessage("");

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

      await signUp(
        email.trim(),
        password,
        displayName.trim()
      );

      setVerificationStep(true);

      setMessage(
        "A 8-digit verification code has been sent to your email address."
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";

      setError(
        msg || "Failed to create account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!/^\d{8}$/.test(otp)) {
      setError("Please enter the 8-digit verification code.");
      return;
    }

    try {
      setLoading(true);

      await verifyEmailOtp(email.trim(), otp);

      setMessage(
        "Email verified successfully. You can now log in."
      );

      setTimeout(() => {
        navigate("/login");
      }, 1000);
    } catch (err: unknown) {
      console.error(err);

      setError("Invalid or expired verification code.");
    } finally {
      setLoading(false);
    }
  };

  if (verificationStep) {
    return (
      <AuthLayout
        title="Verify your email"
        subtitle="Enter the verification code sent to your email"
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--vx-space-4)",
          }}
        >
          <div
            style={{
              textAlign: "center",
              padding: "12px",
              color: "var(--vx-text-subtle)",
              fontSize: "13px",
              lineHeight: "1.5",
            }}
          >
            We sent a 8-digit verification code to
            <br />
            <strong
              style={{
                color: "var(--vx-text)",
                wordBreak: "break-word",
              }}
            >
              {email}
            </strong>
          </div>

          <form
            onSubmit={handleVerify}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--vx-space-3)",
            }}
          >
            <Input
              label="Verification Code"
              type="text"
              placeholder="Enter 8-digit code"
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, ""))
              }
              leftIcon={<KeyRound size={16} />}
              maxLength={8}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />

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

            {message && (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "var(--vx-radius-sm)",
                  background: "rgba(34, 197, 94, 0.12)",
                  border: "1px solid var(--vx-success)",
                  color: "var(--vx-success)",
                  fontSize: "12px",
                  lineHeight: "1.4",
                }}
              >
                {message}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={loading}
              icon={<ShieldCheck size={16} />}
              style={{
                width: "100%",
                height: "48px",
                fontWeight: 600,
              }}
            >
              {loading ? "Verifying..." : "Verify Email"}
            </Button>
          </form>

          <div
            style={{
              textAlign: "center",
              fontSize: "12px",
              color: "var(--vx-text-subtle)",
            }}
          >
            Check your spam or junk folder if you don't see the email.
          </div>
        </div>
      </AuthLayout>
    );
  }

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
