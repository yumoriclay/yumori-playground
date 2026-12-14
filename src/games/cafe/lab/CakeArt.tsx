import { memo, useId } from 'react';
import IngIcon from '../cook/IngIcon';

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
          <ellipse cx={150} cy={118 - l * 8} rx={56 + l * 34} ry={13 + l * 7} fill={color} />
          <ellipse cx={136} cy={114 - l * 8} rx={18 + l * 10} ry={4} fill="#fff" opacity={0.45} />
        </g>
      )}
      <path d="M58 110 C 60 170 105 192 150 192 C 195 192 240 170 242 110 C 220 128 80 128 58 110 Z" fill="#f4eefe" {...S} />
      <path d="M78 140 C 100 168 130 176 150 176" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={0.8} />
      <path d="M58 110 C 80 128 220 128 242 110" fill="none" {...S} />
    </svg>
  );
});

/* ───────────── the bowl from above, while stirring ───────────── */
export const BowlTop = memo(function BowlTop({ color, angle, lumps, progress }: { color: string; angle: number; lumps: number; progress: number }) {
  const swirl = `M150 105 m-4 0 a 4 4 0 1 1 8 0 a 12 12 0 1 1 -24 0 a 22 22 0 1 1 44 0 a 34 34 0 1 1 -68 0 a 46 46 0 1 1 92 0`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bench-svg" aria-hidden>
      <circle cx={150} cy={108} r={96} fill="#e9d6f0" opacity={0.5} />
      <circle cx={150} cy={105} r={94} fill="#f4eefe" {...S} />
      <circle cx={150} cy={105} r={80} fill="#dcd2f3" stroke="#e6dcf7" strokeWidth={4} />
      <circle cx={150} cy={105} r={74} fill={color} />
      <g transform={`rotate(${(angle * 180) / Math.PI} 150 105)`} opacity={0.35 + progress * 0.4}>
        <path d={swirl} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
      </g>
      {Array.from({ length: 9 }, (_, i) => {
        const a = i * 2.4 + angle * 0.6;
        const r = 18 + (i % 4) * 14;
        return <circle key={i} cx={150 + Math.cos(a) * r} cy={105 + Math.sin(a) * r} r={4 + (i % 3)} fill={blend(color, '#fff8ea', 0.6)} stroke={blend(color, O, 0.25)} strokeWidth={1.5} opacity={lumps} />;
      })}
    </svg>
  );
});

