"use client";

import type { User } from "@/lib/api/types";

/**
 * The access token lives only in memory (implement.md §4.4). The refresh token never reaches the
 * browser's JavaScript: it sits in an HttpOnly cookie owned by the session layer (/api/session/*).
 */

interface State {
  accessToken: string | null;
  expiresAt: number; // epoch ms
  user: User | null;
}

let state: State = { accessToken: null, expiresAt: 0, user: null };
const listeners = new Set<() => void>();

export function getAuthState(): State {
  return state;
}

export function setAuthState(next: Partial<State>): void {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export function clearAuthState(): void {
  setAuthState({ accessToken: null, expiresAt: 0, user: null });
}

export function subscribeAuth(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function tokenIsFresh(marginMs = 30_000): boolean {
  return Boolean(state.accessToken) && state.expiresAt - marginMs > Date.now();
}

/** Non-sensitive routing hint set by the session layer; readable so we can skip a refresh when absent. */
export function hasSessionHint(): boolean {
  return typeof document !== "undefined" && /(?:^|;\s*)cng_role=/.test(document.cookie);
}
