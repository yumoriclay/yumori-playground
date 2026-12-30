import { memo, useId } from 'react';
import { Rosette, Toppings, type Placed } from './toppingArt';

/**
 * Drawings for the cake bench. Every scene uses the same 300×210 box, so the
 * HTML layers on top (falling ingredients, toppings, the piping bag) can be
 * placed with the same coordinates.
 */
export const W = 300;
export const H = 210;
const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export function blend(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

/** colour of the sponge after baking for `d` (0 raw … 1 burnt) */
export const bakedColor = (batter: string, d: number) =>
  d <= 0 ? batter : d < 0.85 ? blend(batter, '#e9b56a', Math.min(1, d / 0.85) * 0.4) : blend(blend(batter, '#e9b56a', 0.4), '#8a5a3c', Math.min(1, (d - 0.85) / 0.3));

/* ───────────── the mixing bowl, seen from the front ───────────── */
export const BowlFront = memo(function BowlFront({ level, color }: { level: number; color: string }) {
  const id = useId();
  const l = Math.max(0, Math.min(1, level));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bench-svg" aria-hidden>
      <ellipse cx={150} cy={196} rx={110} ry={10} fill="#e9d6f0" opacity={0.6} />
      <defs>
        <clipPath id={`rim${id}`}><ellipse cx={150} cy={110} rx={92} ry={22} /></clipPath>
      </defs>
      <ellipse cx={150} cy={110} rx={92} ry={22} fill="#dcd2f3" {...S} />
      {l > 0 && (
        <g clipPath={`url(#rim${id})`}>
          <ellipse cx={150} cy={118 - l * 8} rx={56 + l * 34} ry={13 + l * 7} fill={color} className="bowl-fill" />
          <ellipse className="bowl-fill" cx={136} cy={114 - l * 8} rx={18 + l * 10} ry={4} fill="#fff" opacity={0.45} />
        </g>
      )}
      <path d="M58 110 C 60 170 105 192 150 192 C 195 192 240 170 242 110 C 220 128 80 128 58 110 Z" fill="#f4eefe" {...S} />
      <path d="M78 140 C 100 168 130 176 150 176" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={0.8} />
      <path d="M58 110 C 80 128 220 128 242 110" fill="none" {...S} />
    </svg>
  );
});

/* ───────────── the oven ───────────── */
export const OvenView = memo(function OvenView({ temp, d, running, batter }: { temp: number; d: number; running: boolean; batter: string }) {
  const rise = Math.min(1, d / 0.7) * (temp <= 150 ? 0.7 : temp >= 200 ? 0.9 : 1);
  const sink = temp <= 150 && d > 0.6 ? Math.min(6, (d - 0.6) * 20) : 0;
  const cake = bakedColor(batter, d);
  const glow = running ? 0.12 + ((temp - 150) / 50) * 0.3 : 0;
  const ch = 14 + rise * 26;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bench-svg" aria-hidden>
      <rect x={36} y={14} width={228} height={186} rx={26} fill="#ffd9e6" {...S} />
      <rect x={52} y={26} width={196} height={22} rx={11} fill="#fff4f8" stroke={O} strokeWidth={2.5} />
      {[0, 1, 2].map((i) => <circle key={i} cx={74 + i * 24} cy={37} r={6} fill={i === 1 ? '#ffc93a' : '#fff'} stroke={O} strokeWidth={2} />)}
      <rect x={58} y={60} width={184} height={118} rx={18} fill="#5b4560" {...S} />
      {/* heating coils */}
      <path d="M72 168 Q 84 160 96 168 T 120 168 T 144 168 T 168 168 T 192 168 T 216 168 T 230 168" fill="none" stroke={running ? '#ff8a5c' : '#8d7a92'} strokeWidth={3} />
      {/* the tin and the cake rising */}
      <g className="oven-tin"><rect x={104} y={150} width={92} height={14} rx={3} fill="#c9cbd6" stroke={O} strokeWidth={2.5} />
      <path d={`M106 150 L106 ${150 - ch + sink} C 120 ${150 - ch - 10 + sink * 1.4} 180 ${150 - ch - 10 + sink * 1.4} 194 ${150 - ch + sink} L194 150 Z`} fill={cake} stroke={O} strokeWidth={2.5} /></g>
      <rect x={58} y={60} width={184} height={118} rx={18} fill="#ff9a4a" opacity={glow} className={running ? 'oven-glow' : ''} />
      <rect x={70} y={68} width={50} height={8} rx={4} fill="#fff" opacity={0.25} />
      {d > 0.98 && <g className="bench-smoke">{[0, 1, 2].map((i) => <circle key={i} cx={130 + i * 20} cy={92 - i * 6} r={10 + i * 3} fill="#7d6b7f" opacity={0.5} />)}</g>}
    </svg>
  );
});

