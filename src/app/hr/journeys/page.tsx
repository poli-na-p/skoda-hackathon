import { getTranslations } from "next-intl/server";
import { requirePage } from "@/server/auth/session";
import { moveTopicAction } from "@/server/actions/hr";
import { topicOrder } from "@/server/content/topic-order";

/** Route order of topics. HR moves topics up and down; pilots' routes are replanned. */
export default async function JourneysPage() {
  await requirePage("content:read");
  const t = await getTranslations("hr");
  const topics = await topicOrder();
  return (
    <div className="space-y-5">
      <header>
        <h1 className="h1">{t("journeysTitle")}</h1>
        <p className="mt-1 max-w-3xl text-mute">{t("journeysSubtitle")}</p>
      </header>
      {topics.length === 0 ? (
        <p className="card text-mute">{t("noDocuments")}</p>
      ) : (
        <ol className="space-y-2">
          {topics.map((g, i) => {
            const canUp = i > 0 && topics[i - 1].mandatory === g.mandatory;
            const canDown = i < topics.length - 1 && topics[i + 1].mandatory === g.mandatory;
            return (
              <li key={g.groupKey} className="card flex flex-wrap items-center gap-3 py-3">
                <span className="display w-8 text-xl font-bold text-volt">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{g.titles.join(" / ")}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <span className={`chip ${g.mandatory ? "border-volt/40 text-volt" : ""}`}>{g.mandatory ? t("mandatory") : t("optional")}</span>
                    <span className="chip">{t.has(`topics.${g.topic}`) ? t(`topics.${g.topic}`) : g.topic}</span>
                    {g.languages.map((l) => <span key={l} className="chip uppercase">{l}</span>)}
                  </div>
                </div>
                <form action={moveTopicAction.bind(null, g.groupKey, "up")}>
                  <button className="btn-ghost" disabled={!canUp} aria-label={`${t("moveUp")}: ${g.titles[0]}`}>↑ {t("moveUp")}</button>
                </form>
                <form action={moveTopicAction.bind(null, g.groupKey, "down")}>
                  <button className="btn-ghost" disabled={!canDown} aria-label={`${t("moveDown")}: ${g.titles[0]}`}>↓ {t("moveDown")}</button>
                </form>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
