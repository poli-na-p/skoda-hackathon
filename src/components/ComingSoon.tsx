import { getTranslations } from "next-intl/server";

export async function ComingSoon({ title, icon }: { title: string; icon: string }) {
  const t = await getTranslations("soon");
  return (
    <div className="card mx-auto max-w-lg text-center">
      <div className="text-4xl" aria-hidden>{icon}</div>
      <h1 className="h1 mt-2">{title}</h1>
      <p className="mt-1 text-sm font-semibold uppercase tracking-wide text-volt">{t("title")}</p>
      <p className="mt-3 text-mute">{t("text")}</p>
    </div>
  );
}