/* ───────────── the cake: cream, swirls and (as HTML) toppings ───────────── */
export const TOP = { cx: 150, cy: 92, rx: 92, ry: 40 };

/** spots the cream can spread to */
export const CELLS: { x: number; y: number }[] = (() => {
  const out: { x: number; y: number }[] = [];
  for (let y = -32; y <= 32; y += 14) {
    for (let x = -80; x <= 80; x += 22) {
      if ((x / (TOP.rx * 0.84)) ** 2 + (y / (TOP.ry * 0.84)) ** 2 <= 1) out.push({ x: TOP.cx + x, y: TOP.cy + y });
    }
  }
  return out;
})();
/** places for piped swirls around the edge */
export const SWIRLS: { x: number; y: number }[] = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 + Math.PI / 10;
  return { x: TOP.cx + Math.cos(a) * TOP.rx * 0.86, y: TOP.cy + Math.sin(a) * TOP.ry * 0.82 };
});

/** where a point is on the cake top: 0 centre, 1 the edge */
export const onTop = (x: number, y: number) => Math.hypot((x - TOP.cx) / TOP.rx, (y - TOP.cy) / TOP.ry);

export interface CakeLook {
  sponge: string;
  cream: string;
  /** spread cream spots (indexes into CELLS) or a 0..1 amount */
  cells: number[] | number;
  swirls: number[] | number;
  /** cream smoothed down the side */
  side?: number;
  /** piped border, one per place in SWIRLS: size and nozzle (0 size: nothing there) */
  pipes?: { s: number; k: number }[];
  toppings: Placed[];
}

