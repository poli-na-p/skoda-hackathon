import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "../db";
import { assertCan, type Action, type Role } from "../policy";
import { createToken, verifyToken } from "./token";

import { SESSION_COOKIE } from "./constants";
export { SESSION_COOKIE };

export type SessionUser = {
  id: string;
  username: string;
  role: Role;
  locale: string | null;
  profileId: string | null;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const payload = verifyToken(store.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  const user = await db.user.findUnique({
    where: { id: payload.uid },
    select: { id: true, username: true, role: true, locale: true, profile: { select: { id: true } } },
  });
  if (!user || user.role !== payload.role) return null;
  return { id: user.id, username: user.username, role: user.role, locale: user.locale, profileId: user.profile?.id ?? null };
}

export async function startSession(userId: string, role: Role): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, createToken(userId, role), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.APP_URL?.startsWith("https://") ?? false,
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** For pages: redirect to login or to the user's home if not allowed. */
export async function requirePage(action: Action): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  try {
    assertCan(user.role, action);
  } catch {
    redirect(user.role === "HR" ? "/hr" : "/pit");
  }
  return user;
}

/** For server actions and route handlers: throw 401/403. */
export async function requireAction(action: Action): Promise<SessionUser> {
  const user = await getSessionUser();
  assertCan(user?.role, action);
  return user!;
}

/** Pilot-only helper that also guarantees a profile id. */
export async function requirePilot(action: Action = "progress:self"): Promise<SessionUser & { profileId: string }> {
  const user = await requireAction(action);
  if (!user.profileId) throw new Error("Pilot profile missing");
  return user as SessionUser & { profileId: string };
}
