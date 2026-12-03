/**
 * Route map: a winding road with one stop per topic and the pilot's car at the
 * current stop. Pure SVG, laid out from the stage list (no fixed positions).
 */
import Link from "next/link";

export type MapStop = { key: string; label: string; sub: string; href: string; state: "done" | "current" | "todo" };

const COLS = 3;
const W = 900;
const ROW_H = 170;
const PAD_X = 120;
const TOP = 70;

function position(i: number): [number, number] {
  const row = Math.floor(i / COLS);
  const col = i % COLS;
  const step = (W - PAD_X * 2) / (COLS - 1);
  const x = PAD_X + (row % 2 === 0 ? col : COLS - 1 - col) * step;
  return [x, TOP + row * ROW_H];
}

function roadPath(points: [number, number][]) {
  if (points.length === 0) return "";
  let d = `M${points[0][0] - 80} ${points[0][1]} L${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    if (y0 === y1) d += ` L${x1} ${y1}`;
    else {
      const out = x0 > W / 2 ? 90 : -90; // bend outward at the row ends
      d += ` C${x0 + out} ${y0}, ${x1 + out} ${y1}, ${x1} ${y1}`;
    }
  }
  const last = points[points.length - 1];
  const dir = Math.floor((points.length - 1) / COLS) % 2 === 0 ? 1 : -1;
  return d + ` L${last[0] + dir * 70} ${last[1]}`;
}

function short(s: string, n = 22) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

export function RouteMap({ stops, startLabel, finishLabel, hereLabel }: { stops: MapStop[]; startLabel: string; finishLabel: string; hereLabel: string }) {
  const pts = stops.map((_, i) => position(i));
  const rows = Math.ceil(stops.length / COLS) || 1;
  const H = TOP + (rows - 1) * ROW_H + 80;
  const currentIdx = stops.findIndex((s) => s.state === "current");
  const doneUntil = currentIdx === -1 ? (stops.every((s) => s.state === "done") ? stops.length : 0) : currentIdx;
  const car = pts[currentIdx === -1 ? Math.max(0, doneUntil - 1) : currentIdx];
  const last = pts[pts.length - 1];
  const lastDir = Math.floor((pts.length - 1) / COLS) % 2 === 0 ? 1 : -1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={stops.map((s) => s.label).join(", ")}>
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0 L0 0 0 40" fill="none" stroke="rgba(120,250,174,0.05)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#grid)" rx="16" />
      {/* Road: asphalt, edge, centre line, driven part in green */}
      <path d={roadPath(pts)} fill="none" stroke="#0b2a22" strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" />
      <path d={roadPath(pts)} fill="none" stroke="rgba(233,245,239,0.12)" strokeWidth="36" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.4" />
      <path d={roadPath(pts)} fill="none" stroke="rgba(233,245,239,0.35)" strokeWidth="2" strokeDasharray="14 12" />
      {doneUntil > 0 && <path d={roadPath(pts.slice(0, doneUntil + (currentIdx === -1 ? 0 : 1)))} fill="none" stroke="#78FAAE" strokeWidth="5" strokeLinecap="round" opacity="0.7" className="glow" />}
      {pts.length > 0 && (
        <>
          <text x={pts[0][0] - 80} y={pts[0][1] - 26} fill="rgba(233,245,239,0.6)" fontSize="16" textAnchor="middle">{startLabel}</text>
          <text x={last[0] + lastDir * 70} y={last[1] - 26} fill="#78FAAE" fontSize="16" textAnchor="middle">🏁 {finishLabel}</text>
        </>
      )}
      {stops.map((s, i) => {
        const [x, y] = pts[i];
        const color = s.state === "done" ? "#78FAAE" : s.state === "current" ? "#ffb547" : "rgba(233,245,239,0.45)";
        return (
          <Link key={s.key} href={s.href}>
            <g className="cursor-pointer">
              <circle cx={x} cy={y} r="22" fill="#04140f" stroke={color} strokeWidth="4" strokeDasharray={s.state === "todo" ? "6 5" : undefined} />
              <text x={x} y={y + 7} fill={color} fontSize="20" fontWeight="700" textAnchor="middle">{s.state === "done" ? "✓" : i + 1}</text>
              <text x={x} y={y + 50} fill="rgba(233,245,239,0.95)" fontSize="19" fontWeight="600" textAnchor="middle">{short(s.label)}</text>
              <text x={x} y={y + 72} fill={color} fontSize="16" textAnchor="middle">{s.sub}</text>
            </g>
          </Link>
        );
      })}
      {car && (
        <g transform={`translate(${car[0] - 26} ${car[1] - 64})`}>
          <rect x="-14" y="-30" width={hereLabel.length * 9 + 24} height="24" rx="12" fill="#ffb547" />
          <text x="-2" y="-13" fill="#04140f" fontSize="14" fontWeight="700">{hereLabel}</text>
          <path d="M2 26 Q2 16 12 14 L22 13 Q30 4 40 4 L48 4 Q56 6 60 13 L68 15 Q72 17 72 26 Z" fill="#78FAAE" stroke="#04140f" strokeWidth="2" />
          <circle cx="18" cy="27" r="6" fill="#04140f" stroke="#78FAAE" strokeWidth="2" />
          <circle cx="56" cy="27" r="6" fill="#04140f" stroke="#78FAAE" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
