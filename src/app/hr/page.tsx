import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { db } from "@/server/db";
import { requirePage } from "@/server/auth/session";

export default async function Library() {
  await requirePage("content:read");
  const t = await getTranslations("hr");
  const docs = await db.document.findMany({
    orderBy: [{ groupKey: "asc" }, { language: "asc" }],
    include: { _count: { select: { missions: { where: { status: "PUBLISHED" } } } } },
  });
  const drafts = await db.mission.groupBy({ by: ["documentId"], where: { status: "DRAFT" }, _count: true });
  const draftCount = new Map(drafts.map((d) => [d.documentId, d._count]));
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="h1">{t("libraryTitle")}</h1>
          <p className="mt-1 max-w-3xl text-mute">{t("librarySubtitle")}</p>
        </div>
        <Link href="/hr/upload" className="btn-primary">⬆ {t("uploadNew")}</Link>
      </header>
      {docs.length === 0 ? (
        <p className="card text-mute">{t("noDocuments")}</p>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-mute">
              <tr>
                <th className="px-4 py-3">{t("colDocument")}</th>
                <th className="px-4 py-3">{t("language")}</th>
                <th className="px-4 py-3">{t("colTopic")}</th>
                <th className="px-4 py-3">{t("colTags")}</th>
                <th className="px-4 py-3">{t("colStatus")}</th>
                <th className="px-4 py-3">{t("colMissions")}</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id} className="border-b border-white/5 last:border-0 hover:bg-white/5">
                  <td className="px-4 py-3">
                    <Link href={`/hr/documents/${d.id}`} className="font-medium text-ink hover:text-volt">{d.title}</Link>
                  </td>
                  <td className="px-4 py-3"><span className="chip uppercase">{d.language}</span></td>
                  <td className="px-4 py-3 text-mute">{t.has(`topics.${d.topic}`) ? t(`topics.${d.topic}`) : d.topic}</td>
                  <td className="px-4 py-3">
                    <span className={`chip ${d.mandatory ? "border-volt/40 text-volt" : ""}`}>{d.mandatory ? t("mandatory") : t("optional")}</span>
                    {d.recurring && <span className="chip ml-1">{t("recurring")}</span>}
                  </td>
                  <td className="px-4 py-3">{t(`status.${d.status}`)}</td>
                  <td className="px-4 py-3 text-mute">
                    {t("published", { count: d._count.missions })}
                    {draftCount.get(d.id) ? ` · ${t("drafts", { count: draftCount.get(d.id)! })}` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
