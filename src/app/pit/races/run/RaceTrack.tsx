"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { SkodaCar, modelInfo } from "@/components/SkodaCar";
import { finishRaceAction } from "@/server/actions/pilot";
import type { Ghost, RaceOutcome } from "@/server/races/service";
import {
  launch, LAUNCH_ZONE, MAX_RPM, progressAt, revInNeutral, SHIFT_ZONE, statsFor, step, TRACK_M,
  type DragState,
} from "@/lib/drag";

type Phase = "ready" | "countdown" | "race" | "done";
const PX_PER_M = 14;
const COUNTDOWN_MS = 3000;

/** Rev counter: needle, green launch/shift zone and red limiter zone. */
function Tacho({ rpm, zone, gear, kmh }: { rpm: number; zone: [number, number]; gear: number | null; kmh: number }) {
  const ang = (v: number) => -220 + (v / MAX_RPM) * 260;
  const pt = (v: number, r: number) => {
    const a = (ang(v) * Math.PI) / 180;
    return `${60 + Math.cos(a) * r} ${60 + Math.sin(a) * r}`;
  };
  const arc = (from: number, to: number, r: number) => `M ${pt(from, r)} A ${r} ${r} 0 ${ang(to) - ang(from) > 180 ? 1 : 0} 1 ${pt(to, r)}`;
  return (
    <svg viewBox="0 0 120 116" className="h-36 w-40 sm:h-44 sm:w-48" aria-hidden>
      <circle cx="60" cy="60" r="54" fill="#0b1210" stroke="#3a4a44" strokeWidth="3" />
      <path d={arc(0, MAX_RPM, 46)} stroke="#2a3833" strokeWidth="6" fill="none" />
      <path d={arc(zone[0], zone[1], 46)} stroke="#78FAAE" strokeWidth="6" fill="none" />
      <path d={arc(7600, MAX_RPM, 46)} stroke="#ef4444" strokeWidth="6" fill="none" />
      {Array.from({ length: 9 }, (_, i) => (
        <text key={i} x={pt(i * 1000, 34).split(" ")[0]} y={+pt(i * 1000, 34).split(" ")[1] + 3} fontSize="7" fill="#9ca3af" textAnchor="middle">{i}</text>
      ))}
      <line x1="60" y1="60" x2={pt(rpm, 44).split(" ")[0]} y2={pt(rpm, 44).split(" ")[1]} stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="60" cy="60" r="5" fill="#f97316" />
      <text x="60" y="82" fontSize="13" fill="#fff" textAnchor="middle" fontWeight="700">{gear == null ? "N" : gear + 1}</text>
      <text x="60" y="110" fontSize="7" fill="#9ca3af" textAnchor="middle">{kmh} km/h · ×1000 rpm</text>
    </svg>
  );
}

