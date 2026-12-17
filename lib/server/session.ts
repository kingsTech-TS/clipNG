import { NextResponse, type NextRequest } from "next/server";

/**
 * Server side of the session layer (implement.md §4.3). Only the Next server ever sees the refresh
 * token: it stores it in an HttpOnly cookie on the frontend's domain and presents it to the API in
 * the request body. Never import this module from client code.
 */

export const REFRESH_COOKIE = "cng_rt";
export const ROLE_COOKIE = "cng_role";
/**
 * The current short-lived access token, kept HttpOnly next to the refresh token so a full page load
 * can restore the session without spending an API refresh (the API rate-limits /auth/refresh with
 * login, per IP). Same protection as the refresh token: HttpOnly, SameSite=Strict, Path=/api/session.
 */
export const ACCESS_COOKIE = "cng_at";
/** Reuse a cached access token only while it has at least this long to live. */
const REUSE_MIN_SECONDS = 120;
const COOKIE_PATH = "/api/session";

const API_BASE = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");
const BFF_SECRET = process.env.BFF_SHARED_SECRET ?? "";
const CLIENT_IP_HEADER = (process.env.CLIENT_IP_HEADER || "x-forwarded-for").toLowerCase();
const secure = process.env.NODE_ENV === "production";

export function jsonError(status: number, message: string, extra: Record<string, unknown> = {}): NextResponse {
  return NextResponse.json({ success: false, message, errors: [], ...extra }, { status });
}

/**
 * CSRF defence for state-changing session routes: POST only (enforced by exporting only POST),
 * same-origin `Origin`, and a custom header that cross-site forms cannot send.
 */
export function rejectForeign(req: NextRequest): NextResponse | null {
  if (req.headers.get("x-requested-with") !== "clipng") return jsonError(403, "Forbidden");
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host) return jsonError(403, "Forbidden");
  try {
    if (new URL(origin).host !== host) return jsonError(403, "Forbidden");
  } catch {
    return jsonError(403, "Forbidden");
  }
  return null;
}

function visitorIp(req: NextRequest): string | null {
  const raw = req.headers.get(CLIENT_IP_HEADER);
  return raw ? raw.split(",")[0].trim() || null : null;
}

export interface Upstream {
  status: number;
  json: { success?: boolean; message?: string; data?: unknown; errors?: unknown[]; request_id?: string } | null;
  retryAfter: string | null;
}

/** Call the API on the visitor's behalf, forwarding their IP (when configured) and User-Agent. */
export async function callApi(
  req: NextRequest,
  path: string,
  body: unknown,
  authorization?: string | null,
): Promise<Upstream> {
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  const ua = req.headers.get("user-agent");
  if (ua) headers["User-Agent"] = ua.slice(0, 400);
  if (authorization) headers.Authorization = authorization;
  const ip = visitorIp(req);
  if (BFF_SECRET && ip) {
    headers["X-BFF-Auth"] = BFF_SECRET;
    headers["X-BFF-Client-IP"] = ip;
  }
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body ?? {}),
      cache: "no-store",
    });
    return { status: res.status, json: await res.json().catch(() => null), retryAfter: res.headers.get("retry-after") };
  } catch {
    return { status: 503, json: { success: false, message: "The clipNG API is unreachable. Please try again shortly." }, retryAfter: null };
  }
}

/** Pass an API error through unchanged (message, field errors, request id, Retry-After). */
export function relayError(up: Upstream): NextResponse {
  const res = NextResponse.json(up.json ?? { success: false, message: "Request failed", errors: [] }, { status: up.status });
  if (up.retryAfter) res.headers.set("Retry-After", up.retryAfter);
  return res;
}

export function setSessionCookies(res: NextResponse, refreshToken: string, maxAge: number, role?: string): void {
  res.cookies.set(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure,
    sameSite: "strict",
    path: COOKIE_PATH,
    maxAge,
  });
  if (role) {
    // Routing hint only (proxy.ts). Holds no secret; the API is the real access check.
    res.cookies.set(ROLE_COOKIE, role, { httpOnly: false, secure, sameSite: "lax", path: "/", maxAge });
  }
}

export function setAccessCookie(res: NextResponse, accessToken: string, expiresIn: number): void {
  res.cookies.set(ACCESS_COOKIE, accessToken, { httpOnly: true, secure, sameSite: "strict", path: COOKIE_PATH, maxAge: Math.max(0, Math.floor(expiresIn)) });
}

/**
 * The cached access token and its remaining lifetime, if it still has a while to live. Only the
 * `exp` claim is read: the cookie is HttpOnly and set by us, and the API verifies the signature on use.
 */
export function cachedAccess(req: NextRequest): { token: string; expiresIn: number } | null {
  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  if (!token) return null;
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const { exp } = JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as { exp?: number };
    const left = typeof exp === "number" ? exp - Math.floor(Date.now() / 1000) : 0;
    return left >= REUSE_MIN_SECONDS ? { token, expiresIn: left } : null;
  } catch {
    return null;
  }
}

export function clearSessionCookies(res: NextResponse): void {
  res.cookies.set(ACCESS_COOKIE, "", { httpOnly: true, secure, sameSite: "strict", path: COOKIE_PATH, maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, "", { httpOnly: true, secure, sameSite: "strict", path: COOKIE_PATH, maxAge: 0 });
  res.cookies.set(ROLE_COOKIE, "", { secure, sameSite: "lax", path: "/", maxAge: 0 });
}

export async function readJson(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const str = (v: unknown, max = 256): string | null => (typeof v === "string" && v.length <= max ? v : null);
