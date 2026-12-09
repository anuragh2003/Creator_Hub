import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../../modules/auth/context/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { status, error, refreshUser, user } = useAuth();
  if (status === "loading" && !user) return <p className="p-6 text-[var(--muted)]">Checking your session...</p>;
  if (status === "error" && !user) {
    return (
      <div className="p-6 text-center">
        <p className="text-[var(--danger)]">{error}</p>
        <button className="mt-3 text-[var(--brand)] hover:underline" onClick={() => void refreshUser()}>
          Try again
        </button>
      </div>
    );
  }
  if (status !== "authenticated") return <Navigate to="/login" replace />;
  return <>{children}</>;
}
