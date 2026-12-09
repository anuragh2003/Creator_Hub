import axios from "axios";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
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
  const userRef = useRef<UserProfile | null>(null);
  const refreshPromiseRef = useRef<Promise<boolean> | null>(null);

  const refreshUser = useCallback(async (): Promise<boolean> => {
    if (refreshPromiseRef.current) return refreshPromiseRef.current;

    if (userRef.current) {
      setStatus("authenticated");
    } else {
      setStatus("loading");
    }
    setError("");

    const refreshPromise = (async (): Promise<boolean> => {
      try {
        const response = await authApi.getMe();
        const currentUser = response.data.data.user;
        userRef.current = currentUser;
        setUser(currentUser);
        setStatus("authenticated");
        return true;
      } catch (requestError: unknown) {
        if (axios.isAxiosError(requestError) && requestError.response?.status === 401) {
          userRef.current = null;
          setUser(null);
          setStatus("unauthenticated");
          return false;
        }

        setStatus("error");
        setError("Unable to verify your session because the service is temporarily unavailable.");
        return false;
      }
    })().finally(() => {
      refreshPromiseRef.current = null;
    });

    refreshPromiseRef.current = refreshPromise;
    return refreshPromise;
  }, []);

  useEffect(() => {
    if (status !== "error") return;
    const retryTimer = window.setInterval(() => {
      void refreshUser();
    }, 30_000);
    return () => window.clearInterval(retryTimer);
  }, [refreshUser, status]);

  const logout = useCallback(async (): Promise<void> => {
    await authApi.logout();
    userRef.current = null;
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
