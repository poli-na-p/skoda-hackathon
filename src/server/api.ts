import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser, type SessionUser } from "./auth/session";
import { assertCan, ForbiddenError, UnauthenticatedError, type Action } from "./policy";

type Ctx<P> = { params: Promise<P> };

/**
 * Wraps a route handler with authentication and the policy check.
 * Every /api route that touches user or content data must use this.
 */
export function apiRoute<P = Record<string, string>>(
  action: Action,
  handler: (req: NextRequest, user: SessionUser, ctx: Ctx<P>) => Promise<Response | unknown>,
) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      const user = await getSessionUser();
      assertCan(user?.role, action);
      const result = await handler(req, user!, ctx);
      return result instanceof Response ? result : NextResponse.json(result);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export function errorResponse(err: unknown): Response {
  if (err instanceof UnauthenticatedError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  if (err instanceof ForbiddenError) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (err && typeof err === "object" && "issues" in err) return NextResponse.json({ error: "invalid", issues: (err as { issues: unknown }).issues }, { status: 400 });
  console.error(err);
  return NextResponse.json({ error: "server_error" }, { status: 500 });
}