export const CakeSvg = memo(function CakeSvg({ look, showSlots }: { look: CakeLook; showSlots?: boolean }) {
  const { cx, cy, rx, ry } = TOP;
  const cells = typeof look.cells === 'number' ? CELLS.map((_, i) => i).filter((i) => i / CELLS.length < (look.cells as number)) : look.cells;
  const swirls = typeof look.swirls === 'number' ? SWIRLS.map((_, i) => i).filter((i) => i < (look.swirls as number)) : look.swirls;
  const full = cells.length >= CELLS.length * 0.95;
  const shade = blend(look.cream, O, 0.12);
  const id = useId();
  const wall = `M${cx - rx} ${cy} L${cx - rx} ${cy + 50} C ${cx - rx} ${cy + 50 + ry * 1.05} ${cx + rx} ${cy + 50 + ry * 1.05} ${cx + rx} ${cy + 50} L${cx + rx} ${cy} Z`;
  const lip = (d: number) => `M${cx - rx} ${cy + d} C ${cx - rx} ${cy + d + ry * 1.2} ${cx + rx} ${cy + d + ry * 1.2} ${cx + rx} ${cy + d}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bench-svg" aria-hidden>
      <ellipse cx={150} cy={172} rx={128} ry={30} fill="#fff" {...S} />
      <ellipse cx={150} cy={170} rx={104} ry={21} fill="#f4eefe" />
      <path d={wall} fill={look.side ? look.cream : look.sponge} />
      <path d={`M${cx - rx} ${cy + 26} C ${cx - rx} ${cy + 26 + ry} ${cx + rx} ${cy + 26 + ry} ${cx + rx} ${cy + 26}`} fill="none" stroke={look.cream} strokeWidth={7} clipPath={`url(#wall${id})`} />
      {look.side ? <g clipPath={`url(#wall${id})`} fill="none" stroke={shade} strokeWidth={1.4} opacity={0.45}>{[15, 26, 37].map((d) => <path key={d} d={lip(d)} />)}<rect x={cx + rx - 60} y={cy} width={62} height={100} fill={`url(#shade${id})`} stroke="none" /></g> : null}
      <path d={wall} fill="none" {...S} />
      <defs>
        <linearGradient id={`shade${id}`}><stop offset="0" stopColor={shade} stopOpacity={0} /><stop offset="1" stopColor={shade} /></linearGradient>
        <clipPath id={`wall${id}`}><path d={wall} /></clipPath>
        <clipPath id={`top${id}`}><ellipse cx={cx} cy={cy} rx={rx} ry={ry} /></clipPath>
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={blend(look.sponge, '#ffffff', 0.15)} {...S} />
      <g clipPath={`url(#top${id})`}>
        {full ? <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={look.cream} /> : cells.map((i) => <ellipse key={i} cx={CELLS[i].x} cy={CELLS[i].y} rx={24} ry={15} fill={look.cream} />)}
        {cells.length > 0 && <ellipse cx={cx - 30} cy={cy - 12} rx={26} ry={6} fill="#fff" opacity={0.4} />}
      </g>
      {look.side ? <path d={`M${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`} fill="none" {...S} /> : <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" {...S} />}
      {look.side ? <path d={`M${cx - rx} ${cy} C ${cx - rx + 2} ${cy + 14} ${cx - rx + 10} ${cy + 26} ${cx - 62} ${cy + 36} S ${cx - 44} ${cy + 36} ${cx - 34} ${cy + 43} S ${cx - 16} ${cy + 44} ${cx - 4} ${cy + 49} S ${cx + 18} ${cy + 43} ${cx + 32} ${cy + 44} S ${cx + 48} ${cy + 34} ${cx + 62} ${cy + 36} S ${cx + rx - 3} ${cy + 16} ${cx + rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx - rx} ${cy} Z`} fill={blend(look.cream, O, 0.06)} stroke={blend(look.cream, O, 0.38)} strokeWidth={1.7} strokeLinejoin="round" /> : null}
      {showSlots && SWIRLS.map((p, i) => !swirls.includes(i) && <circle key={`s${i}`} cx={p.x} cy={p.y} r={7} fill="none" stroke="#ff8fb1" strokeWidth={2} strokeDasharray="3 3" />)}
      {look.pipes ? SWIRLS.map((p, i) => ({ ...p, ...(look.pipes![i] ?? { s: 0, k: 0 }), i })).filter((p) => p.s > 0).sort((a, b) => a.y - b.y).map((p) => (
        <g key={p.i} transform={`translate(${p.x} ${p.y}) scale(${p.s})`}><ellipse cx={1.5} cy={2.5} rx={16} ry={6} fill={O} opacity={0.14} /><Rosette c={look.cream} d={blend(look.cream, O, 0.4)} k={p.k} /></g>
      )) : swirls.map((i) => (
        <g key={i} transform={`translate(${SWIRLS[i].x} ${SWIRLS[i].y})`} className="bench-swirl">
          <ellipse cx={0} cy={2} rx={11} ry={7} fill={look.cream} stroke={shade} strokeWidth={2} />
          <ellipse cx={0} cy={-3} rx={7} ry={5} fill={look.cream} stroke={shade} strokeWidth={2} />
          <circle cx={0} cy={-8} r={3} fill={look.cream} stroke={shade} strokeWidth={1.5} />
        </g>
      ))}
      <Toppings list={look.toppings} soft={cells.length ? look.cream : null} shade={blend(look.cream, O, 0.3)} />
    </svg>
  );
});

/** a finished cake (result screen, creation gallery) */
export function CakeView({ look, className = '' }: { look: CakeLook; className?: string }) {
  return (
    <div className={`bench-stage cake-view ${className}`}>
      <CakeSvg look={look} />
    </div>
  );
}
