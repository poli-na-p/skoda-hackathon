"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type RenderedNote = { tone: "mandatory" | "unlocked" | "info" | "done"; text: string; href?: string };

const TONE: Record<RenderedNote["tone"], { cls: string; icon: string }> = {
  mandatory: { cls: "border-red-400/50 bg-red-500/10 text-red-200", icon: "⚠" },
  unlocked: { cls: "border-amber-400/50 bg-amber-400/10 text-amber-200", icon: "◎" },
  info: { cls: "border-sky-400/50 bg-sky-400/10 text-sky-200", icon: "✉" },
  done: { cls: "border-volt/50 bg-volt/10 text-volt", icon: "✓" },
};

function Pill({ n, onClick }: { n: RenderedNote; onClick?: () => void }) {
  const tone = TONE[n.tone];
  const body = (
    <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${tone.cls}`}>
      <span aria-hidden>{tone.icon}</span>
      <span className="truncate">{n.text}</span>
    </span>
  );
  return n.href ? <Link href={n.href} onClick={onClick} className="max-w-full">{body}</Link> : body;
}

/** Small message pills next to the language switch, plus a bell with the full list. */
export function NotificationPopover({ notes, label, empty }: { notes: RenderedNote[]; label: string; empty: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);
  return (
    <div ref={ref} className="relative flex items-center gap-2">
      <div className="hidden max-w-[460px] items-center gap-1.5 overflow-hidden lg:flex">
        {notes.slice(0, 2).map((n, i) => <Pill key={i} n={n} />)}
      </div>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="relative grid h-8 w-8 place-items-center rounded-lg border border-white/15 text-sm text-mute hover:bg-white/10 hover:text-ink"
      >
        <span aria-hidden>🔔</span>
        {notes.length > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-volt px-1 text-[10px] font-bold text-pit-950">{notes.length}</span>}
      </button>
      {open && (
        <div role="dialog" aria-label={label} className="absolute right-0 top-10 z-50 w-[min(92vw,340px)] rounded-2xl border border-white/10 bg-pit-900 p-3 shadow-2xl">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-mute">{label}</p>
          {notes.length === 0 ? <p className="text-sm text-mute">{empty}</p> : (
            <ul className="flex flex-col items-start gap-1.5">
              {notes.map((n, i) => <li key={i} className="max-w-full"><Pill n={n} onClick={() => setOpen(false)} /></li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
