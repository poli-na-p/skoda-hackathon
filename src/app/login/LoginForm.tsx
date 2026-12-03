"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { loginAction } from "@/server/actions/auth";

/** Short synthetic engine rumble (Web Audio, no files). Skipped if audio is blocked. */
function engineSound() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(45, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.45);
    osc.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.9);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.95);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1);
  } catch {
    /* no audio */
  }
}

export function LoginForm({ pilotUser, hrUser }: { pilotUser: string; hrUser: string }) {
  const t = useTranslations();
  const [state, action, pending] = useActionState(loginAction, undefined);
  const [role, setRole] = useState<"pilot" | "hr">("pilot");
  const [username, setUsername] = useState(pilotUser);
  const pick = (r: "pilot" | "hr") => {
    setRole(r);
    setUsername(r === "pilot" ? pilotUser : hrUser);
  };
  const card = (r: "pilot" | "hr", icon: string, title: string, text: string, color: string) => (
    <button
      type="button"
      onClick={() => pick(r)}
      aria-pressed={role === r}
      className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${role === r ? `${color} bg-white/5` : "border-white/10 bg-pit-900/60 hover:border-white/30"}`}
    >
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg ${r === "pilot" ? "bg-volt text-pit-950" : "bg-sky-400 text-pit-950"}`} aria-hidden>{icon}</span>
      <span>
        <span className="display block text-sm font-bold uppercase">{title}</span>
        <span className="mt-1 block text-xs text-mute">{text}</span>
      </span>
    </button>
  );
  return (
    <form action={action} onSubmit={engineSound} className="flex flex-col items-center gap-6">
      <p className="text-[11px] uppercase tracking-[0.3em] text-mute">{t("entry.chooseRole")}</p>
      <div className="grid w-full gap-3 sm:grid-cols-2">
        {card("pilot", "◎", t("entry.pilot"), t("entry.pilotText"), "border-volt")}
        {card("hr", "🔧", t("entry.hr"), t("entry.hrText"), "border-sky-400")}
      </div>
      <fieldset className="grid w-full gap-3 sm:grid-cols-2">
        <legend className="sr-only">{t("entry.credentials")}</legend>
        <div>
          <label className="label" htmlFor="username">{t("login.username")}</label>
          <input id="username" name="username" className="input" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="password">{t("login.password")}</label>
          <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
        </div>
      </fieldset>
      {state?.error && <p role="alert" className="text-sm text-red-300">{t(state.error)}</p>}
      <button
        type="submit"
        disabled={pending}
        className="grid h-24 w-24 place-items-center rounded-full border-2 border-red-500/80 bg-pit-900 shadow-[0_0_30px_rgba(239,68,68,0.35)] transition hover:shadow-[0_0_45px_rgba(239,68,68,0.6)] disabled:opacity-60"
      >
        <span className="text-center leading-tight">
          <span className="display block text-sm font-bold uppercase">{t("entry.start")}</span>
          <span className="display block text-[9px] uppercase text-mute">{t("entry.engine")}</span>
        </span>
      </button>
      <p className="text-xs text-mute/80">{t("entry.hint")}</p>
    </form>
  );
}