/** Parallax scenery: sky, mountains, trees, guard rail and a two-lane road. */
function Scenery({ offset, children }: { offset: number; children: React.ReactNode }) {
  const layer = (factor: number) => ({ transform: `translateX(${-((offset * factor) % 1200)}px)` });
  return (
    <div className="relative h-64 overflow-hidden rounded-2xl sm:h-72" style={{ background: "linear-gradient(#7ec8f0, #cfeefc 55%)" }}>
      <div className="absolute inset-x-0 top-6 flex w-[2400px]" style={layer(0.1)} aria-hidden>
        {[0, 1].map((k) => (
          <svg key={k} viewBox="0 0 1200 120" className="h-28 w-[1200px]">
            <path d="M0 120 L0 50 L120 30 L200 80 L320 10 L430 90 L540 40 L640 100 L760 20 L880 80 L980 35 L1100 95 L1200 50 L1200 120 Z" fill="#5b7b6a" />
            <path d="M320 10 L300 28 L340 28 Z M760 20 L742 36 L780 36 Z M120 30 L104 44 L136 44 Z M980 35 L964 48 L996 48 Z" fill="#f3f6f8" />
          </svg>
        ))}
      </div>
      <div className="absolute inset-x-0 top-24 flex w-[2400px]" style={layer(0.35)} aria-hidden>
        {[0, 1].map((k) => (
          <svg key={k} viewBox="0 0 1200 80" className="h-20 w-[1200px]">
            {Array.from({ length: 24 }, (_, i) => (
              <g key={i} transform={`translate(${i * 50 + (i % 3) * 8} ${(i % 2) * 6})`}>
                <rect x="18" y="50" width="6" height="22" fill="#5b3a21" />
                <circle cx="21" cy="38" r="17" fill={i % 2 ? "#2f7d3b" : "#3c9a48"} />
              </g>
            ))}
          </svg>
        ))}
      </div>
      <div className="absolute inset-x-0 top-[9.5rem] h-3 bg-[#8fbf5a] sm:top-[11rem]" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 top-[10.25rem] bg-[#3d3f45] sm:top-[11.75rem]" aria-hidden>
        <div className="absolute inset-x-0 top-0 h-1 bg-[#c9ccd1]" />
        <div className="absolute inset-x-0 top-1/2 flex h-1 w-[2400px] gap-10" style={layer(1)}>
          {Array.from({ length: 60 }, (_, i) => <span key={i} className="h-1 w-10 shrink-0 bg-white/80" />)}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-[#c9ccd1]" />
      </div>
      {children}
    </div>
  );
}

export function RaceTrack({ ghost, me }: { ghost: Ghost; me: { callsign: string; modelKey: string; carClass: number } }) {
  const t = useTranslations("races");
  const stats = useRef(statsFor(me.carClass));
  const [phase, setPhase] = useState<Phase>("ready");
  const [frame, setFrame] = useState<{ st: DragState | null; rpm: number; countdown: number; elapsed: number }>({ st: null, rpm: 1000, countdown: 3, elapsed: 0 });
  const [result, setResult] = useState<RaceOutcome | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const gas = useRef(false);
  const shift = useRef(false);
  const timeline = useRef<[number, number][]>([]);
  const sent = useRef(false);

  const begin = () => {
    setPhase("countdown");
    timeline.current = [];
    sent.current = false;
  };

  useEffect(() => {
    if (phase !== "countdown" && phase !== "race") return;
    let raf = 0;
    let last = performance.now();
    const t0 = last;
    let rpm = 1000;
    let st: DragState | null = null;
    let nextSample = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const since = now - t0;
      if (!st) {
        rpm = revInNeutral(rpm, gas.current, dt);
        if (since >= COUNTDOWN_MS) {
          st = launch(rpm);
          setFlash(st.launch === "perfect" ? t("launchPerfect") : st.launch === "spin" ? t("launchSpin") : t("launchBog"));
          setPhase("race");
        }
        setFrame({ st, rpm, countdown: Math.ceil((COUNTDOWN_MS - since) / 1000), elapsed: 0 });
      } else {
        const wasShift = st.lastShift;
        const gearBefore = st.gear;
        st = step(st, { gas: gas.current, shift: shift.current }, dt, stats.current);
        shift.current = false;
        if (st.gear !== gearBefore) setFlash(st.lastShift === "perfect" ? t("shiftPerfect") : st.lastShift === "late" ? t("shiftLate") : t("shiftEarly"));
        void wasShift;
        if (st.t * 1000 >= nextSample) {
          timeline.current.push([Math.round(st.t * 1000), +(st.dist / TRACK_M).toFixed(4)]);
          nextSample += 100;
        }
        setFrame({ st, rpm: st.rpm, countdown: 0, elapsed: st.t * 1000 });
        if (st.finishMs != null) {
          timeline.current.push([st.finishMs, 1]);
          setPhase("done");
          return;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase === "countdown" || phase === "race", t]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase !== "done" || sent.current || !frame.st?.finishMs) return;
    sent.current = true;
    finishRaceAction({ ghostRunId: ghost.id, finishMs: frame.st.finishMs, timeline: timeline.current, perfectShifts: frame.st.perfectShifts, launch: frame.st.launch ?? "bog" }).then(setResult);
  }, [phase, frame.st, ghost.id]);

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(null), 900);
    return () => clearTimeout(id);
  }, [flash]);

  const press = useCallback((down: boolean) => { gas.current = down; }, []);
  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); gas.current = true; }
      if (e.code === "ArrowRight" || e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "Enter") { e.preventDefault(); shift.current = true; }
    };
    const ku = (e: KeyboardEvent) => { if (e.code === "Space" || e.code === "ArrowUp") gas.current = false; };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
  }, []);

  const st = frame.st;
  const myDist = st?.dist ?? 0;
  const ghostDist = (phase === "race" || phase === "done") ? progressAt(ghost.timeline, frame.elapsed) * TRACK_M : 0;
  const carW = 150;
  const myX = 120;
  const ghostX = Math.max(-carW, Math.min(1400, myX + (ghostDist - myDist) * PX_PER_M));
  const finishX = myX + carW + (TRACK_M - myDist) * PX_PER_M;
  const startX = myX + carW - myDist * PX_PER_M;
  const kmh = Math.round((st?.speed ?? 0) * 3.6);
  const zone = st ? SHIFT_ZONE : LAUNCH_ZONE;
  const shaking = st && st.speed > 0 ? "animate-[shake_0.2s_linear_infinite]" : "";
  const label = phase === "countdown" ? (frame.countdown > 0 ? String(frame.countdown) : t("go")) : null;

  return (
    <div className="space-y-4 select-none">
      <style>{`@keyframes shake{0%,100%{transform:translateY(0)}50%{transform:translateY(-1px)}}`}</style>
      <div className="flex items-center justify-between gap-3">
        <Link href="/pit/races" className="text-sm text-mute hover:text-volt">← {t("back")}</Link>
        <div className="flex-1 px-4">
          <div className="relative h-2 rounded-full bg-white/10" aria-label={t("track")}>
            <span className="absolute -top-1 h-4 w-4 rounded-full bg-volt" style={{ left: `calc(${(myDist / TRACK_M) * 100}% - 8px)` }} title={t("you")} />
            <span className="absolute -top-1 h-4 w-4 rounded-full bg-red-400" style={{ left: `calc(${(ghostDist / TRACK_M) * 100}% - 8px)` }} title={t("ghost")} />
          </div>
        </div>
        <span className="display text-xl font-bold text-volt">{(frame.elapsed / 1000).toFixed(2)} s</span>
      </div>

      <Scenery offset={myDist * PX_PER_M}>
        {/* start and finish lines */}
        <div className="absolute bottom-0 top-[10.25rem] w-3 bg-white/80 sm:top-[11.75rem]" style={{ left: startX }} aria-hidden />
        <div className="absolute bottom-0 top-[10.25rem] w-4 bg-[repeating-linear-gradient(0deg,#fff_0_8px,#111_8px_16px)] sm:top-[11.75rem]" style={{ left: finishX }} aria-hidden />
        {/* rival (ghost) in the far lane, the pilot in the near lane */}
        <div className="absolute top-[8.6rem] opacity-80 sm:top-[10.1rem]" style={{ left: ghostX, width: carW * 0.9 }}>
          <span className="absolute -top-4 left-2 rounded bg-black/50 px-1 text-[10px] text-white">{ghost.callsign}</span>
          <SkodaCar modelKey={ghost.modelKey} className={`w-full ${phase === "race" ? "[&_.wheel]:animate-spin" : ""}`} />
        </div>
        <div className={`absolute top-[11.2rem] sm:top-[13rem] ${shaking}`} style={{ left: myX, width: carW }}>
          <span className="absolute -top-4 left-2 rounded bg-volt px-1 text-[10px] font-bold text-pit-950">{t("you")}</span>
          <SkodaCar modelKey={me.modelKey} highlight className={`w-full ${st && st.speed > 0 ? "[&_.wheel]:animate-spin" : ""}`} />
          {st?.spin ? <span className="absolute -left-6 bottom-1 h-6 w-10 rounded-full bg-white/60 blur-md" aria-hidden /> : null}
        </div>
        {label && <div className="absolute inset-0 grid place-items-center"><span className="display text-7xl font-bold text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]">{label}</span></div>}
        {flash && <div className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-black/60 px-4 py-1 text-sm font-bold text-volt" aria-live="polite">{flash}</div>}
        {st?.limiter && <div className="absolute right-4 top-4 rounded bg-red-600 px-2 py-0.5 text-xs font-bold text-white">{t("limiter")}</div>}
      </Scenery>

      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
        <button
          onPointerDown={(e) => { e.preventDefault(); shift.current = true; }}
          disabled={phase !== "race"}
          className="h-28 rounded-2xl border border-white/15 bg-gradient-to-b from-zinc-600 to-zinc-800 text-lg font-bold uppercase text-white shadow-inner active:translate-y-0.5 disabled:opacity-40 sm:h-32"
          aria-label={t("shiftButton")}
        >
          ⬆ {t("shiftButton")}<span className="block text-[10px] font-normal normal-case text-zinc-300">→ / Enter</span>
        </button>
        <div className="flex flex-col items-center">
          <span className="mb-1 rounded bg-red-600 px-2 text-[10px] font-bold uppercase text-white">{st ? t("gearbox") : t("launchControl")}</span>
          <Tacho rpm={frame.rpm} zone={zone} gear={st ? st.gear : null} kmh={kmh} />
        </div>
        <button
          onPointerDown={(e) => { e.preventDefault(); press(true); }}
          onPointerUp={() => press(false)}
          onPointerLeave={() => press(false)}
          onPointerCancel={() => press(false)}
          disabled={phase === "ready" || phase === "done"}
          className="h-32 rounded-2xl border border-white/15 bg-[repeating-linear-gradient(0deg,#3f3f46_0_10px,#71717a_10px_14px)] text-lg font-bold uppercase text-white active:scale-y-95 disabled:opacity-40 sm:h-36"
          aria-label={t("gas")}
        >
          {t("gas")}<span className="block text-[10px] font-normal normal-case text-zinc-200">{t("gasHint")}</span>
        </button>
      </div>

      {phase === "ready" && (
        <section className="card space-y-3 text-center">
          <p className="font-semibold">{t("vs", { callsign: ghost.callsign, model: modelInfo(ghost.modelKey).name, time: (ghost.finishMs / 1000).toFixed(2) })}</p>
          <ol className="mx-auto max-w-xl list-inside list-decimal text-left text-sm text-mute">
            <li>{t("how1")}</li>
            <li>{t("how2")}</li>
            <li>{t("how3")}</li>
          </ol>
          <button onClick={begin} className="btn-primary text-lg">🚦 {t("ready")}</button>
        </section>
      )}

      {phase === "done" && (
        <section className="card space-y-3 text-center" aria-live="polite">
          {!result ? (
            <p className="text-mute">{t("finishing")}</p>
          ) : (
            <>
              <p className="display text-3xl font-bold uppercase">{result.won ? `🏆 ${t("won")}` : `💨 ${t("lost")}`}</p>
              <p className="text-mute">{t("summary", { mine: (result.finishMs / 1000).toFixed(2), ghost: (result.ghostFinishMs / 1000).toFixed(2), shifts: st?.perfectShifts ?? 0 })}</p>
              <p className="text-sm">{result.rewarded ? t("xp", { xp: result.xp }) : t("noXp")}</p>
              <div className="flex justify-center gap-2">
                <a href="/pit/races/run" className="btn-primary">{t("again")}</a>
                <Link href="/pit/races" className="btn-ghost">{t("leaderboard")}</Link>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
