import { NextResponse, type NextRequest } from "next/server";
import { actionForPath, can, effectiveRole } from "./server/policy";
import { verifyToken } from "./server/auth/token";
import { MODE_COOKIE, SESSION_COOKIE } from "./server/auth/constants";

/**
 * Second authorization layer for the API: every /api path listed in the
 * policy table is checked against the role signed into the session token.
 * Route handlers check again with the database user (first layer).
 */
export function middleware(req: NextRequest) {
  const action = actionForPath(req.nextUrl.pathname);
  if (!action) return NextResponse.next();
  const session = verifyToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  if (!can(effectiveRole(session.role, req.cookies.get(MODE_COOKIE)?.value), action)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return NextResponse.next();
}

export const config = { matcher: ["/api/:path*"], runtime: "nodejs" };
