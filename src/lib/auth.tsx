"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { api, clearTokens, loginRequest, setTokens } from "@/lib/api";
import type { SessionTokens, User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  isReady: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  reloadProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isReady, setIsReady] = useState(false);
  const router = useRouter();

  const reloadProfile = useCallback(async () => {
    const profile = await api.get<User>("/auth/profile");
    setUser(profile);
  }, []);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      const stored = window.sessionStorage.getItem("iaba-refresh-token");
      if (!stored) {
        setIsReady(true);
        return;
      }
      try {
        const tokens = await api.post<SessionTokens>("/auth/refresh", {
          refreshToken: stored,
        });
        setTokens(tokens);
        const profile = await api.get<User>("/auth/profile");
        if (active) setUser(profile);
      } catch {
        clearTokens();
        if (active) setUser(null);
      } finally {
        if (active) setIsReady(true);
      }
    };
    void restore();

    const onExpired = () => {
      setUser(null);
      setIsReady(true);
      router.replace("/login");
    };
    window.addEventListener("iaba:session-expired", onExpired);
    return () => {
      active = false;
      window.removeEventListener("iaba:session-expired", onExpired);
    };
  }, [router]);

  const signIn = useCallback(async (username: string, password: string) => {
    await loginRequest(username, password);
    const profile = await api.get<User>("/auth/profile");
    setUser(profile);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      clearTokens();
      setUser(null);
      router.replace("/login");
    }
  }, [router]);

  const value = useMemo(
    () => ({ user, isReady, signIn, signOut, reloadProfile }),
    [user, isReady, signIn, signOut, reloadProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
