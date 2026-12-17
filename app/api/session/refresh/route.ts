import { NextResponse, type NextRequest } from "next/server";
import {
  REFRESH_COOKIE,
  cachedAccess,
  callApi,
  clearSessionCookies,
  jsonError,
  readJson,
  rejectForeign,
  relayError,
  setAccessCookie,
  setSessionCookies,
} from "@/lib/server/session";

export async function POST(req: NextRequest) {
  const foreign = rejectForeign(req);
  if (foreign) return foreign;

  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    const res = jsonError(401, "Not signed in");
    clearSessionCookies(res);
    return res;
  }

  // A page load (or a second tab) reuses the current access token while it has time left, so the API's
  // refresh endpoint is only used to rotate. `force` skips this after the API has rejected the token.
  const force = (await readJson(req))?.force === true;
  const cached = force ? null : cachedAccess(req);
  if (cached) {
    const res = NextResponse.json({ success: true, message: "Session restored", data: { access_token: cached.token, expires_in: cached.expiresIn } });
    res.headers.set("Cache-Control", "no-store");
    return res;
  }

  const up = await callApi(req, "/auth/refresh", { refresh_token: refreshToken });
  if (up.status !== 200 || !up.json?.success) {
    const res = relayError(up);
    // A rejected token is dead (expired, revoked, or reused): drop the session so the user signs in again.
    // Keep it on transient failures (rate limit, API down) so a retry can still succeed.
    if (up.status === 401 || up.status === 403) clearSessionCookies(res);
    return res;
  }

  const tokens = up.json.data as { access_token: string; expires_in: number; refresh_token: string; refresh_expires_in: number };
  const res = NextResponse.json({
    success: true,
    message: "Token refreshed",
    data: { access_token: tokens.access_token, expires_in: tokens.expires_in },
  });
  // Rotate: the old refresh token is now spent. The role hint is left as is.
  setSessionCookies(res, tokens.refresh_token, tokens.refresh_expires_in);
  setAccessCookie(res, tokens.access_token, tokens.expires_in);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
