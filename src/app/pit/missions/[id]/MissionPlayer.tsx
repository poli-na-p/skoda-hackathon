"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { completeMissionAction } from "@/server/actions/pilot";
import type { CompletionResult } from "@/server/pilot/progress";

type Q = { prompt: string; options: string[]; correctIndex: number; explanation: string; sourceQuote: string; locator: string | null };

export function MissionPlayer(props: { missionId: string; type: string; alreadyDone: boolean; checklist: string[]; questions: Q[] }) {
  const t = useTranslations("missions");
  const tp = useTranslations("pit");
  const tErr = useTranslations("errors");
  const router = useRouter();
  const startedAt = useRef(Date.now());
  const [selected, setSelected] = useState<number[]>(props.questions.map(() => -1));
  const [checked, setChecked] = useState<boolean[]>(props.questions.map(() => false));
  const [ticks, setTicks] = useState<boolean[]>(props.checklist.map(() => false));
  const [reflection, setReflection] = useState("");
  const [result, setResult] = useState<CompletionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const allAnswered = checked.every(Boolean);
  const canComplete = allAnswered && (props.type !== "REFLECTION" || reflection.trim().length > 0);

  useEffect(() => {
    if (!result) return;
    const id = setTimeout(() => router.push("/pit"), 4500);
    return () => clearTimeout(id);
  }, [result, router]);

  function complete() {
    setError(null);
    start(async () => {
      try {
        const res = await completeMissionAction(props.missionId, {
          answers: selected,
          checklist: ticks,
          reflection: reflection || undefined,
          durationSec: (Date.now() - startedAt.current) / 1000,
        });
        setResult(res);
      } catch {
        setError(tErr("generic"));
      }
    });
  }

  return (
    <>
      {props.questions.length > 0 && (
        <section className="card space-y-5">
          <h2 className="h2">{t("questions")}</h2>
          {props.questions.map((q, qi) => {
            const isChecked = checked[qi];
            const ok = selected[qi] === q.correctIndex;
            return (
              <fieldset key={qi} className="space-y-2">
                <legend className="mb-2 text-sm text-mute">{t("questionN", { n: qi + 1, total: props.questions.length })}</legend>
                <p className="font-medium">{q.prompt}</p>
                <div className="grid gap-2">
                  {q.options.map((opt, oi) => {
                    const state = isChecked ? (oi === q.correctIndex ? "border-volt bg-volt/15" : oi === selected[qi] ? "border-red-400/60 bg-red-500/10" : "border-white/10") : selected[qi] === oi ? "border-volt bg-volt/10" : "border-white/10 hover:border-white/30";
                    return (
                      <label key={oi} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${state}`}>
                        <input type="radio" name={`q${qi}`} className="mt-1 accent-[#78FAAE]" disabled={isChecked} checked={selected[qi] === oi} onChange={() => setSelected((s) => s.map((v, i) => (i === qi ? oi : v)))} />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
                {!isChecked ? (
                  <button type="button" className="btn-ghost" disabled={selected[qi] < 0} onClick={() => setChecked((c) => c.map((v, i) => (i === qi ? true : v)))}>{t("check")}</button>
                ) : (
                  <div className={`rounded-xl p-3 text-sm ${ok ? "bg-volt/10" : "bg-white/5"}`} role="status">
                    <p className={`font-semibold ${ok ? "text-volt" : "text-flag"}`}>{ok ? t("correct") : t("incorrect")}</p>
                    <p className="mt-1"><span className="font-semibold">{t("explanation")}:</span> {q.explanation}</p>
                    <blockquote className="mt-2 border-l-2 border-volt/50 pl-3 text-mute">
                      “{q.sourceQuote}”
                      {q.locator && <footer className="mt-1 text-xs">{t("source")}: {q.locator}</footer>}
                    </blockquote>
                  </div>
                )}
              </fieldset>
            );
          })}
        </section>
      )}

      {props.checklist.length > 0 && (
        <section className="card">
          <h2 className="h2">{t("checklist")}</h2>
          <p className="mb-3 text-sm text-mute">{t("checklistHint")}</p>
          <ul className="space-y-2">
            {props.checklist.map((item, i) => (
              <li key={i}>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 p-3 hover:border-white/30">
                  <input type="checkbox" className="mt-1 h-4 w-4 accent-[#78FAAE]" checked={ticks[i]} onChange={() => setTicks((s) => s.map((v, j) => (j === i ? !v : v)))} />
                  <span className={ticks[i] ? "text-mute line-through" : ""}>{item}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}

      {props.type === "REFLECTION" && (
        <section className="card">
          <label htmlFor="reflection" className="h2 block">{t("reflection")}</label>
          <p className="mb-3 text-sm text-mute">{t("reflectionHint")}</p>
          <textarea id="reflection" className="input min-h-32" placeholder={t("reflectionPlaceholder")} value={reflection} onChange={(e) => setReflection(e.target.value)} />
        </section>
      )}

      {!props.alreadyDone && !result && (
        <div className="flex flex-col items-start gap-2">
          <button type="button" className="btn-primary px-6 py-3 text-base" disabled={!canComplete || pending} onClick={complete}>
            {pending ? t("completing") : t("complete")}
          </button>
          {!allAnswered && <p className="text-sm text-mute">{t("answerAll")}</p>}
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        </div>
      )}

      {result && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-pit-950/80 p-4 backdrop-blur" role="dialog" aria-modal="true" aria-labelledby="celebrate-title">
          <div className="card animate-pop w-full max-w-sm text-center">
            <div className="text-5xl" aria-hidden>{result.partInstalled ? "🔧" : "🏁"}</div>
            <h2 id="celebrate-title" className="h1 mt-2 text-volt">{result.partInstalled ? t("celebrateTitle") : t("celebrateNoPart")}</h2>
            {result.part && result.stageTotal > 0 && <p className="mt-2 text-lg font-semibold">{t("celebrateProgress", { part: tp(`parts.${result.part}`), done: result.stageDone, total: result.stageTotal })}</p>}
            {!result.already && <p className="mt-2 text-mute">{t("celebrateXp", { xp: result.xpGained, parts: result.partsGained })}</p>}
            {result.total > 0 && <p className="text-sm text-mute">{t("celebrateScore", { score: result.score, total: result.total })}</p>}
            {result.leveledUp && <p className="mt-2 font-semibold text-flag">{t("levelUp", { level: result.level })}</p>}
            <Link href="/pit" className="btn-primary mt-5 w-full">{t("backToPit")}</Link>
          </div>
        </div>
      )}
    </>
  );
}
