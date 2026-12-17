import { NextResponse, type NextRequest } from "next/server";
import { callApi, jsonError, readJson, rejectForeign, relayError, setAccessCookie, setSessionCookies, str } from "@/lib/server/session";

export async function POST(req: NextRequest) {
  const foreign = rejectForeign(req);
  if (foreign) return foreign;
  const body = await readJson(req);
  const email = str(body?.email, 320);
  const password = str(body?.password, 128);
  if (!email || !password) return jsonError(422, "Enter your email and password");

  // Only these two fields are forwarded; nothing else from the browser reaches the API here.
  const up = await callApi(req, "/auth/login", { email, password });
  if (up.status !== 200 || !up.json?.success) return relayError(up);

  const data = up.json.data as {
    user: { role: string };
    tokens: { access_token: string; expires_in: number; refresh_token: string; refresh_expires_in: number };
  };
  const res = NextResponse.json({
    success: true,
    message: up.json.message ?? "Login successful",
    data: { user: data.user, access_token: data.tokens.access_token, expires_in: data.tokens.expires_in },
  });
  setSessionCookies(res, data.tokens.refresh_token, data.tokens.refresh_expires_in, data.user.role);
  setAccessCookie(res, data.tokens.access_token, data.tokens.expires_in);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
