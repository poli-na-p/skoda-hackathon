/**
 * Side views of the Škoda models in config/skoda-models.json, facing right.
 * Each model has its own silhouette, windows, lights and wheels.
 * Placeholder drawings inspired by the eras of the cars, not official Škoda art.
 */
import skodaModels from "../../config/skoda-models.json";

type Art = {
  color: string;
  body: string;
  windows: string[];
  /** Rear and front wheel x. */
  wheels: [number, number];
  r: number;
  era: "classic" | "retro" | "modern" | "ev";
  head: string;
  tail: string;
  extra?: string;
  extraFill?: string;
  fenders?: string[];
  trim?: string;
};

const ART: Record<string, Art> = {
  popular: {
    color: "#1f3b2d",
    body: "M18 58 Q14 40 30 34 L58 32 Q62 14 80 12 L118 12 Q128 13 132 30 L178 34 Q186 36 186 50 L186 58 Z",
    windows: ["M66 30 Q68 18 80 17 L96 17 L96 30 Z", "M100 17 L116 17 Q124 18 126 30 L100 30 Z"],
    fenders: ["M20 63 Q24 44 45 44 Q66 44 70 63 Z", "M138 63 Q144 46 163 46 Q184 46 190 63 Z", "M66 60 L142 60 L142 64 L66 64 Z"],
    wheels: [45, 163], r: 11, era: "classic",
    head: "M178 36 a5 5 0 1 0 0.1 0 Z", tail: "M14 44 h4 v6 h-4 Z",
    extra: "M8 40 a9 9 0 1 0 0.1 0 Z", extraFill: "#111",
  },
  "octavia-1959": {
    color: "#e9dfc4",
    body: "M10 58 Q8 44 22 40 L52 38 Q62 20 82 18 L120 18 Q136 20 146 38 L182 42 Q192 46 190 58 Z",
    windows: ["M60 37 Q68 24 84 23 L100 23 L100 37 Z", "M104 23 L120 23 Q132 25 140 37 L104 37 Z"],
    wheels: [42, 160], r: 12, era: "retro",
    head: "M184 44 a4 4 0 1 0 0.1 0 Z", tail: "M10 46 h5 v5 h-5 Z", trim: "M16 49 L188 49",
  },
  "1000mb": {
    color: "#b23a32",
    body: "M8 58 L10 40 Q12 36 20 36 L48 35 L60 20 Q62 18 66 18 L128 18 Q132 18 134 21 L146 35 L184 37 Q192 38 192 46 L192 58 Z",
    windows: ["M54 34 L64 22 L94 22 L94 34 Z", "M98 22 L128 22 L140 34 L98 34 Z"],
    wheels: [40, 162], r: 12, era: "retro",
    head: "M184 40 h6 v6 h-6 Z", tail: "M9 42 h4 v7 h-4 Z", trim: "M12 47 L190 47",
    extra: "M16 39 h18 v2 h-18 Z M16 43 h18 v2 h-18 Z", extraFill: "#2a0f0d",
  },
  "110r": {
    color: "#e07b1f",
    body: "M8 58 Q8 46 18 44 L40 42 Q70 20 100 18 L118 18 Q130 20 140 36 L184 40 Q194 42 192 58 Z",
    windows: ["M50 40 Q76 24 100 22 L102 22 L102 40 Z", "M106 22 L116 22 Q126 24 134 38 L106 40 Z"],
    wheels: [40, 160], r: 12, era: "retro",
    head: "M184 42 h7 v5 h-7 Z", tail: "M9 46 h5 v5 h-5 Z",
    extra: "M30 50 L180 50 L180 53 L30 53 Z", extraFill: "#111",
  },
  favorit: {
    color: "#2f5d9e",
    body: "M14 60 L14 26 Q14 22 20 22 L26 20 L118 18 L150 38 L188 42 Q194 44 194 52 L194 60 Z",
    windows: ["M22 25 L58 22 L58 38 L20 38 Z", "M62 22 L112 21 L138 38 L62 38 Z"],
    wheels: [44, 160], r: 13, era: "modern",
    head: "M182 43 h11 v6 h-11 Z", tail: "M14 40 h5 v10 h-5 Z", trim: "M14 54 L194 54",
  },
  felicia: {
    color: "#7a1f2b",
    body: "M12 60 Q10 30 24 24 L40 20 L116 18 Q130 20 150 38 L184 42 Q194 46 192 60 Z",
    windows: ["M30 25 L60 22 L60 38 L24 38 Q24 30 30 25 Z", "M64 22 L114 22 Q126 24 142 38 L64 38 Z"],
    wheels: [44, 160], r: 13, era: "modern",
    head: "M180 44 Q188 44 191 49 L180 49 Z", tail: "M12 40 h5 v10 h-5 Z",
  },
  fabia: {
    color: "#c9ced3",
    body: "M12 60 Q10 28 22 22 L38 17 Q80 14 114 17 Q130 20 152 38 L184 42 Q194 46 192 60 Z",
    windows: ["M28 24 L62 20 L62 38 L22 38 Q22 29 28 24 Z", "M66 20 L112 20 Q126 23 144 38 L66 38 Z"],
    wheels: [44, 160], r: 13, era: "modern",
    head: "M178 43 Q188 42 191 48 L176 48 Z", tail: "M12 34 h5 v12 h-5 Z",
  },
  octavia: {
    color: "#0e3a2f",
    body: "M8 58 Q8 44 18 42 L36 40 Q60 22 80 20 L120 20 Q134 22 150 38 L186 42 Q194 44 194 58 Z",
    windows: ["M44 39 Q62 26 80 25 L98 25 L98 39 Z", "M102 25 L118 25 Q130 27 142 39 L102 39 Z"],
    wheels: [42, 160], r: 13, era: "modern",
    head: "M178 43 Q190 42 193 48 L176 48 Z", tail: "M8 44 h8 v6 h-8 Z",
  },
  superb: {
    color: "#20252b",
    body: "M4 58 Q4 44 14 42 L34 40 Q58 22 80 20 L124 20 Q138 22 154 38 L188 42 Q196 44 196 58 Z",
    windows: ["M42 39 Q60 26 80 25 L102 25 L102 39 Z", "M106 25 L122 25 Q134 27 146 39 L106 39 Z"],
    wheels: [40, 162], r: 13, era: "modern",
    head: "M180 43 Q192 42 195 48 L178 48 Z", tail: "M4 44 h10 v5 h-10 Z", trim: "M40 40 L148 40",
  },
  kodiaq: {
    color: "#3b6e4f",
    body: "M8 60 L8 34 Q8 26 18 24 L30 14 L130 12 Q140 13 156 30 L186 34 Q194 36 194 46 L194 60 Z",
    windows: ["M32 18 L64 16 L64 30 L22 30 Z", "M68 16 L100 15 L100 30 L68 30 Z", "M104 15 L128 15 Q138 17 148 30 L104 30 Z"],
    wheels: [44, 160], r: 15, era: "modern",
    head: "M180 36 L193 38 L193 42 L178 41 Z", tail: "M8 32 h6 v8 h-6 Z",
    extra: "M34 9 L128 8 L128 11 L34 12 Z M8 54 L194 54 L194 60 L8 60 Z", extraFill: "#1b1f1d",
  },
  enyaq: {
    color: "#78c5a3",
    body: "M8 60 L8 36 Q8 28 18 26 L34 16 Q60 10 100 10 L124 12 Q140 16 158 32 L188 36 Q196 38 196 48 L196 60 Z",
    windows: ["M36 19 Q60 14 80 14 L80 30 L26 30 Z", "M84 14 L122 15 Q134 18 148 30 L84 30 Z"],
    wheels: [44, 162], r: 15, era: "ev",
    head: "M176 37 L195 40 L195 42 L176 40 Z", tail: "M8 34 L40 33 L40 35 L8 36 Z",
    extra: "M188 42 h6 v12 h-6 Z M8 54 L196 54 L196 60 L8 60 Z", extraFill: "#101a16",
  },
  elroq: {
    color: "#d8e44a",
    body: "M12 60 L12 34 Q12 26 22 24 L36 14 L124 12 Q138 14 152 30 L184 34 Q192 36 192 46 L192 60 Z",
    windows: ["M38 17 L72 15 L72 29 L28 29 Z", "M76 15 L122 15 Q134 17 144 29 L76 29 Z"],
    wheels: [44, 158], r: 15, era: "ev",
    head: "M172 35 L191 38 L191 40 L172 38 Z", tail: "M12 32 L30 31 L30 33 L12 34 Z",
    extra: "M12 54 L192 54 L192 60 L12 60 Z", extraFill: "#141614",
  },
  vision: {
    color: "#e8ecef",
    body: "M4 58 Q4 48 16 46 L50 42 Q80 18 110 16 Q140 16 164 36 L192 44 Q198 48 196 58 Z",
    windows: ["M58 41 Q82 23 110 21 Q132 21 152 38 Z"],
    wheels: [44, 162], r: 14, era: "ev",
    head: "M166 40 L195 47 L195 49 L166 42 Z", tail: "M4 48 L40 45 L40 47 L4 50 Z",
  },
};

