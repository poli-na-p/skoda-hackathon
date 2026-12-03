import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { GarageCar, type Callout, type PartState } from "@/components/CarSvg";
import { CAR_PARTS, type CarPartKey } from "@/lib/progress";
import { requirePage } from "@/server/auth/session";
import { db } from "@/server/db";
import { getGarage } from "@/server/pilot/garage";
import { setExperienceAction } from "@/server/actions/pilot";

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
  if (g.current) callouts.push({ part: g.current.part, tone: "next", title: `${t(`pit.parts.${g.current.part}`)} · ${t("garage.nextPart")}`, subtitle: `${g.current.title} · ${g.current.done}/${g.current.total}` });
  callouts.push({ part: "SPOILER", tone: g.spoiler ? "installed" : "bonus", title: `${t("pit.parts.SPOILER")} · ${t("garage.bonus")}`, subtitle: t("garage.optionalMission") });
  const partsTotal = Math.min(CAR_PARTS.length, g.stages.length) || CAR_PARTS.length;
  const stagesDone = g.stages.filter((s) => s.complete).length;

  const menu = [
    { href: "/pit/tuning", label: t("garage.tuning"), sub: t("garage.tuningSub") },
    { href: "/pit/missions", label: t("garage.route"), sub: t("garage.routeSub", { done: stagesDone, total: g.stages.length }) },
    { href: "/pit/skopilot", label: t("garage.skopilot"), sub: t("garage.skopilotSub") },
    { href: "/pit/races", label: t("garage.races"), sub: t("garage.racesSub") },
  ];

  const welcome = !g.profile.setupDone && (
    <section className="card mb-5 border-volt/40" aria-labelledby="welcome-title">
      <h2 id="welcome-title" className="h2">{t("welcome.title")}</h2>
      <p className="mt-1 text-mute">{t("welcome.question")}</p>
      <form action={setExperienceAction} className="mt-4 grid gap-3 sm:grid-cols-2">
        <button name="experience" value="first" className="rounded-2xl border border-white/10 bg-pit-950/50 p-4 text-left transition hover:border-volt/60">
          <span className="display block font-bold uppercase">🌱 {t("welcome.first")}</span>
          <span className="mt-1 block text-xs text-mute">{t("welcome.firstSub")}</span>
        </button>
        <button name="experience" value="experienced" className="rounded-2xl border border-white/10 bg-pit-950/50 p-4 text-left transition hover:border-volt/60">
          <span className="display block font-bold uppercase">🏎️ {t("welcome.experienced")}</span>
          <span className="mt-1 block text-xs text-mute">{t("welcome.experiencedSub")}</span>
        </button>
      </form>
    </section>
  );
  return (
    <>
    {welcome}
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
              <span className="text-right text-xs text-mute">{m.sub}</span>
            </Link>
          ))}
        </nav>
      </div>
      <dl className="grid grid-cols-2 gap-4 border-t border-white/10 bg-pit-950/40 p-4 sm:grid-cols-4 sm:p-6">
        <div>
          <dt className="text-[10px] uppercase tracking-widest text-mute">{t("garage.level")}</dt>
          <dd className="display mt-1 text-2xl font-bold text-volt">{g.level} <span className="text-xs font-normal text-mute">{t("garage.levelOf", { total: g.stages.length })}</span></dd>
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
    </>
  );
}
