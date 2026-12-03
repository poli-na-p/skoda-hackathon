import { getLocale, getTranslations } from "next-intl/server";
import { requirePage } from "@/server/auth/session";
import { db } from "@/server/db";
import { getGarage } from "@/server/pilot/garage";
import { CAR_PARTS } from "@/lib/progress";

export default async function ProfilePage() {
  const user = await requirePage("pilot:self");
  const t = await getTranslations();
  const locale = await getLocale();
  const g = await getGarage(db, user.profileId!, locale);
  const name = g.profile.preferredName || t("pit.defaultName");
  const nf = new Intl.NumberFormat(locale === "cs" ? "cs-CZ" : "en-GB");
  const partsTotal = Math.min(CAR_PARTS.length, g.stages.length) || CAR_PARTS.length;
  const stats = [
    { label: t("profile.missionsDone"), value: nf.format(g.missionsDone) },
    { label: t("profile.parts"), value: `${g.installed.size} / ${partsTotal}` },
    { label: t("profile.km"), value: nf.format(g.km) },
    { label: t("profile.activeDays"), value: nf.format(g.activeDays) },
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className="card flex flex-wrap items-center gap-5">
        <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full border-2 border-volt bg-pit-950 text-4xl shadow-[0_0_24px_rgba(120,250,174,0.3)]" aria-hidden>🪖</div>
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-widest text-mute">{t("profile.title")}</p>
          <h1 className="h1">{name}</h1>
          <p className="display mt-1 text-sm font-semibold text-volt">{t("profile.level", { level: g.level })}</p>
          {g.model && <p className="mt-1 text-sm text-mute">{t("garage.model", { name: g.model.name, year: g.model.year })}</p>}
        </div>
      </section>
      <section className="card">
        <h2 className="h2 mb-3">{t("profile.stats")}</h2>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-white/10 bg-pit-950/50 p-3">
              <dt className="text-[10px] uppercase tracking-widest text-mute">{s.label}</dt>
              <dd className="display mt-1 text-xl font-bold">{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
