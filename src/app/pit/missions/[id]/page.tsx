import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { topicTitle } from "@/lib/topics";
import { db } from "@/server/db";
import { requirePage } from "@/server/auth/session";
import { videosForGroup } from "@/server/content/videos";
import { MissionPlayer } from "./MissionPlayer";

export default async function MissionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePage("progress:self");
  const { id } = await params;
  const t = await getTranslations("missions");
  const mission = await db.mission.findFirst({
    where: { id, status: "PUBLISHED" },
    include: { questions: { orderBy: { order: "asc" }, include: { chunk: { select: { locator: true, sourceFile: true } } } }, document: { select: { title: true, groupKey: true } } },
  });
  if (!mission) notFound();
  const locale = await getLocale();
  const videos = videosForGroup(mission.document.groupKey, locale);
  const done = await db.missionProgress.findUnique({ where: { profileId_slotKey: { profileId: user.profileId!, slotKey: mission.slotKey } } });
  return (
    <article className="mx-auto max-w-3xl space-y-5">
      <header className="card">
        <p className="text-xs font-semibold uppercase tracking-wide text-volt">{t(`type.${mission.type}`)} · {topicTitle(mission.document.groupKey, locale, mission.document.title)}</p>
        <h1 className="h1 mt-1">{mission.title}</h1>
        {mission.language !== locale && <p className="chip mt-2">{t(`onlyIn.${mission.language}`)}</p>}
        <p className="mt-3 text-mute"><span className="font-semibold text-ink">{t("goal")}:</span> {mission.goal}</p>
        {done && <p className="mt-3 rounded-lg bg-volt/10 p-3 text-sm text-volt">{t("alreadyDone")}</p>}
      </header>
      {videos.length > 0 && (
        <section className="card">
          <h2 className="h2 mb-2">{t("watch")}</h2>
          <div className="space-y-4">
            {videos.map((v) => (
              <figure key={v.file}>
                <video controls preload="metadata" playsInline className="w-full rounded-xl bg-black" src={v.url} />
                <figcaption className="mt-1 text-xs text-mute">{v.file}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      {(mission.body || mission.summary) && (
        <section className="card">
          <h2 className="h2 mb-2">{t("read")}</h2>
          <div className="space-y-3 leading-relaxed text-ink/90">
            {(mission.body || mission.summary).split(/\n{2,}/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
          </div>
        </section>
      )}
      <MissionPlayer
        missionId={mission.id}
        type={mission.type}
        alreadyDone={!!done}
        checklist={mission.checklist}
        questions={mission.questions.map((q) => ({ prompt: q.prompt, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation, sourceQuote: q.sourceQuote, locator: q.chunk ? `${q.chunk.sourceFile}, ${q.chunk.locator}` : null }))}
      />
    </article>
  );
}
