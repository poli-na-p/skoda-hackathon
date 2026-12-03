import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/server/db";
import { requirePage } from "@/server/auth/session";
import { search, type Passage } from "@/server/skopilot/search";

/** Chunks of the latest version of every ready document. */
async function passages(): Promise<Passage[]> {
  const docs = await db.document.findMany({
    where: { status: "READY" },
    select: { title: true, language: true, versions: { orderBy: { version: "desc" }, take: 1, select: { chunks: { select: { id: true, text: true, sourceFile: true, locator: true } } } } },
  });
  return docs.flatMap((d) => (d.versions[0]?.chunks ?? []).map((c) => ({ ...c, title: d.title, language: d.language })));
}

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePage("progress:self");
  const t = await getTranslations("skopilot");
  const locale = await getLocale();
  const q = ((await searchParams).q ?? "").trim().slice(0, 300);
  const all = q ? await passages() : [];
  // Prefer passages in the pilot's language, fall back to all languages.
  const own = all.filter((p) => p.language === locale);
  let hits = search(q, own);
  if (hits.length === 0) hits = search(q, all);
  const examples = [t("example1"), t("example2"), t("example3")];
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="card">
        <p className="text-4xl" aria-hidden>🤖</p>
        <h1 className="h1 mt-1">Škopilot</h1>
        <p className="mt-2 text-mute">{t("intro")}</p>
        <form className="mt-4 flex gap-2" action="/pit/skopilot">
          <input name="q" defaultValue={q} required maxLength={300} placeholder={t("placeholder")} aria-label={t("placeholder")}
            className="input min-w-0 flex-1" />
          <button className="btn-primary shrink-0" type="submit">{t("ask")}</button>
        </form>
        {!q && (
          <div className="mt-3 flex flex-wrap gap-2">
            {examples.map((e) => (
              <a key={e} href={`/pit/skopilot?q=${encodeURIComponent(e)}`} className="chip hover:border-volt">{e}</a>
            ))}
          </div>
        )}
      </header>
      {q && hits.length === 0 && <p className="card text-mute">{t("noAnswer")}</p>}
      {hits.length > 0 && (
        <section className="space-y-3" aria-label={t("answers")}>
          <h2 className="h2">{t("answers")}</h2>
          {hits.map((h, i) => (
            <article key={h.id} className={`card ${i === 0 ? "border-volt/40" : ""}`}>
              <blockquote className="border-l-2 border-volt pl-3 text-ink/90">“{h.quote}”</blockquote>
              <p className="mt-2 text-xs text-mute">
                {t("source")}: <span className="font-semibold text-ink">{h.title}</span> · {h.sourceFile}, {h.locator}
              </p>
              <details className="mt-2 text-sm text-mute">
                <summary className="cursor-pointer">{t("context")}</summary>
                <p className="mt-2 whitespace-pre-line">{h.text}</p>
              </details>
            </article>
          ))}
          <p className="text-xs text-mute">{t("disclaimer")}</p>
        </section>
      )}
    </div>
  );
}
