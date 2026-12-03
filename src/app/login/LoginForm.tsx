"use client";

import { useActionState } from "react";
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

export function LoginForm({ defaultUser }: { defaultUser: string }) {
  const t = useTranslations();
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action} onSubmit={engineSound} className="flex flex-col items-center gap-6">
      <fieldset className="grid w-full max-w-md gap-3">
        <legend className="sr-only">{t("entry.credentials")}</legend>
        <div className="text-left">
          <label className="label" htmlFor="username">{t("login.username")}</label>
          <input id="username" name="username" className="input" autoComplete="username" required defaultValue={defaultUser} />
        </div>
        <div className="text-left">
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
