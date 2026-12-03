/**
 * Placeholder car art (stylised, not an official Škoda asset). Each of the 7
 * parts fades in as it gets built. `fill` holds 0..1 per part in the order
 * chassis, engine, suspension, body, interior, electronics, finish.
 */
export function CarSvg({ fill, className = "" }: { fill: number[]; className?: string }) {
  const o = (i: number) => 0.12 + 0.88 * (fill[i] ?? 0);
  const done = (i: number) => (fill[i] ?? 0) >= 1;
  return (
    <svg viewBox="0 0 320 150" className={className} role="img" aria-hidden>
      <defs>
        <linearGradient id="paint" x1="0" x2="1">
          <stop offset="0" stopColor="#78FAAE" />
          <stop offset="1" stopColor="#2fbf7a" />
        </linearGradient>
      </defs>
      {/* road */}
      <rect x="0" y="128" width="320" height="4" rx="2" fill="#ffffff14" />
      {/* 1 chassis */}
      <rect x="40" y="96" width="240" height="10" rx="5" fill="#9fbfb1" opacity={o(0)} />
      {/* 4 body */}
      <path d="M30 100 Q32 78 62 74 L105 70 Q130 44 170 42 L210 42 Q240 44 262 70 L288 76 Q298 80 296 100 Z" fill={done(6) ? "url(#paint)" : "#d7e6df"} opacity={o(3)} />
      {/* 5 interior: windows and seats */}
      <path d="M118 70 Q138 50 168 49 L186 49 L186 70 Z M194 49 L210 49 Q232 51 248 70 L194 70 Z" fill="#0a2a21" opacity={o(4)} />
      {/* 2 engine */}
      <rect x="44" y="80" width="40" height="14" rx="3" fill="#ffd166" opacity={o(1)} />
      {/* 6 electronics: lights */}
      <circle cx="290" cy="86" r="5" fill="#fff6c2" opacity={o(5)} />
      <rect x="30" y="84" width="8" height="6" rx="2" fill="#ff6b6b" opacity={o(5)} />
      {/* 3 suspension: wheels */}
      {[88, 236].map((cx) => (
        <g key={cx} opacity={o(2)}>
          <circle cx={cx} cy="108" r="21" fill="#04140f" stroke="#9fbfb1" strokeWidth="4" />
          <circle cx={cx} cy="108" r="8" fill="#9fbfb1" />
        </g>
      ))}
      {/* 7 finish: stripe */}
      <path d="M60 88 L280 88" stroke="#04140f" strokeWidth="3" strokeDasharray="10 6" opacity={(fill[6] ?? 0) * 0.6} />
    </svg>
  );
}
