import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { db } from "@/server/db";
import { requirePage } from "@/server/auth/session";
import { uploadDocumentAction } from "@/server/actions/hr";
import { SubmitButton } from "./SubmitButton";

const TOPICS = ["leadership", "strategy", "transition", "finance", "culture", "team-development", "hr-processes", "digital-tools", "communication", "legal-safety"];

/** HR upload: a new document, a translation, or a new version of an existing topic. */
export default async function UploadPage({ searchParams }: { searchParams: Promise<{ group?: string; lang?: string; error?: string }> }) {
  await requirePage("content:write");
  const { group, lang, error } = await searchParams;
  const t = await getTranslations("hr");
  const docs = await db.document.findMany({ orderBy: [{ groupKey: "asc" }, { language: "asc" }], select: { groupKey: true, title: true, topic: true, mandatory: true, language: true } });
  // One option per topic group, labelled with its titles in every language.
  const groups = new Map<string, { titles: string[]; topic: string; mandatory: boolean; title: string }>();
  for (const d of docs) {
    const g = groups.get(d.groupKey) ?? { titles: [], topic: d.topic, mandatory: d.mandatory, title: d.title };
    g.titles.push(`${d.title} (${d.language.toUpperCase()})`);
    if (d.language === lang) g.title = d.title;
    groups.set(d.groupKey, g);
  }
  const pre = group ? groups.get(group) : undefined;
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/hr" className="text-sm text-mute hover:text-volt">← {t("libraryTitle")}</Link>
      <form action={uploadDocumentAction} className="card space-y-4">
        <header>
          <h1 className="h1">{pre ? t("uploadVersion") : t("uploadTitle")}</h1>
          <p className="mt-1 text-sm text-mute">{pre ? t("uploadVersionHint") : t("uploadSubtitle")}</p>
        </header>
        {error && <p role="alert" className="rounded-lg border border-red-400/40 bg-red-400/10 p-3 text-sm text-red-200">{t(`uploadError.${error}`)}</p>}
        <label className="block">
          <span className="label">{t("files")}</span>
          <input name="files" type="file" multiple required accept=".pdf,.docx,.pptx,.md,.txt" className="input" />
          <span className="mt-1 block text-xs text-mute">{t("filesHint")}</span>
        </label>
        <label className="block">
          <span className="label">{t("pairWith")}</span>
          <select name="pairWith" defaultValue={group ?? ""} className="input">
            <option value="">{t("pairNone")}</option>
            {[...groups].map(([key, g]) => <option key={key} value={key}>{g.titles.join(" / ")}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="label">{t("title")}</span>
          <input name="title" required defaultValue={pre?.title ?? ""} className="input" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t("language")}</span>
            <select name="language" defaultValue={lang ?? ""} className="input">
              <option value="">{t("languageAuto")}</option>
              <option value="en">English</option>
              <option value="cs">Čeština</option>
            </select>
          </label>
          <label className="block">
            <span className="label">{t("topic")}</span>
            <select name="topic" required defaultValue={pre?.topic ?? ""} className="input">
              <option value="" disabled>—</option>
              {TOPICS.map((k) => <option key={k} value={k}>{t(`topics.${k}`)}</option>)}
            </select>
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t("priority")}</span>
            <input name="priority" type="number" min={0} max={5} defaultValue={2} className="input" />
            <span className="mt-1 block text-xs text-mute">{t("priorityHint")}</span>
          </label>
          <label className="flex items-center gap-2 self-center text-sm">
            <input name="mandatory" type="checkbox" defaultChecked={pre?.mandatory ?? true} />
            {t("mandatoryLabel")}
          </label>
        </div>
        <SubmitButton label={t("submitUpload")} pending={t("uploading")} />
      </form>
    </div>
  );
}
