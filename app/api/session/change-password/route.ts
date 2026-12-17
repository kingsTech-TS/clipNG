import { NextResponse, type NextRequest } from "next/server";
import { callApi, jsonError, readJson, rejectForeign, relayError, setAccessCookie, setSessionCookies, str } from "@/lib/server/session";

/** Changing the password invalidates every session and issues new tokens, so it goes through here. */
export async function POST(req: NextRequest) {
  const foreign = rejectForeign(req);
  if (foreign) return foreign;

  const authorization = req.headers.get("authorization");
  if (!authorization) return jsonError(401, "Not signed in");
  const body = await readJson(req);
  const payload = {
    current_password: str(body?.current_password, 128),
    new_password: str(body?.new_password, 128),
    confirm_password: str(body?.confirm_password, 128),
  };
  if (!payload.current_password || !payload.new_password || !payload.confirm_password) {
    return jsonError(422, "Fill in all three password fields");
  }

  const up = await callApi(req, "/auth/change-password", payload, authorization);
  if (up.status !== 200 || !up.json?.success) return relayError(up);

  const tokens = up.json.data as { access_token: string; expires_in: number; refresh_token: string; refresh_expires_in: number };
  const res = NextResponse.json({
    success: true,
    message: up.json.message ?? "Password changed",
    data: { access_token: tokens.access_token, expires_in: tokens.expires_in },
  });
  setSessionCookies(res, tokens.refresh_token, tokens.refresh_expires_in);
  setAccessCookie(res, tokens.access_token, tokens.expires_in);
  return res;
}
