import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { db } from "@/server/db";
import { requirePage } from "@/server/auth/session";
import { publishDocumentAction, updateMissionAction } from "@/server/actions/hr";

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePage("content:read");
  const { id } = await params;
  const t = await getTranslations("hr");
  const doc = await db.document.findUnique({ where: { id }, include: { versions: { orderBy: { version: "desc" }, take: 1 } } });
  if (!doc) notFound();
  const version = doc.versions[0];
  const missions = version
    ? await db.mission.findMany({ where: { versionId: version.id }, orderBy: { order: "asc" }, include: { questions: { orderBy: { order: "asc" }, include: { chunk: { select: { locator: true, sourceFile: true } } } } } })
    : [];
  const drafts = missions.filter((m) => m.status === "DRAFT").length;
  const publish = publishDocumentAction.bind(null, doc.id);

  return (
    <div className="space-y-5">
      <Link href="/hr" className="text-sm text-mute hover:text-volt">← {t("libraryTitle")}</Link>
      <header className="card flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="h1">{doc.title}</h1>
          <div className="mt-2 flex flex-wrap gap-1">
            <span className="chip uppercase">{doc.language}</span>
            <span className="chip">{t.has(`topics.${doc.topic}`) ? t(`topics.${doc.topic}`) : doc.topic}</span>
            <span className={`chip ${doc.mandatory ? "border-volt/40 text-volt" : ""}`}>{doc.mandatory ? t("mandatory") : t("optional")}</span>
            {doc.recurring && <span className="chip">{t("recurring")} · {doc.rrule}</span>}
            <span className="chip">{t(`status.${doc.status}`)}</span>
            {version && <span className="chip">{t("version", { n: version.version })}</span>}
          </div>
          {version && <p className="mt-2 text-xs text-mute">{t("files_")}: {(version.files as string[]).join(", ")}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/hr/upload?group=${encodeURIComponent(doc.groupKey)}&lang=${doc.language}`} className="btn-ghost">⬆ {t("uploadVersion")}</Link>
          <form action={publish}>
            <button className="btn-primary" disabled={drafts === 0}>{t("publishAll")}{drafts ? ` (${drafts})` : ""}</button>
          </form>
        </div>
      </header>

      <h2 className="h2">{t("missionsTitle")}</h2>
      {missions.length === 0 && <p className="card text-mute">{t("noMissions")}</p>}
      {missions.map((m) => (
        <section key={m.id} className="card space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip border-volt/40 text-volt">{t(`types.${m.type}`)}</span>
            <span className="chip">{t(`kinds.${m.kind}`)}</span>
            <span className="chip">{t(`status.${m.status}`)}</span>
            <span className="chip">{t("est")}: {m.estOverride ?? m.estMinutes} min</span>
            <span className="chip">{t("difficulty")}: {m.difficulty}/3</span>
            <span className="text-xs text-mute">{t("generatedBy", { generator: t.has(`generators.${m.generator}`) ? t(`generators.${m.generator}`) : m.generator })}</span>
          </div>
          <h3 className="text-lg font-semibold">{m.title}</h3>
          <p className="text-sm text-mute">{m.goal}</p>
          {m.checklist.length > 0 && (
            <ul className="list-inside list-disc text-sm text-ink/90">{m.checklist.map((c, i) => <li key={i}>{c}</li>)}</ul>
          )}
          {m.type === "REFLECTION" && <p className="rounded-lg bg-white/5 p-3 text-sm">{m.body}</p>}
          <details className="rounded-xl border border-white/10 p-3 text-sm">
            <summary className="cursor-pointer font-medium text-volt">✎ {t("editMission")}</summary>
            <form action={updateMissionAction.bind(null, m.id)} className="mt-3 space-y-3">
              <label className="block">
                <span className="text-xs text-mute">{t("missionTitle")}</span>
                <input name="title" defaultValue={m.title} required maxLength={200} className="input mt-1 w-full" />
              </label>
              <label className="block">
                <span className="text-xs text-mute">{t("goal")}</span>
                <textarea name="goal" defaultValue={m.goal} rows={2} maxLength={1000} className="input mt-1 w-full" />
              </label>
              <label className="block">
                <span className="text-xs text-mute">{t("body")}</span>
                <textarea name="body" defaultValue={m.body} rows={5} maxLength={8000} className="input mt-1 w-full" />
              </label>
              <button className="btn-primary">{t("saveMission")}</button>
            </form>
          </details>
          {m.questions.map((q, i) => (
            <div key={q.id} className="rounded-xl border border-white/10 p-3 text-sm">
              <p className="font-medium">{t("question", { n: i + 1 })}: {q.prompt}</p>
              <ol className="mt-2 space-y-1">
                {q.options.map((o, oi) => (
                  <li key={oi} className={oi === q.correctIndex ? "font-semibold text-volt" : "text-mute"}>
                    {oi === q.correctIndex ? "✓ " : "• "}{o}
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-mute"><span className="font-semibold text-ink">{t("explanation")}:</span> {q.explanation}</p>
              <blockquote className="mt-2 border-l-2 border-volt/50 pl-3 text-mute">
                “{q.sourceQuote}”
                <footer className="mt-1 text-xs">{q.chunk ? `${t("source")}: ${q.chunk.sourceFile}, ${q.chunk.locator}` : t("sourceMissing")}</footer>
              </blockquote>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
