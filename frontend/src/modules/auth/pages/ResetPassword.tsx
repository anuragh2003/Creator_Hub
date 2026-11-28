import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, KeyRound, LockKeyhole } from "lucide-react";
import AuthInput from "../components/AuthInput";
import AuthLayout from "../components/AuthLayout";
import { authApi } from "../services";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password !== confirmPassword) {
      setError("Those passwords don't match just yet.");
      return;
    }
    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setError("Use 8 or more characters, including uppercase, lowercase and a number.");
      return;
    }
    const token = params.get("token");
    if (!token) {
      setError("This reset link is missing its token. Request a fresh one to continue.");
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword(token, password);
      setMessage("Your password has been reset. You're all set to sign in again.");
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message ?? "Unable to reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="A new key for your studio"
      title="Make a fresh start."
      description="Choose a password you'll remember. Your next chapter is just around the corner."
      compact
    >
      {message ? (
        <div className="recovery-success" role="status">
          <span className="recovery-success-icon"><KeyRound size={22} /></span>
          <h2>You're back in business.</h2>
          <p>{message}</p>
          <Link to="/login" className="auth-submit recovery-return">
            Go to sign in <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="auth-form">
          <AuthInput
            label="New password"
            type="password"
            placeholder="8+ characters"
            autoComplete="new-password"
            icon={LockKeyhole}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            hint="Include uppercase, lowercase and a number"
            required
          />
          <AuthInput
            label="Confirm new password"
            type="password"
            placeholder="Type it once more"
            autoComplete="new-password"
            icon={LockKeyhole}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
          {error && <p className="auth-form-error" role="alert">{error}</p>}
          <button type="submit" className="auth-submit" disabled={loading}>
            <span>{loading ? "Saving your new password…" : "Set new password"}</span>
            {!loading && <ArrowRight size={17} aria-hidden="true" />}
          </button>
        </form>
      )}
      <p className="auth-alternate">
        Need a fresh link? <Link to="/forgot-password">Request another</Link>
      </p>
    </AuthLayout>
  );
}
