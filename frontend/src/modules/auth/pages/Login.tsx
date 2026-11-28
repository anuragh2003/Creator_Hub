import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { ArrowRight, AtSign, LockKeyhole } from "lucide-react";
import AuthInput from "../components/AuthInput";
import AuthLayout from "../components/AuthLayout";
import apiClient from "../../../services/api";
import { useAuth } from "../context/AuthContext";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});
type LoginForm = z.infer<typeof loginSchema>;

export default function Login() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    try {
      setServerError("");
      await apiClient.post("/auth/login", data);
      if (!(await refreshUser())) {
        setServerError("Unable to verify your login session. Please try again.");
        return;
      }
      navigate("/feed");
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setServerError(e.response?.data?.message ?? "Invalid email or password");
    }
  };

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Your next idea is waiting."
      description="Come back to your corner of the creative world. Your people are here."
      compact
    >
      <form onSubmit={handleSubmit(onSubmit)} className="auth-form" noValidate>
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
            label="Password"
            type="password"
            placeholder="Your password"
            autoComplete="current-password"
            icon={LockKeyhole}
            error={errors.password?.message}
            {...register("password")}
          />
          <div className="auth-form-meta">
            <Link to="/forgot-password" className="auth-inline-link">Forgot password?</Link>
          </div>
        </div>
        {serverError && <p className="auth-form-error" role="alert">{serverError}</p>}
        <button type="submit" className="auth-submit" disabled={isSubmitting}>
          <span>{isSubmitting ? "Finding your space…" : "Sign in to your studio"}</span>
          {!isSubmitting && <ArrowRight size={17} aria-hidden="true" />}
        </button>
      </form>

      <p className="auth-alternate">
        New around here? <Link to="/register">Make yourself at home <span aria-hidden="true">↗</span></Link>
      </p>
    </AuthLayout>
  );
}
