import axios from "axios";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { ReactNode } from "react";
import { authApi } from "../services";
import type { UserProfile } from "../types";

type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";

interface AuthContextValue {
  user: UserProfile | null;
  status: AuthStatus;
  error: string;
  refreshUser: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [error, setError] = useState("");

  const refreshUser = useCallback(async (): Promise<boolean> => {
    setStatus("loading");
    setError("");

    try {
      const response = await authApi.getMe();
      setUser(response.data.data.user);
      setStatus("authenticated");
      return true;
    } catch (requestError: unknown) {
      setUser(null);
      if (axios.isAxiosError(requestError) && requestError.response?.status === 401) {
        setStatus("unauthenticated");
        return false;
      }

      setStatus("error");
      setError("Unable to verify your session. Check your connection and try again.");
      return false;
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    await authApi.logout();
    setUser(null);
    setStatus("unauthenticated");
    setError("");
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  return (
    <AuthContext.Provider value={{ user, status, error, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
