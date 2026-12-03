/**
 * Small side-view car per Škoda model, for the leaderboard and races.
 * Placeholder art drawn from simple shapes, not official Škoda assets.
 */
import skodaModels from "../../config/skoda-models.json";

type Shape = { body: string; cabin: string; color: string };

const SHAPES: Record<string, Omit<Shape, "color">> = {
  "classic-small": { body: "M6 30 Q8 22 18 21 L72 21 Q84 22 86 30 L86 34 L6 34 Z", cabin: "M24 21 Q30 9 44 9 Q58 9 64 21 Z" },
  "classic-sedan": { body: "M4 30 Q6 23 16 22 L78 22 Q88 23 90 30 L90 34 L4 34 Z", cabin: "M26 22 Q32 11 46 11 Q62 11 68 22 Z" },
  coupe: { body: "M4 30 Q6 24 16 23 L80 23 Q90 25 92 31 L92 34 L4 34 Z", cabin: "M30 23 Q40 12 54 12 Q64 13 74 23 Z" },
  hatch: { body: "M6 30 Q8 23 16 22 L82 22 L86 30 L86 34 L6 34 Z", cabin: "M24 22 L34 11 L72 11 L82 22 Z" },
  liftback: { body: "M4 30 Q6 23 14 22 L84 22 Q92 24 92 30 L92 34 L4 34 Z", cabin: "M24 22 L36 11 L64 11 L84 22 Z" },
  suv: { body: "M4 29 Q5 20 14 19 L84 19 Q92 20 92 28 L92 34 L4 34 Z", cabin: "M20 19 L28 8 L74 8 L84 19 Z" },
  concept: { body: "M2 31 Q10 22 30 20 L80 20 Q94 24 94 31 L94 34 L2 34 Z", cabin: "M26 20 Q44 6 66 10 L82 20 Z" },
};

const COLORS = ["#78FAAE", "#4ba82e", "#0e3a2f", "#c0c6cc", "#e0b04b", "#3d8bfd", "#d9534f", "#f1f1f1", "#6c757d", "#14b8a6", "#a3e635", "#f59e0b", "#e879f9"];

const MODELS = skodaModels.models as { key: string; name: string; year: string; asset: string }[];

export function modelInfo(key: string) {
  const i = Math.max(0, MODELS.findIndex((m) => m.key === key));
  return { ...MODELS[i], color: COLORS[i % COLORS.length] };
}

export function SkodaCar({ modelKey, className = "", highlight = false }: { modelKey: string; className?: string; highlight?: boolean }) {
  const m = modelInfo(modelKey);
  const s = SHAPES[m.asset] ?? SHAPES.hatch;
  return (
    <svg viewBox="0 0 96 44" className={className} role="img" aria-label={`Škoda ${m.name} ${m.year}`}>
      <path d={s.cabin} fill="#0b1f1a" stroke={m.color} strokeWidth="1.5" opacity="0.9" />
      <path d={s.body} fill={m.color} stroke={highlight ? "#fff" : "#062018"} strokeWidth={highlight ? 2 : 1} />
      <circle cx="24" cy="35" r="6" fill="#111" stroke="#9ca3af" strokeWidth="2" />
      <circle cx="72" cy="35" r="6" fill="#111" stroke="#9ca3af" strokeWidth="2" />
    </svg>
  );
}
