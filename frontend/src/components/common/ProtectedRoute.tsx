import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../../modules/auth/context/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { status, error, refreshUser } = useAuth();
  if (status === "loading") return <p className="p-6 text-gray-500">Checking your session...</p>;
  if (status === "error") {
    return (
      <div className="p-6 text-center">
        <p className="text-red-600">{error}</p>
        <button className="mt-3 text-violet-600 hover:underline" onClick={() => void refreshUser()}>
          Try again
        </button>
      </div>
    );
  }
  if (status !== "authenticated") return <Navigate to="/login" replace />;
  return <>{children}</>;
}
