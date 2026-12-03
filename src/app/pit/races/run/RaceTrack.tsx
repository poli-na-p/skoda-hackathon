"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { SkodaCar, modelInfo } from "@/components/SkodaCar";
import { finishRaceAction } from "@/server/actions/pilot";
import type { Ghost, RaceOutcome, RaceQuestion } from "@/server/races/service";

/** Ghost position (0..1) at a given time, from its recorded timeline. */
function ghostProgress(timeline: [number, number][], ms: number): number {
  let prev: [number, number] = [0, 0];
  for (const point of timeline) {
    if (ms < point[0]) return prev[1] + ((point[1] - prev[1]) * (ms - prev[0])) / Math.max(1, point[0] - prev[0]);
    prev = point;
  }
  return 1;
}

export function RaceTrack({ questions, ghost, me }: { questions: RaceQuestion[]; ghost: Ghost; me: { callsign: string; modelKey: string } }) {
  const t = useTranslations("races");
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [times, setTimes] = useState<number[]>([]);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<RaceOutcome | null>(null);
  const start = useRef(0);
  const questionStart = useRef(0);

  useEffect(() => {
    if (!started || result) return;
    const id = setInterval(() => setNow(Date.now() - start.current), 100);
    return () => clearInterval(id);
  }, [started, result]);

  const go = () => {
    start.current = questionStart.current = Date.now();
    setStarted(true);
  };

  const answer = async (option: number) => {
    const spent = Date.now() - questionStart.current;
    questionStart.current = Date.now();
    const a = [...answers, option];
    const tm = [...times, spent];
    setAnswers(a);
    setTimes(tm);
    if (a.length < questions.length) {
      setIndex(a.length);
      return;
    }
    setResult(await finishRaceAction({ questionIds: questions.map((q) => q.id), answers: a, timesMs: tm, ghostRunId: ghost.id }));
  };

  const myProgress = answers.length / questions.length;
  const elapsed = result ? Math.max(result.finishMs, ghost.finishMs) : now;
  const ghostPos = started ? ghostProgress(ghost.timeline, elapsed) : 0;
  const lane = (label: string, modelKey: string, pos: number, mine: boolean) => (
    <div className="relative h-16 border-b border-dashed border-white/15 last:border-0">
      <span className="absolute left-2 top-1 text-[10px] uppercase tracking-widest text-mute">{label} · Škoda {modelInfo(modelKey).name}</span>
      <div className="absolute bottom-1 transition-all duration-300" style={{ left: `calc(${Math.min(pos, 1) * 88}% )` }}>
        <SkodaCar modelKey={modelKey} className="h-9 w-[4.5rem]" highlight={mine} />
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link href="/pit/races" className="text-sm text-mute hover:text-volt">← {t("back")}</Link>
        <span className="display text-xl font-bold text-volt" aria-live="off">{(elapsed / 1000).toFixed(1)} s</span>
      </div>
      <section className="card relative overflow-hidden p-0" aria-label={t("track")}>
        <div className="absolute inset-y-0 right-[6%] w-2 bg-[repeating-linear-gradient(0deg,#fff_0_6px,#111_6px_12px)] opacity-70" aria-hidden />
        <div className="bg-pit-950/60 px-2">
          {lane(`${t("you")} · ${me.callsign}`, me.modelKey, myProgress, true)}
          {lane(`${t("ghost")} · ${ghost.callsign}`, ghost.modelKey, ghostPos, false)}
        </div>
      </section>

      {!started && (
        <section className="card space-y-3 text-center">
          <p>{t("vs", { callsign: ghost.callsign, time: (ghost.finishMs / 1000).toFixed(1) })}</p>
          <button onClick={go} className="btn-primary text-lg">🚦 {t("go")}</button>
        </section>
      )}

      {started && !result && answers.length < questions.length && (
        <section className="card space-y-3" aria-live="polite">
          <p className="text-xs uppercase tracking-widest text-mute">{t("question", { n: index + 1, total: questions.length })}</p>
          <h2 className="text-lg font-semibold">{questions[index].prompt}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {questions[index].options.map((o, i) => (
              <button key={`${index}-${i}`} onClick={() => answer(i)} className="rounded-xl border border-white/10 bg-pit-950/50 p-3 text-left transition hover:border-volt/60">
                {o}
              </button>
            ))}
          </div>
        </section>
      )}

      {started && !result && answers.length === questions.length && <p className="card text-mute">{t("finishing")}</p>}

      {result && (
        <section className="card space-y-3 text-center" aria-live="polite">
          <p className="display text-3xl font-bold uppercase">{result.won ? `🏆 ${t("won")}` : `💨 ${t("lost")}`}</p>
          <p className="text-mute">
            {t("summary", { correct: result.correct, total: result.total, mine: (result.finishMs / 1000).toFixed(1), ghost: (result.ghostFinishMs / 1000).toFixed(1) })}
          </p>
          <p className="text-sm">{result.rewarded ? t("xp", { xp: result.xp }) : t("noXp")}</p>
          <ol className="mx-auto max-w-xl space-y-1 text-left text-sm">
            {questions.map((q, i) => (
              <li key={q.id} className={answers[i] === result.correctIndexes[i] ? "text-volt" : "text-mute"}>
                {answers[i] === result.correctIndexes[i] ? "✓" : "✗"} {q.prompt} → <span className="font-medium">{q.options[result.correctIndexes[i]] ?? "–"}</span>
              </li>
            ))}
          </ol>
          <div className="flex justify-center gap-2">
            <a href="/pit/races/run" className="btn-primary">{t("again")}</a>
            <Link href="/pit/races" className="btn-ghost">{t("leaderboard")}</Link>
          </div>
        </section>
      )}
    </div>
  );
}
