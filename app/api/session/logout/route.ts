import { NextResponse, type NextRequest } from "next/server";
import { REFRESH_COOKIE, callApi, clearSessionCookies, rejectForeign } from "@/lib/server/session";

export async function POST(req: NextRequest) {
  const foreign = rejectForeign(req);
  if (foreign) return foreign;

  const authorization = req.headers.get("authorization");
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  // Revoke server-side when we can; the local session is cleared either way.
  if (authorization) {
    await callApi(req, "/auth/logout", refreshToken ? { refresh_token: refreshToken } : {}, authorization);
  }
  const res = NextResponse.json({ success: true, message: "Logged out", data: null });
  clearSessionCookies(res);
  return res;
}
