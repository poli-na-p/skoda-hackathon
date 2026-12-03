"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { setLocaleAction } from "@/server/actions/locale";

export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations("common");
  const [pending, start] = useTransition();
  return (
    <div role="group" aria-label={t("language")} className="flex overflow-hidden rounded-lg border border-white/15 text-xs font-semibold">
      {(["en", "cs"] as const).map((l) => (
        <button
          key={l}
          type="button"
          disabled={pending}
          aria-pressed={locale === l}
          onClick={() => start(() => setLocaleAction(l))}
          className={`px-2.5 py-1.5 uppercase transition ${locale === l ? "bg-volt text-pit-950" : "text-mute hover:bg-white/10"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