const MODELS = skodaModels.models as { key: string; name: string; year: string; asset: string }[];

export function modelInfo(key: string) {
  const m = MODELS.find((x) => x.key === key) ?? MODELS[0];
  return { ...m, color: (ART[m.key] ?? ART.popular).color };
}

function Wheel({ x, y, r, era }: { x: number; y: number; r: number; era: Art["era"] }) {
  const spokes = era === "classic" ? 10 : era === "retro" ? 0 : 5;
  return (
    <g className="wheel" style={{ transformOrigin: `${x}px ${y}px` }}>
      <circle cx={x} cy={y} r={r} fill="#121212" />
      <circle cx={x} cy={y} r={r * 0.62} fill={era === "retro" ? "#d9d9d9" : era === "ev" ? "#2b2f33" : "#a8adb3"} />
      {era === "retro" && <circle cx={x} cy={y} r={r * 0.3} fill="#8d9399" />}
      {Array.from({ length: spokes }, (_, i) => {
        const a = (i / spokes) * Math.PI * 2;
        return <line key={i} x1={x} y1={y} x2={x + Math.cos(a) * r * 0.6} y2={y + Math.sin(a) * r * 0.6} stroke={era === "classic" ? "#ddd" : era === "ev" ? "#9aa3ab" : "#6b7177"} strokeWidth={era === "classic" ? 0.8 : 2} />;
      })}
      <circle cx={x} cy={y} r={r * 0.14} fill="#444" />
    </g>
  );
}

