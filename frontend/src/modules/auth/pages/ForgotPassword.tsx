import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, AtSign, MailCheck } from "lucide-react";
import AuthInput from "../components/AuthInput";
import AuthLayout from "../components/AuthLayout";
import { authApi } from "../services";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const response = await authApi.forgotPassword(email);
      setMessage(response.data.message);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e.response?.data?.message ?? "Unable to request a password reset");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="A small reset, a fresh start"
      title="Let's get you back in."
      description="Share the email address you used to join and we'll help you find your way back."
      compact
    >
      {message ? (
        <div className="recovery-success" role="status">
          <span className="recovery-success-icon"><MailCheck size={23} /></span>
          <h2>Check your inbox</h2>
          <p>{message}</p>
          <Link to="/login" className="auth-submit recovery-return">
            Back to sign in <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="auth-form">
          <AuthInput
            label="Email address"
            type="email"
            placeholder="you@somewhere.studio"
            autoComplete="email"
            icon={AtSign}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          {error && <p className="auth-form-error" role="alert">{error}</p>}
          <button type="submit" className="auth-submit" disabled={loading}>
            <span>{loading ? "Sending your note…" : "Send me a reset link"}</span>
            {!loading && <ArrowRight size={17} aria-hidden="true" />}
          </button>
        </form>
      )}
      <p className="auth-alternate">
        Remembered it? <Link to="/login">Back to sign in</Link>
      </p>
    </AuthLayout>
  );
}
