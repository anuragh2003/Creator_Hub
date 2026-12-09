import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import axios from "axios";
import { ArrowRight, AtSign, LockKeyhole } from "lucide-react";
import AuthInput from "../components/AuthInput";
import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { authApi } from "../services";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address or username")
    .refine(
      (value) =>
        z.string().email().safeParse(value).success ||
        /^[a-zA-Z0-9_]{3,30}$/.test(value),
      "Enter a valid email address or username"
    ),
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
      const response = await authApi.login(data);
      if (!(await refreshUser())) {
        setServerError("Unable to verify your login session. Please try again.");
        return;
      }
      navigate("/feed", { state: { authNotice: response.data.message } });
    } catch (err: unknown) {
      const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined;
      setServerError(
        typeof message === "string" ? message : "Unable to sign in right now. Please try again."
      );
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
          label="Email or username"
          placeholder="you@somewhere.studio or username"
          autoComplete="username"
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
        {serverError && (
          <p className="auth-form-error" role="alert">
            {serverError}
            {serverError === "No account found. Please sign up." && (
              <> <Link to="/register">Sign up</Link></>
            )}
          </p>
        )}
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
