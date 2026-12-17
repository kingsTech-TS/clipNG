"use client";

import { refreshAccessToken } from "@/lib/auth/session-client";
import { getAuthState, tokenIsFresh } from "@/lib/auth/token-store";
import { ApiError } from "./errors";

/**
 * Browser → API client (implement.md §4.2). Calls go straight to the API on its own domain with a
 * Bearer token and no cookies; the envelope is unwrapped here so components only see `data`.
 */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");

type Query = Record<string, string | number | boolean | null | undefined | string[]>;

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Query;
  /** Send without a Bearer token (public endpoints). */
  anonymous?: boolean;
  /** For money-moving POSTs: reuse the same key when retrying the same user intent. */
  idempotencyKey?: string;
  /** For high-risk admin actions. */
  confirmPassword?: string;
  signal?: AbortSignal;
}

export function buildQuery(query?: Query): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else params.set(key, String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

async function send(path: string, opts: RequestOptions, token: string | null): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey;
  if (opts.confirmPassword) headers["X-Confirm-Password"] = opts.confirmPassword;
  try {
    return await fetch(`${API_URL}${path}${buildQuery(opts.query)}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      credentials: "omit",
      cache: "no-store",
      signal: opts.signal,
    });
  } catch (err) {
    if ((err as Error)?.name === "AbortError") throw err;
    throw new ApiError(0, "Network error");
  }
}

async function toError(res: Response): Promise<ApiError> {
  const json = await res.json().catch(() => null);
  const retry = Number(res.headers.get("retry-after")) || null;
  return new ApiError(res.status, json?.message ?? res.statusText ?? "Request failed", json?.errors ?? [], json?.request_id ?? res.headers.get("x-request-id"), retry);
}

export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  let token: string | null = null;
  if (!opts.anonymous) {
    token = tokenIsFresh() ? getAuthState().accessToken : await refreshAccessToken();
  }
  let res = await send(path, opts, token);
  if (res.status === 401 && !opts.anonymous) {
    // The token may have been revoked or expired mid-flight: refresh once and retry once.
    token = await refreshAccessToken(true);
    if (token) res = await send(path, opts, token);
  }
  if (!res.ok) throw await toError(res);
  const json = await res.json().catch(() => null);
  if (!json || json.success === false) throw new ApiError(res.status, json?.message ?? "Unexpected response");
  return json.data as T;
}

export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}
