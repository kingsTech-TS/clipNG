import { NextResponse, type NextRequest } from "next/server";
import { callApi, clearSessionCookies, jsonError, rejectForeign, relayError } from "@/lib/server/session";

export async function POST(req: NextRequest) {
  const foreign = rejectForeign(req);
  if (foreign) return foreign;

  const authorization = req.headers.get("authorization");
  if (!authorization) return jsonError(401, "Not signed in");
  const up = await callApi(req, "/auth/logout-all", {}, authorization);
  if (up.status !== 200) return relayError(up);

  const res = NextResponse.json({ success: true, message: "Logged out from all devices", data: null });
  clearSessionCookies(res);
  return res;
}
