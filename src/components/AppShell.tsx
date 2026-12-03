import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { logoutAction, switchViewAction } from "@/server/actions/auth";
import { getSessionUser } from "@/server/auth/session";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { NavLinks, type NavItem } from "./NavLinks";
import { NotificationTray } from "./NotificationTray";

export async function AppShell({
  home,
  items,
  badge,
  identity,
  children,
}: {
  home: string;
  items?: NavItem[];
  badge?: string;
  identity?: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = await getTranslations();
  const user = await getSessionUser();
  const canSwitch = user?.accountRole === "HR" && user.profileId;
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-pit-950/85 backdrop-blur">
        <div className="mx-auto flex min-w-0 max-w-6xl flex-col gap-2 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <Link href={home} className="flex min-w-0 items-center gap-2">
              <Logo className="text-base sm:text-lg" />
              {badge && <span className="chip hidden border-sky-400/40 text-sky-300 sm:inline-flex">{badge}</span>}
            </Link>
            <div className="flex items-center gap-2">
              {identity}
              <NotificationTray />
              <LanguageSwitcher />
              {canSwitch && (
                // Admins are also managers: one toggle switches between the HR and the manager (pilot) view.
                <div role="group" aria-label={t("common.viewSwitch")} className="flex overflow-hidden rounded-lg border border-sky-400/40 text-xs font-semibold">
                  {(["hr", "pilot"] as const).map((v) => {
                    const active = (v === "hr") === (user?.role === "HR");
                    return (
                      <form key={v} action={switchViewAction.bind(null, v)}>
                        <button
                          disabled={active}
                          aria-pressed={active}
                          className={`whitespace-nowrap px-2.5 py-1.5 transition ${active ? "bg-sky-400 text-pit-950" : "text-sky-300 hover:bg-sky-400/10"}`}
                        >
                          {v === "hr" ? t("common.viewHr") : t("common.viewPilot")}
                        </button>
                      </form>
                    );
                  })}
                </div>
              )}
              <form action={logoutAction}>
                <button className="whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold text-mute hover:bg-white/10 hover:text-ink">
                  {t("common.signOut")}
                </button>
              </form>
            </div>
          </div>
          {items && items.length > 0 && <NavLinks items={items} />}
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t border-white/5 py-4 text-center text-xs text-mute/70">{t("common.duck")}</footer>
    </div>
  );
}
