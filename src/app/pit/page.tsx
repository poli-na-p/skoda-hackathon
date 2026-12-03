import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { CarSvg } from "@/components/CarSvg";
import { CAR_PARTS } from "@/lib/progress";
import { requirePage } from "@/server/auth/session";
import { getPitData } from "@/server/pilot/dashboard";

export default async function PitWall() {
  const user = await requirePage("progress:self");
  const t = await getTranslations();
  const d = await getPitData(user.profileId!, await getLocale());
  const name = d.profile.preferredName || t("pit.defaultName");
  return (
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <section className="card lg:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="h1">{t("pit.greeting", { name })}</h1>
            {d.model && <p className="mt-1 text-sm text-mute">{t("pit.model", { name: d.model.name, year: d.model.year })}</p>}
          </div>
          <div className="min-w-[220px] flex-1 sm:max-w-xs">
            <div className="flex items-baseline justify-between">
              <span className="text-lg font-bold text-volt">{t("pit.level", { level: d.level })}</span>
              <span className="chip">{t("pit.partsCurrency", { count: d.profile.parts })}</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={d.xp.current} aria-valuemax={d.xp.needed}>
              <div className="h-full rounded-full bg-volt" style={{ width: `${(d.xp.current / d.xp.needed) * 100}%` }} />
            </div>
            <p className="mt-1 text-xs text-mute">{t("pit.xp", d.xp)}</p>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="flex items-center justify-between">
          <h2 className="h2">{t("pit.car")}</h2>
          <span className="text-sm text-mute">{t("pit.partsDone", { done: d.done, total: d.total })}</span>
        </div>
        <CarSvg fill={d.car.fill} className="mx-auto my-3 w-full max-w-md" />
        <div className="flex gap-1" aria-label={t("pit.carProgress", { pct: d.car.pct })}>
          {CAR_PARTS.map((p, i) => (
            <div key={p} className="min-w-0 flex-1">
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-volt transition-all" style={{ width: `${d.car.fill[i] * 100}%` }} />
              </div>
              <p className={`mt-1 truncate text-center text-[10px] sm:text-xs ${d.car.fill[i] > 0 ? "text-ink" : "text-mute/70"}`}>{t(`pit.parts.${p}`)}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm font-medium text-volt">{d.car.complete ? t("pit.carComplete") : t("pit.carProgress", { pct: d.car.pct })}</p>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="h2">{t("pit.nextUp")}</h2>
        {d.next ? (
          <>
            <p className="text-mute">{t("pit.nextUpText", { title: d.next.mission.title, part: t(`pit.parts.${d.nextPart}`), minutes: d.next.minutes })}</p>
            <Link href={`/pit/missions/${d.next.mission.id}`} className="btn-primary self-start">{t("pit.start")} →</Link>
          </>
        ) : (
          <p className="text-mute">{t("pit.allDone")}</p>
        )}
      </section>

      <section className="card lg:col-span-2">
        <h2 className="h2 mb-3">{t("pit.thisWeek")}</h2>
        {d.thisWeek.length === 0 ? (
          <p className="text-mute">{t("pit.thisWeekEmpty")}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {d.thisWeek.map((s) => (
              <li key={s.slotKey} className="min-w-0">
                <Link href={`/pit/missions/${s.mission.id}`} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 transition hover:border-volt/50">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm ${s.completed ? "bg-volt text-pit-950" : "bg-white/10"}`} aria-hidden>{s.completed ? "✓" : "▶"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{s.mission.title}</span>
                    <span className="text-xs text-mute">
                      {t(`missions.type.${s.mission.type}`)} · {t("pit.minutes", { count: s.minutes })} · {t("pit.xpReward", { xp: s.mission.xp })}
                      {s.weekStart.getTime() < d.currentWeekStart && !s.completed && ` · ${t("pit.carriedOver")}`}
                    </span>
                  </span>
                  <span className={`chip ${s.completed ? "border-volt/40 text-volt" : ""}`}>{s.completed ? t("pit.done") : t("pit.open")}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-center text-xs text-mute/70 lg:col-span-2">{t("common.duck")}</p>
    </div>
  );
}
