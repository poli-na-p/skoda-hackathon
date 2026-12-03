import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { GarageCar, type Callout, type PartState } from "@/components/CarSvg";
import { CAR_PARTS, type CarPartKey } from "@/lib/progress";
import { requirePage } from "@/server/auth/session";
import { db } from "@/server/db";
import { getGarage } from "@/server/pilot/garage";

export default async function GaragePage() {
  const user = await requirePage("progress:self");
  const t = await getTranslations();
  const g = await getGarage(db, user.profileId!, await getLocale());
  const usedParts = new Set(g.stages.map((s) => s.part));
  const states = Object.fromEntries(
    [...CAR_PARTS, "SPOILER"].map((p) => {
      const key = p as CarPartKey;
      const state: PartState = key === "SPOILER" ? (g.spoiler ? "installed" : "missing") : g.installed.has(key) ? "installed" : g.current?.part === key ? "next" : "missing";
      return [key, usedParts.has(key) || key === "SPOILER" ? state : "missing"];
    }),
  ) as Record<CarPartKey, PartState>;
  const callouts: Callout[] = [];
  if (g.current) callouts.push({ part: g.current.part, tone: "next", title: `${t(`pit.parts.${g.current.part}`)} · ${t("garage.nextPart")}`, subtitle: `„${g.current.title}“ ${g.current.done}/${g.current.total}` });
  callouts.push({ part: "SPOILER", tone: g.spoiler ? "installed" : "bonus", title: `${t("pit.parts.SPOILER")} · ${t("garage.bonus")}`, subtitle: t("garage.optionalMission") });
  const partsTotal = Math.min(CAR_PARTS.length, g.stages.length) || CAR_PARTS.length;
  const fuelPct = g.current && g.current.xpTotal ? g.current.xpDone / g.current.xpTotal : 1;
  const stagesDone = g.stages.filter((s) => s.complete).length;

  const menu = [
    { href: "/pit/garage", label: t("garage.customize"), sub: t("garage.customizeSub") },
    { href: "/pit/missions", label: t("garage.route"), sub: t("garage.routeSub", { done: stagesDone, total: g.stages.length }) },
    { href: "/pit/stk", label: t("garage.stk"), sub: t("garage.stkSub"), accent: true },
    { href: "/pit/skopilot", label: t("garage.skopilot"), sub: t("garage.skopilotSub") },
  ];

  return (
    <div className="card overflow-hidden p-0">
      <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0">
          <GarageCar states={states} callouts={callouts} className="w-full" />
          {g.model && <p className="text-center text-xs text-mute">{t("garage.model", { name: g.model.name, year: g.model.year })}</p>}
        </div>
        <nav className="flex flex-col gap-2.5" aria-label={t("nav.garageHome")}>
          {g.next ? (
            <Link href={`/pit/missions/${g.next.mission.id}`} className="rounded-2xl bg-volt p-4 text-pit-950 shadow-[0_0_30px_rgba(120,250,174,0.35)] transition hover:bg-volt-dim">
              <span className="display block text-lg font-bold uppercase">▶ {t("garage.continue")}</span>
              <span className="mt-1 block text-xs font-medium">{t("garage.continueSub", { level: g.level, topic: g.current!.title, n: g.nextIndex, total: g.current!.total })}</span>
            </Link>
          ) : (
            <div className="rounded-2xl bg-volt p-4 text-pit-950">
              <span className="display block text-lg font-bold uppercase">{t("garage.allDone")}</span>
              <span className="mt-1 block text-xs font-medium">{t("garage.allDoneSub")}</span>
            </div>
          )}
          {menu.map((m) => (
            <Link key={m.href} href={m.href} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-pit-950/50 px-4 py-3 transition hover:border-volt/50">
              <span className="display text-sm font-semibold uppercase">{m.label}</span>
              <span className={`text-right text-xs ${m.accent ? "font-semibold text-amber-300" : "text-mute"}`}>{m.sub}</span>
            </Link>
          ))}
        </nav>
      </div>
      <dl className="grid grid-cols-2 gap-4 border-t border-white/10 bg-pit-950/40 p-4 sm:grid-cols-4 sm:p-6">
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-[10px] uppercase tracking-widest text-mute">{t("garage.fuel", { level: g.level + 1 })}</dt>
          <dd className="mt-1.5">
            <div className="flex gap-1" role="progressbar" aria-valuenow={Math.round(fuelPct * 100)} aria-valuemax={100}>
              {Array.from({ length: 10 }, (_, i) => <span key={i} className={`h-2.5 flex-1 rounded-sm ${i < Math.round(fuelPct * 10) ? "bg-volt" : "bg-white/10"}`} />)}
            </div>
            <span className="display mt-1 block text-xs">{t("garage.fuelValue", { current: g.current?.xpDone ?? 0, total: g.current?.xpTotal ?? 0 })}</span>
          </dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-widest text-mute">{t("garage.km")}</dt>
          <dd className="display mt-1 text-2xl font-bold">{g.km.toLocaleString(await getLocale() === "cs" ? "cs-CZ" : "en-GB")} <span className="text-xs font-normal text-mute">{t("garage.kmUnit")}</span></dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-widest text-mute">{t("garage.parts")}</dt>
          <dd className="display mt-1 text-2xl font-bold">{g.installed.size} <span className="text-xs font-normal text-mute">/ {partsTotal}</span></dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-widest text-mute">{t("garage.onRoad")}</dt>
          <dd className="display mt-1 text-2xl font-bold text-amber-300">{g.activeDays} <span className="text-xs font-normal text-mute">{t("garage.activeDays")}</span></dd>
        </div>
      </dl>
    </div>
  );
}
