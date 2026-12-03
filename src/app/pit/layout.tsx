import { getLocale, getTranslations } from "next-intl/server";
import { AppShell } from "@/components/AppShell";
import { requirePage } from "@/server/auth/session";
import { db } from "@/server/db";
import { getGarage } from "@/server/pilot/garage";

export default async function PilotLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePage("progress:self");
  const t = await getTranslations();
  const g = await getGarage(db, user.profileId!, await getLocale());
  // Same stage the car highlights as "next", so the chip and the garage agree.
  const chip = !g.stages.length
    ? t("garage.levelChipStart", { level: g.level })
    : g.current
      ? t("garage.levelChip", { level: g.level, part: t(`pit.parts.${g.current.part}`) })
      : t("garage.levelChipDone", { level: g.level });
  const items = [
    { href: "/pit", label: t("nav.garageHome"), icon: "🏁" },
    { href: "/pit/missions", label: t("garage.route"), icon: "🗺️" },
    { href: "/pit/races", label: t("nav.races"), icon: "🏎️" },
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
          {chip}
        </span>
      </>
    }>
      {children}
    </AppShell>
  );
}
