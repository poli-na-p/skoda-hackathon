export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden>
        <circle cx="16" cy="16" r="14" fill="none" stroke="#78FAAE" strokeWidth="2" />
        <circle cx="16" cy="16" r="3.2" fill="#78FAAE" />
        <path d="M5 14 Q16 9 27 14 M16 19 L16 29 M13.5 17.5 L6.5 23 M18.5 17.5 L25.5 23" stroke="#78FAAE" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <span className="display text-[0.95em] font-bold uppercase text-ink">Leader&apos;s Drive</span>
    </span>
  );
}
