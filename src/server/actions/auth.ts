"use server";

import { redirect } from "next/navigation";
import { db } from "../db";
import { activeProvider } from "../auth/providers";
import { endSession, startSession } from "../auth/session";

export async function loginAction(_prev: { error?: string } | undefined, form: FormData) {
  const username = String(form.get("username") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const provider = activeProvider();
  const userId = provider.authenticate ? await provider.authenticate(username, password) : null;
  if (!userId) return { error: "login.error" };
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } });
  await startSession(userId, user.role);
  redirect(user.role === "HR" ? "/hr" : "/pit");
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}
