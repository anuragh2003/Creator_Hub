import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import axios from "axios";
import { ArrowRight, AtSign, LockKeyhole, Sparkles, UserRound } from "lucide-react";
import AuthInput from "../components/AuthInput";
import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { authApi } from "../services";

const registerSchema = z.object({
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must not exceed 30 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores"),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[a-z]/, "Password must contain a lowercase letter")
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/[0-9]/, "Password must contain a number"),
  displayName: z.string().min(1, "Display name is required").max(60),
});
type RegisterForm = z.infer<typeof registerSchema>;

export default function Register() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });
  const password = watch("password", "");
  const passwordScore = [
    password.length >= 8,
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
  ].filter(Boolean).length;

  const onSubmit = async (data: RegisterForm) => {
    try {
      setServerError("");
      const response = await authApi.register(data);
      if (!(await refreshUser())) {
        setServerError("Unable to verify your new account session. Please try again.");
        return;
      }
      navigate("/feed", { state: { authNotice: response.data.message } });
    } catch (err: unknown) {
      const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined;
      setServerError(
        typeof message === "string" ? message : "Registration failed. Please try again."
      );
    }
  };

  return (
    <AuthLayout
      eyebrow="Your creative life, connected"
      title="Come as you are. Create what you love."
      description="A little space for your work, your people and all the ideas you haven't made yet."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="auth-form" noValidate>
        <div className="auth-form-grid">
          <AuthInput
            label="Display name"
            placeholder="How people know you"
            autoComplete="name"
            icon={UserRound}
            error={errors.displayName?.message}
            {...register("displayName")}
          />
          <AuthInput
            label="Username"
            placeholder="yourcreativehandle"
            autoComplete="username"
            icon={Sparkles}
            hint="Letters, numbers and underscores"
            error={errors.username?.message}
            {...register("username")}
          />
        </div>
        <AuthInput
          label="Email address"
          type="email"
          placeholder="you@somewhere.studio"
          autoComplete="email"
          icon={AtSign}
          error={errors.email?.message}
          {...register("email")}
        />
        <div>
          <AuthInput
            label="Create a password"
            type="password"
            placeholder="Make it yours"
            autoComplete="new-password"
            icon={LockKeyhole}
            hint={errors.password ? undefined : "8+ characters, with uppercase, lowercase and a number"}
            error={errors.password?.message}
            {...register("password")}
          />
          {password.length > 0 && (
            <div className="password-strength" aria-live="polite">
              <div className="password-strength-bars" aria-hidden="true">
                {[1, 2, 3, 4].map((step) => (
                  <span key={step} className={passwordScore >= step ? `is-filled strength-${passwordScore}` : ""} />
                ))}
              </div>
              <span>{passwordScore < 3 ? "Getting there" : passwordScore === 3 ? "Looking good" : "Strong password"}</span>
            </div>
          )}
        </div>
        {serverError && (
          <p className="auth-form-error" role="alert">
            {serverError}
            {serverError === "You are already registered. Please sign in." && (
              <> <Link to="/login">Sign in</Link></>
            )}
          </p>
        )}
        <button type="submit" className="auth-submit" disabled={isSubmitting}>
          <span>{isSubmitting ? "Making you a space…" : "Create your account"}</span>
          {!isSubmitting && <ArrowRight size={17} aria-hidden="true" />}
        </button>
        <p className="auth-legal-note">
          By joining, you're agreeing to be kind, curious and creatively generous.
        </p>
      </form>

      <p className="auth-alternate">
        Already have a home here? <Link to="/login">Sign in <span aria-hidden="true">↗</span></Link>
      </p>
    </AuthLayout>
  );
}
