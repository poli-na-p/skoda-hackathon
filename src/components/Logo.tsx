export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-extrabold tracking-tight ${className}`}>
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#78FAAE" />
        <path d="M7 21h18M9 21l2-6h10l2 6M12 15l1.5-4h5L20 15" stroke="#04140F" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="11" cy="22" r="2.2" fill="#04140F" />
        <circle cx="21" cy="22" r="2.2" fill="#04140F" />
      </svg>
      <span>Pit Lane</span>
    </span>
  );
}
