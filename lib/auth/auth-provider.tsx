"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { api } from "@/lib/api/client";
import type { Role, User } from "@/lib/api/types";
import * as session from "./session-client";
import { clearAuthState, getAuthState, hasSessionHint, setAuthState, subscribeAuth } from "./token-store";

type Status = "loading" | "authenticated" | "anonymous";

interface AuthContextValue {
  status: Status;
  user: User | null;
  login: (email: string, password: string) => Promise<User>;
  logout: (everywhere?: boolean) => Promise<void>;
  setUser: (user: User) => void;
  reload: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function homeFor(role: Role | string | undefined): string {
  if (role === "creator") return "/creator";
  if (role === "advertiser") return "/advertiser";
  if (role === "admin" || role === "super_admin") return "/admin";
  return "/";
}

const getServerSnapshot = () => null;

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useSyncExternalStore(subscribeAuth, () => getAuthState().user, getServerSnapshot);
  const [bootstrapped, setBootstrapped] = useState(false);

  const reload = useCallback(async () => {
    const me = await api<User>("/users/me");
    setAuthState({ user: me });
    session.broadcast({ type: "user", user: me });
  }, []);

  // Bootstrap once: if the session hint exists, trade the HttpOnly refresh cookie for an access token.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (hasSessionHint() && !getAuthState().user) {
        try {
          const token = await session.refreshAccessToken();
          if (token && !cancelled) await reload();
        } catch {
          clearAuthState();
        }
      }
      if (!cancelled) setBootstrapped(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  // Proactive refresh ~60 s before expiry; paused while the tab is hidden.
  useEffect(() => {
    if (!user) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      clearTimeout(timer);
      const { expiresAt } = getAuthState();
      const wait = Math.max(5_000, expiresAt - Date.now() - 60_000);
      timer = setTimeout(() => {
        if (document.visibilityState === "visible") session.refreshAccessToken().catch(() => {});
      }, wait);
    };
    schedule();
    const unsub = subscribeAuth(schedule);
    const onVisible = () => {
      if (document.visibilityState === "visible" && getAuthState().expiresAt - Date.now() < 60_000) {
        session.refreshAccessToken().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      unsub();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [user]);

  // Another tab logged out: follow it.
  useEffect(
    () =>
      session.onRemoteLogout(() => {
        queryClient.clear();
        router.replace("/login");
      }),
    [queryClient, router],
  );

  const login = useCallback(async (email: string, password: string) => {
    queryClient.clear();
    return session.login(email, password);
  }, [queryClient]);

  const logout = useCallback(
    async (everywhere = false) => {
      await session.logout(everywhere).catch(() => {});
      queryClient.clear();
      router.replace("/login");
    },
    [queryClient, router],
  );

  const setUser = useCallback((u: User) => {
    setAuthState({ user: u });
    session.broadcast({ type: "user", user: u });
  }, []);

  const status: Status = user ? "authenticated" : bootstrapped ? "anonymous" : "loading";

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, logout, setUser, reload }),
    [status, user, login, logout, setUser, reload],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
