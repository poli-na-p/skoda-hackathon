import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { requirePage } from "@/server/auth/session";
import { db } from "@/server/db";
import { getGarage } from "@/server/pilot/garage";

export default async function RouteMapPage() {
  const user = await requirePage("progress:self");
  const t = await getTranslations();
  const g = await getGarage(db, user.profileId!, await getLocale());
  return (
    <div className="space-y-5">
      <header>
        <h1 className="h1">{t("missions.title")}</h1>
        <p className="mt-1 text-mute">{t("missions.subtitle")}</p>
      </header>
      {g.stages.length === 0 && <p className="card text-mute">{t("missions.empty")}</p>}
      {g.stages.map((s) => (
        <section key={s.groupKey} className={`card ${g.current?.groupKey === s.groupKey ? "border-amber-400/50" : s.complete ? "border-volt/40" : ""}`}>
          <h2 className="h2 mb-3 flex flex-wrap items-center gap-2">
            <span className="display text-xs uppercase text-mute">{t("missions.stage", { level: s.index + 1 })}</span>
            {s.title}
            <span className={`chip ${s.complete ? "border-volt/40 text-volt" : ""}`}>{t(`pit.parts.${s.part}`)} · {s.done}/{s.total}</span>
          </h2>
          <ul className="space-y-2">
            {s.slots.map((slot) => {
              const v = g.bySlot.get(slot.slotKey)!;
              return (
                <li key={slot.slotKey}>
                  <Link href={`/pit/missions/${v.mission.id}`} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 transition hover:border-volt/50">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm ${slot.completed ? "bg-volt text-pit-950" : "bg-white/10"}`} aria-hidden>{slot.completed ? "✓" : "○"}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{v.mission.title}</span>
                      <span className="text-xs text-mute">{t(`missions.type.${v.mission.type}`)} · {t("pit.minutes", { count: v.minutes })} · +{v.mission.xp} XP</span>
                    </span>
                    <span className={`chip ${slot.completed ? "border-volt/40 text-volt" : ""}`}>{slot.completed ? t("pit.done") : t("pit.open")}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {g.side.length > 0 && (
        <section className="card">
          <h2 className="h2 mb-3">{t("missions.sideQuests")}</h2>
          <ul className="space-y-2">
            {g.side.map((v) => (
              <li key={v.slotKey}>
                <Link href={`/pit/missions/${v.mission.id}`} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 hover:border-volt/50">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{v.mission.title}</span>
                    <span className="text-xs text-mute">{t(`missions.type.${v.mission.type}`)} · +{v.mission.xp} XP</span>
                  </span>
                  <span className={`chip ${v.completed ? "border-volt/40 text-volt" : ""}`}>{v.completed ? t("pit.done") : t("pit.open")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
