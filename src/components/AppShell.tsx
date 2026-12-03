import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { logoutAction } from "@/server/actions/auth";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { NavLinks, type NavItem } from "./NavLinks";

export async function AppShell({
  home,
  items,
  badge,
  right,
  children,
}: {
  home: string;
  items: NavItem[];
  badge?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = await getTranslations("common");
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-pit-950/85 backdrop-blur">
        <div className="mx-auto flex min-w-0 max-w-6xl flex-col gap-2 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <Link href={home} className="flex items-center gap-2 text-volt">
              <Logo className="text-lg" />
              {badge && <span className="chip border-volt/40 text-volt">{badge}</span>}
            </Link>
            <div className="flex items-center gap-2">
              {right}
              <LanguageSwitcher />
              <form action={logoutAction}>
                <button className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-mute hover:bg-white/10 hover:text-ink">{t("signOut")}</button>
              </form>
            </div>
          </div>
          <NavLinks items={items} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t border-white/5 py-4 text-center text-xs text-mute/70">{t("tagline")}</footer>
    </div>
  );
}