/* ───────────── pouring batter into the tin ───────────── */
export const MoldPour = memo(function MoldPour({ level, pouring, color, target }: { level: number; pouring: boolean; color: string; target: number }) {
  const l = Math.max(0, Math.min(1, level));
  const bottom = 186;
  const top = 128;
  const surf = bottom - (bottom - top) * l;
  const ty = bottom - (bottom - top) * target;
  const id = useId();
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bench-svg" aria-hidden>
      <ellipse cx={150} cy={196} rx={90} ry={9} fill="#e9d6f0" opacity={0.6} />
      {/* the tin */}
      <path d={`M88 ${top} L88 ${bottom} C 110 ${bottom + 12} 190 ${bottom + 12} 212 ${bottom} L212 ${top}`} fill="#eef0f6" {...S} />
      <defs>
        <clipPath id={`tin${id}`}><path d={`M90 ${top} L90 ${bottom} C 110 ${bottom + 10} 190 ${bottom + 10} 210 ${bottom} L210 ${top} Z`} /></clipPath>
      </defs>
      <g clipPath={`url(#tin${id})`}>
        <rect x={86} y={surf} width={130} height={80} fill={color} />
        <ellipse cx={150} cy={surf} rx={61} ry={10} fill={blend(color, '#ffffff', 0.25)} />
      </g>
      <ellipse cx={150} cy={top} rx={62} ry={11} fill="none" {...S} />
      <line x1={80} x2={220} y1={ty} y2={ty} stroke="#ff8fb1" strokeWidth={2.5} strokeDasharray="6 5" />
      {/* the bowl tipping over it */}
      <g transform={`rotate(${pouring ? -38 : -12} 118 64)`} style={{ transition: 'transform 0.35s ease' }}>
        <path d="M60 50 C 62 92 92 104 118 104 C 144 104 174 92 176 50 Z" fill="#f4eefe" {...S} />
        <ellipse cx={118} cy={50} rx={58} ry={13} fill={color} {...S} />
      </g>
      {pouring && l < 1 && <path d={`M146 82 C 150 100 152 ${surf - 30} 152 ${surf}`} fill="none" stroke={color} strokeWidth={10} strokeLinecap="round" className="bench-stream" />}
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
      <rect x={104} y={150} width={92} height={14} rx={3} fill="#c9cbd6" stroke={O} strokeWidth={2.5} />
      <path d={`M106 150 L106 ${150 - ch + sink} C 120 ${150 - ch - 10 + sink * 1.4} 180 ${150 - ch - 10 + sink * 1.4} 194 ${150 - ch + sink} L194 150 Z`} fill={cake} stroke={O} strokeWidth={2.5} />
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
  toppings: { id: string; x: number; y: number; key?: string | number }[];
}

export const CakeSvg = memo(function CakeSvg({ look, showSlots }: { look: CakeLook; showSlots?: boolean }) {
  const { cx, cy, rx, ry } = TOP;
  const cells = typeof look.cells === 'number' ? CELLS.map((_, i) => i).filter((i) => i / CELLS.length < (look.cells as number)) : look.cells;
  const swirls = typeof look.swirls === 'number' ? SWIRLS.map((_, i) => i).filter((i) => i < (look.swirls as number)) : look.swirls;
  const full = cells.length >= CELLS.length * 0.95;
  const shade = blend(look.cream, O, 0.12);
  const id = useId();
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bench-svg" aria-hidden>
      <ellipse cx={150} cy={172} rx={128} ry={30} fill="#fff" {...S} />
      <ellipse cx={150} cy={170} rx={104} ry={21} fill="#f4eefe" />
      <path d={`M${cx - rx} ${cy} L${cx - rx} ${cy + 50} C ${cx - rx} ${cy + 50 + ry * 1.05} ${cx + rx} ${cy + 50 + ry * 1.05} ${cx + rx} ${cy + 50} L${cx + rx} ${cy} Z`} fill={look.sponge} {...S} />
      <path d={`M${cx - rx} ${cy + 26} C ${cx - rx} ${cy + 26 + ry} ${cx + rx} ${cy + 26 + ry} ${cx + rx} ${cy + 26}`} fill="none" stroke={look.cream} strokeWidth={7} />
      <defs>
        <clipPath id={`top${id}`}><ellipse cx={cx} cy={cy} rx={rx} ry={ry} /></clipPath>
      </defs>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={blend(look.sponge, '#fff', 0.15)} {...S} />
      <g clipPath={`url(#top${id})`}>
        {full ? <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={look.cream} /> : cells.map((i) => <ellipse key={i} cx={CELLS[i].x} cy={CELLS[i].y} rx={24} ry={15} fill={look.cream} />)}
        {cells.length > 0 && <ellipse cx={cx - 30} cy={cy - 12} rx={26} ry={6} fill="#fff" opacity={0.4} />}
      </g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" {...S} />
      {showSlots && SWIRLS.map((p, i) => !swirls.includes(i) && <circle key={`s${i}`} cx={p.x} cy={p.y} r={7} fill="none" stroke="#ff8fb1" strokeWidth={2} strokeDasharray="3 3" />)}
      {swirls.map((i) => (
        <g key={i} transform={`translate(${SWIRLS[i].x} ${SWIRLS[i].y})`} className="bench-swirl">
          <ellipse cx={0} cy={2} rx={11} ry={7} fill={look.cream} stroke={shade} strokeWidth={2} />
          <ellipse cx={0} cy={-3} rx={7} ry={5} fill={look.cream} stroke={shade} strokeWidth={2} />
          <circle cx={0} cy={-8} r={3} fill={look.cream} stroke={shade} strokeWidth={1.5} />
        </g>
      ))}
    </svg>
  );
});

/** one topping in the HTML layer (sprinkles are a little scatter of dots) */
export function Topping({ id }: { id: string }) {
  if (id === 'sprinkles') {
    const c = ['#ff8fb1', '#8fd3f7', '#ffd36b', '#a6d98c', '#c9a6f0'];
    return (
      <svg viewBox="-20 -20 40 40" width="100%" height="100%" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => {
          const a = i * 2.1;
          const r = 4 + (i % 3) * 5;
          return <rect key={i} x={Math.cos(a) * r - 3} y={Math.sin(a) * r - 1.2} width={6} height={2.4} rx={1.2} fill={c[i % c.length]} transform={`rotate(${i * 40} ${Math.cos(a) * r} ${Math.sin(a) * r})`} />;
        })}
      </svg>
    );
  }
  return <IngIcon id={id} size="100%" />;
}

/** a finished cake (result screen, creation gallery) */
export function CakeView({ look, className = '' }: { look: CakeLook; className?: string }) {
  return (
    <div className={`bench-stage cake-view ${className}`}>
      <CakeSvg look={look} />
      {look.toppings.map((p, i) => (
        <span key={p.key ?? i} className="bench-topping still" style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}>
          <Topping id={p.id} />
        </span>
      ))}
    </div>
  );
}