export function SkodaCar({ modelKey, className = "", highlight = false, color }: { modelKey: string; className?: string; highlight?: boolean; color?: string }) {
  const m = modelInfo(modelKey);
  const a = ART[m.key] ?? ART.popular;
  const [rx, frontX] = a.wheels;
  const wy = a.era === "classic" || a.r >= 13 ? 62 : 60;
  return (
    <svg viewBox="0 0 200 76" className={className} role="img" aria-label={`Škoda ${m.name} ${m.year}`}>
      <ellipse cx="100" cy="73" rx="92" ry="3" fill="#000" opacity="0.35" />
      <path d={a.body} fill={color ?? a.color} stroke={highlight ? "#78FAAE" : "#0a0f0d"} strokeWidth={highlight ? 2 : 1} />
      {a.windows.map((w, i) => <path key={i} d={w} fill="#9fc3d4" stroke="#0a0f0d" strokeWidth="0.8" opacity="0.9" />)}
      {a.trim && <path d={a.trim} stroke="#e5e7eb" strokeWidth="1.2" opacity="0.8" />}
      {a.extra && <path d={a.extra} fill={a.extraFill ?? "#111"} />}
      <path d={a.head} fill="#fff6c2" />
      <path d={a.tail} fill="#e3342f" />
      {a.era !== "classic" && (
        <>
          <circle cx={rx} cy={wy} r={a.r + 2.5} fill="#0a0f0d" />
          <circle cx={frontX} cy={wy} r={a.r + 2.5} fill="#0a0f0d" />
        </>
      )}
      {a.fenders?.map((f, i) => <path key={i} d={f} fill={color ?? a.color} stroke="#0a0f0d" strokeWidth="1" />)}
      <Wheel x={rx} y={wy} r={a.r} era={a.era} />
      <Wheel x={frontX} y={wy} r={a.r} era={a.era} />
    </svg>
  );
}
