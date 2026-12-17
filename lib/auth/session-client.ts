"use client";

import { ApiError } from "@/lib/api/errors";
import type { User } from "@/lib/api/types";
import { clearAuthState, getAuthState, setAuthState, tokenIsFresh } from "./token-store";

/**
 * Browser side of the session layer (implement.md §4.3–4.4).
 *
 * - Refresh is single-flight inside a tab and serialised across tabs with a Web Lock, because the
 *   backend treats a reused refresh token as theft and revokes every session.
 * - Tabs share fresh tokens and logouts over a BroadcastChannel.
 */

const CHANNEL = "clipng-auth";
const LOCK = "clipng-refresh";

type Message =
  | { type: "token"; accessToken: string; expiresAt: number }
  | { type: "user"; user: User }
  | { type: "logout" };

let channel: BroadcastChannel | null = null;
const logoutHandlers = new Set<() => void>();

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return null;
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = (event: MessageEvent<Message>) => {
      const msg = event.data;
      if (msg.type === "token") setAuthState({ accessToken: msg.accessToken, expiresAt: msg.expiresAt });
      else if (msg.type === "user") setAuthState({ user: msg.user });
      else if (msg.type === "logout") {
        clearAuthState();
        logoutHandlers.forEach((h) => h());
      }
    };
  }
  return channel;
}

export function onRemoteLogout(handler: () => void): () => void {
  getChannel();
  logoutHandlers.add(handler);
  return () => logoutHandlers.delete(handler);
}

export function broadcast(msg: Message): void {
  getChannel()?.postMessage(msg);
}

async function sessionPost<T>(path: string, body?: unknown, accessToken?: string | null): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/session/${path}`, {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "clipng",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Network error");
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    const retry = Number(res.headers.get("retry-after")) || null;
    throw new ApiError(res.status, json?.message ?? "Request failed", json?.errors ?? [], json?.request_id ?? null, retry);
  }
  return json.data as T;
}

function applyToken(accessToken: string, expiresIn: number): void {
  const expiresAt = Date.now() + expiresIn * 1000;
  setAuthState({ accessToken, expiresAt });
  broadcast({ type: "token", accessToken, expiresAt });
}

export async function login(email: string, password: string): Promise<User> {
  const data = await sessionPost<{ user: User; access_token: string; expires_in: number }>("login", { email, password });
  applyToken(data.access_token, data.expires_in);
  setAuthState({ user: data.user });
  broadcast({ type: "user", user: data.user });
  return data.user;
}

let inFlight: Promise<string | null> | null = null;

/**
 * Get a new access token from the session layer. Resolves to null when there is no session
 * (the caller should treat the user as logged out).
 */
export function refreshAccessToken(force = false): Promise<string | null> {
  if (inFlight) return inFlight;
  const startedWith = getAuthState().accessToken;
  const run = async (): Promise<string | null> => {
    // Another tab may have refreshed while we waited for the lock.
    const current = getAuthState().accessToken;
    if (current && current !== startedWith && tokenIsFresh(60_000)) return current;
    for (let attempt = 0; ; attempt++) {
      try {
        const data = await sessionPost<{ access_token: string; expires_in: number }>("refresh", force ? { force: true } : undefined);
        applyToken(data.access_token, data.expires_in);
        return data.access_token;
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          clearAuthState();
          return null;
        }
        // Rate limited: wait as asked (briefly) and try once more rather than dropping the session.
        if (err instanceof ApiError && err.status === 429 && attempt === 0 && (err.retryAfter ?? 0) <= 15) {
          await new Promise((r) => setTimeout(r, Math.max(1, err.retryAfter ?? 2) * 1000));
          continue;
        }
        throw err;
      }
    }
  };
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  // LockManager.request resolves to the callback's resolved value; its DOM typing double-wraps the promise.
  const pending: Promise<string | null> = locks ? (locks.request(LOCK, run) as unknown as Promise<string | null>) : run();
  const shared = pending.finally(() => {
    inFlight = null;
  });
  inFlight = shared;
  return shared;
}

export async function logout(everywhere = false): Promise<void> {
  const token = getAuthState().accessToken;
  try {
    await sessionPost(everywhere ? "logout-all" : "logout", undefined, token);
  } finally {
    clearAuthState();
    broadcast({ type: "logout" });
  }
}

export async function changePassword(body: {
  current_password: string;
  new_password: string;
  confirm_password: string;
}): Promise<void> {
  const data = await sessionPost<{ access_token: string; expires_in: number }>(
    "change-password",
    body,
    getAuthState().accessToken,
  );
  applyToken(data.access_token, data.expires_in);
}
