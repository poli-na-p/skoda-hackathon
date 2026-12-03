"use server";

import { redirect } from "next/navigation";
import { db } from "../db";
import { activeProvider } from "../auth/providers";
import { cookies } from "next/headers";
import { endSession, getSessionUser, startSession } from "../auth/session";
import { MODE_COOKIE } from "../auth/constants";

export async function loginAction(_prev: { error?: string } | undefined, form: FormData) {
  const username = String(form.get("username") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const provider = activeProvider();
  const userId = provider.authenticate ? await provider.authenticate(username, password) : null;
  if (!userId) return { error: "login.error" };
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } });
  await startSession(userId, user.role);
  (await cookies()).delete(MODE_COOKIE); // admins start in the HR view
  redirect(user.role === "HR" ? "/hr" : "/pit");
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}

/** Admins switch between the HR view and their own pilot view. */
export async function switchViewAction(mode: "pilot" | "hr") {
  const user = await getSessionUser();
  if (!user || user.accountRole !== "HR") redirect("/login");
  (await cookies()).set(MODE_COOKIE, mode, { httpOnly: true, sameSite: "lax", path: "/" });
  redirect(mode === "pilot" ? "/pit" : "/hr");
}
