import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect(user.role === "HR" ? "/hr" : "/pit");
  const t = await getTranslations();
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-between">
          <Logo className="text-xl text-volt" />
          <LanguageSwitcher />
        </div>
        <div className="card">
          <h1 className="h1 mb-1">{t("login.title")}</h1>
          <p className="mb-6 text-sm text-mute">{t("login.subtitle")}</p>
          <LoginForm />
          {process.env.AUTH_PROVIDER !== "entra" && <p className="mt-4 text-xs text-mute/80">{t("login.devHint")}</p>}
        </div>
      </div>
    </main>
  );
}
