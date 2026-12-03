/**
 * Placeholder car art (stylised side view, not an official Škoda asset).
 * Installed parts glow, missing parts are dashed, the next part is amber.
 */
import type { CarPartKey } from "@/lib/progress";

export type PartState = "installed" | "next" | "missing";
export type Callout = { part: CarPartKey; title: string; subtitle: string; tone: "next" | "bonus" | "installed" };

const VOLT = "#78FAAE";
const AMBER = "#ffb547";
const MISSING = "rgba(233,245,239,0.32)";

const BODY = "M40 152 Q40 122 74 116 L150 108 Q196 70 252 68 L302 68 Q346 72 374 106 L420 114 Q442 120 442 152 Z";

/** Anchor point (x, y) of each part, used for callout lines. */
const ANCHOR: Record<CarPartKey, [number, number]> = {
  CHASSIS: [240, 156],
  WHEELS: [130, 160],
  HEADLIGHTS: [430, 126],
  STEERING: [300, 98],
  ENGINE: [392, 128],
  SEATS: [238, 96],
  BODY: [200, 80],
  BRAKES: [350, 160],
  ELECTRONICS: [48, 130],
  PAINT: [300, 132],
  SPOILER: [78, 104],
};

function strokeFor(state: PartState) {
  if (state === "installed") return { stroke: VOLT, strokeDasharray: undefined, className: "glow" };
  if (state === "next") return { stroke: AMBER, strokeDasharray: "6 4", className: "" };
  return { stroke: MISSING, strokeDasharray: "5 5", className: "" };
}

export function GarageCar({ states, callouts = [], className = "" }: { states: Record<CarPartKey, PartState>; callouts?: Callout[]; className?: string }) {
  const s = (p: CarPartKey) => strokeFor(states[p]);
  const common = (p: CarPartKey) => ({ ...s(p), strokeWidth: 2.5, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const });
  const painted = states.PAINT === "installed";
  return (
    <svg viewBox="0 0 480 250" className={className} role="img" aria-hidden>
      <defs>
        <linearGradient id="paintFill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#78FAAE" stopOpacity="0.35" />
          <stop offset="1" stopColor="#0E3A2F" stopOpacity="0.6" />
        </linearGradient>
        <radialGradient id="floor" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#78FAAE" stopOpacity="0.28" />
          <stop offset="1" stopColor="#78FAAE" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="240" cy="200" rx="200" ry="14" fill="url(#floor)" />

      {/* PAINT: body fill */}
      <path d={BODY} fill={painted ? "url(#paintFill)" : "rgba(14,58,47,0.35)"} />
      {/* BODY: outline and windows */}
      <path d={BODY} {...common("BODY")} />
      <path d="M166 108 Q200 80 248 78 L248 108 Z M258 78 L300 78 Q332 82 352 106 L258 106 Z" {...common("BODY")} strokeWidth={2} />
      {/* SPOILER (bonus) */}
      <path d="M60 106 L104 102 M70 106 L72 114 M94 103 L96 111" {...common("SPOILER")} />
      {/* SEATS */}
      <path d="M222 106 L226 88 Q228 84 234 84 L238 84 Q242 86 240 92 L236 104 L254 104" {...common("SEATS")} strokeWidth={2} />
      {/* STEERING */}
      <circle cx="300" cy="96" r="9" {...common("STEERING")} strokeWidth={2} />
      <path d="M300 96 L292 104" {...common("STEERING")} strokeWidth={2} />
      {/* ENGINE */}
      <rect x="374" y="118" width="38" height="20" rx="4" {...common("ENGINE")} />
      <path d="M382 118 L382 112 M396 118 L396 112" {...common("ENGINE")} strokeWidth={2} />
      {/* HEADLIGHTS */}
      <path d="M424 120 L438 124 L438 132 L426 130 Z" {...common("HEADLIGHTS")} />
      {/* ELECTRONICS: tail light and dash */}
      <path d="M42 126 L54 124 L54 134 L42 136 Z M320 108 L344 108" {...common("ELECTRONICS")} />
      {/* CHASSIS */}
      <path d="M58 156 L422 156" {...common("CHASSIS")} strokeWidth={3} />
      {/* WHEELS + BRAKES */}
      {[130, 350].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="160" r="30" {...common("WHEELS")} fill="#04140f" strokeWidth={4} />
          <circle cx={cx} cy="160" r="12" {...common("BRAKES")} />
        </g>
      ))}

      {/* Callouts: label + leader line to the part */}
      {callouts.map((c, i) => {
        const [ax, ay] = ANCHOR[c.part];
        const lx = i % 2 === 0 ? Math.min(ax + 30, 380) : Math.max(ax - 120, 8);
        const ly = 22 + i * 4;
        const color = c.tone === "next" ? AMBER : c.tone === "installed" ? VOLT : "rgba(233,245,239,0.75)";
        return (
          <g key={c.part}>
            <path d={`M${lx + 4} ${ly + 22} L${ax} ${ay}`} stroke={color} strokeWidth="1" strokeDasharray="3 3" fill="none" />
            <text x={lx} y={ly} fill={color} fontSize="10" fontWeight="600" style={{ textTransform: "uppercase", letterSpacing: "0.08em" }}>{c.title}</text>
            <text x={lx} y={ly + 14} fill="rgba(233,245,239,0.85)" fontSize="10.5">{c.subtitle}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Dashed car outline for the entry screen. */
export function CarOutline({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 220" className={className} aria-hidden>
      <path d={BODY} fill="rgba(120,250,174,0.05)" stroke={VOLT} strokeWidth="2" strokeDasharray="6 5" />
      {[130, 350].map((cx) => <circle key={cx} cx={cx} cy="160" r="30" fill="#04140f" stroke={VOLT} strokeWidth="2" strokeDasharray="6 5" />)}
    </svg>
  );
}
