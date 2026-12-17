import { NextResponse, type NextRequest } from "next/server";

/**
 * Routing only (implement.md §4.4). Reads the non-secret `cng_role` hint to send anonymous visitors
 * to /login and each role to its own area. The API checks every request; this just avoids flashes.
 */

const HOME: Record<string, string> = {
  creator: "/creator",
  advertiser: "/advertiser",
  admin: "/admin",
  super_admin: "/admin",
};

const AREA_ROLES: [string, string[]][] = [
  ["/creator", ["creator"]],
  ["/advertiser", ["advertiser"]],
  ["/admin", ["admin", "super_admin"]],
  ["/wallet", ["creator", "advertiser"]],
  ["/settings", ["creator", "advertiser", "admin", "super_admin"]],
  ["/notifications", ["creator", "advertiser", "admin", "super_admin"]],
];

const AUTH_PAGES = ["/login", "/signup"];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const role = request.cookies.get("cng_role")?.value;
  const home = role ? HOME[role] : undefined;

  if (AUTH_PAGES.some((p) => pathname === p)) {
    return home ? NextResponse.redirect(new URL(home, request.url)) : NextResponse.next();
  }

  const area = AREA_ROLES.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  if (!area) return NextResponse.next();

  if (!home) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  if (!area[1].includes(role!)) {
    return NextResponse.redirect(new URL(home, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/signup",
    "/creator/:path*",
    "/advertiser/:path*",
    "/admin/:path*",
    "/wallet/:path*",
    "/settings/:path*",
    "/notifications/:path*",
  ],
};
