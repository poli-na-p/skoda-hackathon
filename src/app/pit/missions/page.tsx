import Link from "next/link";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { requirePage } from "@/server/auth/session";
import { getPitData, type ScheduledSlot } from "@/server/pilot/dashboard";

export default async function MissionsPage() {
  const user = await requirePage("progress:self");
  const t = await getTranslations("missions");
  const tp = await getTranslations("pit");
  const format = await getFormatter();
  const d = await getPitData(user.profileId!, await getLocale());
  const weeks = new Map<number, ScheduledSlot[]>();
  for (const s of d.scheduled) weeks.set(s.weekIndex, [...(weeks.get(s.weekIndex) ?? []), s]);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="h1">{t("title")}</h1>
        <p className="mt-1 text-mute">{t("subtitle")}</p>
      </header>
      {weeks.size === 0 && <p className="card text-mute">{t("empty")}</p>}
      {[...weeks.entries()].map(([week, slots]) => {
        const start = slots[0].weekStart;
        const current = start.getTime() === d.currentWeekStart;
        return (
          <section key={week} className={`card ${current ? "border-volt/40" : ""}`}>
            <h2 className="h2 mb-3 flex flex-wrap items-center gap-2">
              {week < 0 ? t("overflow") : t("week", { n: week + 1 })}
              {week >= 0 && <span className="text-sm font-normal text-mute">{t("weekOf", { date: format.dateTime(start, "long") })}</span>}
              {current && <span className="chip border-volt/40 text-volt">{t("current")}</span>}
            </h2>
            <ul className="space-y-2">
              {slots.map((s) => (
                <li key={s.slotKey}>
                  <Link href={`/pit/missions/${s.mission.id}`} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 transition hover:border-volt/50">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm ${s.completed ? "bg-volt text-pit-950" : "bg-white/10"}`} aria-hidden>{s.completed ? "✓" : "○"}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{s.mission.title}</span>
                      <span className="text-xs text-mute">{t(`type.${s.mission.type}`)} · {tp("minutes", { count: s.minutes })} · {s.mission.document.title}</span>
                    </span>
                    <span className={`chip ${s.completed ? "border-volt/40 text-volt" : ""}`}>{s.completed ? tp("done") : tp("open")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
