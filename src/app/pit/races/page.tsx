import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { SkodaCar, modelInfo } from "@/components/SkodaCar";
import { requirePage } from "@/server/auth/session";
import { db } from "@/server/db";
import { DAILY_REWARDED_RACES, leaderboard, LOSS_XP, PENALTY_MS, RACE_QUESTIONS, WIN_XP } from "@/server/races/service";

/** Anonymous leaderboard and the start of a ghost race. */
export default async function RacesPage() {
  const user = await requirePage("progress:self");
  const t = await getTranslations("races");
  const locale = await getLocale();
  const profile = await db.pilotProfile.findUniqueOrThrow({ where: { id: user.profileId! }, select: { publicPilotId: true, id: true } });
  const rows = await leaderboard(db, profile.publicPilotId);
  const recent = await db.raceResult.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "desc" }, take: 5 });
  const fmt = (n: number) => n.toLocaleString(locale === "cs" ? "cs-CZ" : "en-GB");
  const sec = (ms: number | null) => (ms == null ? "–" : `${(ms / 1000).toFixed(1)} s`);

  return (
    <div className="space-y-5">
      <header className="card flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="h1">{t("title")}</h1>
          <p className="mt-1 text-mute">{t("intro", { n: RACE_QUESTIONS, penalty: PENALTY_MS / 1000 })}</p>
          <p className="mt-1 text-xs text-mute">{t("rewards", { win: WIN_XP, loss: LOSS_XP, cap: DAILY_REWARDED_RACES })}</p>
        </div>
        <Link href="/pit/races/run" className="rounded-2xl bg-volt px-6 py-4 text-pit-950 shadow-[0_0_30px_rgba(120,250,174,0.35)] transition hover:bg-volt-dim">
          <span className="display block text-lg font-bold uppercase">🏁 {t("start")}</span>
        </Link>
      </header>

      {recent.length > 0 && (
        <p className="text-sm text-mute">
          {t("recent")}: {recent.map((r) => (r.won ? "🏆" : "💨")).join(" ")}
        </p>
      )}

      <section className="card overflow-x-auto p-0" aria-labelledby="lb-title">
        <div className="flex items-baseline justify-between gap-3 p-4 sm:px-6">
          <h2 id="lb-title" className="h2">{t("leaderboard")}</h2>
          <p className="text-xs text-mute">{t("anonymous")}</p>
        </div>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-y border-white/10 text-xs uppercase tracking-wide text-mute">
            <tr>
              <th className="px-4 py-2">#</th>
              <th className="px-4 py-2">{t("car")}</th>
              <th className="px-4 py-2">{t("pilot")}</th>
              <th className="px-4 py-2">{t("level")}</th>
              <th className="px-4 py-2">{t("km")}</th>
              <th className="px-4 py-2">{t("wins")}</th>
              <th className="px-4 py-2">{t("best")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const m = modelInfo(r.modelKey);
              return (
                <tr key={r.id} className={`border-b border-white/5 last:border-0 ${r.me ? "bg-volt/10" : ""}`}>
                  <td className="display px-4 py-2 text-lg font-bold text-volt">{i + 1}</td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      <SkodaCar modelKey={r.modelKey} className="h-8 w-16" highlight={r.me} />
                      <span className="text-xs text-mute">{m.name} · {m.year}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2 font-medium">{r.callsign}{r.me && <span className="chip ml-2 border-volt/50 text-volt">{t("you")}</span>}</td>
                  <td className="px-4 py-2">{r.level}</td>
                  <td className="px-4 py-2">{fmt(r.km)}</td>
                  <td className="px-4 py-2">{r.wins}</td>
                  <td className="px-4 py-2 text-mute">{sec(r.best)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
