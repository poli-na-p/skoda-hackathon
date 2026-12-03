import { getLocale, getTranslations } from "next-intl/server";
import { AppShell } from "@/components/AppShell";
import { requirePage } from "@/server/auth/session";
import { db } from "@/server/db";
import { getGarage } from "@/server/pilot/garage";

export default async function PilotLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePage("progress:self");
  const t = await getTranslations();
  const g = await getGarage(db, user.profileId!, await getLocale());
  const lastInstalled = [...g.stages].reverse().find((s) => s.complete);
  const items = [
    { href: "/pit", label: t("nav.garageHome"), icon: "🏁" },
    { href: "/pit/missions", label: t("garage.route"), icon: "🗺️" },
    { href: "/pit/profile", label: t("nav.profile"), icon: "🪖" },
  ];
  const identity = (
    <div className="hidden text-right leading-tight md:block">
      <p className="text-[10px] uppercase tracking-widest text-mute">{t("garage.pilot")}</p>
      <p className="text-sm font-semibold">{g.profile.preferredName || t("pit.defaultName")}</p>
    </div>
  );
  return (
    <AppShell home="/pit" items={items} identity={
      <>
        {identity}
        <span className="chip hidden border-volt/50 text-volt sm:inline-flex">
          {lastInstalled ? t("garage.levelChip", { level: g.level, part: t(`pit.parts.${lastInstalled.part}`) }) : t("garage.levelChipStart", { level: g.level })}
        </span>
      </>
    }>
      {children}
    </AppShell>
  );
}
