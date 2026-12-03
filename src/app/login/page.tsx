import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getSessionUser } from "@/server/auth/session";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { CarOutline } from "@/components/CarSvg";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect(user.role === "HR" ? "/hr" : "/pit");
  const t = await getTranslations();
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div className="absolute right-4 top-4"><LanguageSwitcher /></div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[repeating-linear-gradient(90deg,transparent_0,transparent_79px,rgba(255,255,255,0.04)_80px)]" aria-hidden />
      <div className="relative w-full max-w-2xl text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-mute">{t("entry.kicker")}</p>
        <h1 className="display mt-3 text-4xl font-black uppercase text-ink drop-shadow-[0_0_18px_rgba(120,250,174,0.35)] sm:text-6xl">Leader&apos;s Drive</h1>
        <p className="mt-3 text-mute">{t("entry.subtitle")}</p>
        <CarOutline className="mx-auto my-6 w-64 sm:w-80" />
        <LoginForm pilotUser={process.env.APP_PILOT_USER || "pilot"} hrUser={process.env.APP_ADMIN_USER || "admin"} />
      </div>
    </main>
  );
}
