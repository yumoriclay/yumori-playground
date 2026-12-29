/**
 * Cake Studio for Sweet Tower Stack: everything a player can choose besides
 * the cake flavour, plus the SVG drawing of a decorated tower. The same
 * drawing code is used in the game, in previews and in the saved photo.
 */
import './stack.css';
import { memo, type ReactElement } from 'react';
import type { Progress } from '../../services/progress';
import { hasExtra } from '../../data/specials';
import { Art } from '../../assets/art/art';
import { DESIGNS, layerColor } from './designs';
import { LayerBody } from './layerBody';

const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
export const LH = 26; // layer height

export type DecoSlot = 'kind' | 'shape' | 'cream' | 'sprinkle' | 'topper' | 'plate' | 'scene';
export const DECO_SLOTS: DecoSlot[] = ['kind', 'shape', 'cream', 'sprinkle', 'topper', 'plate', 'scene'];
export type CakeLook = Partial<Record<DecoSlot, string>>;

export interface DecoItem {
  id: string;
  slot: DecoSlot;
  /** price in stars (0 = free, unless `best`, `streak` or `special` is set) */
  cost: number;
  /** opens at this tower height */
  best?: number;
  /** opens at this perfect streak */
  streak?: number;
  /** comes from a secret packaging code */
  special?: string;
  color?: string;
}

const item = (slot: DecoSlot, id: string, cost = 0, more: Partial<DecoItem> = {}): DecoItem => ({ id, slot, cost, ...more });

/** the first item of each slot is the free default */
export const DECO: DecoItem[] = [
  item('kind', 'cake'),
  item('kind', 'jelly'),
  item('kind', 'pudding', 2),
  item('kind', 'pancake', 3),
  item('kind', 'macaron', 4),
  item('kind', 'mochi', 5),
  item('kind', 'cookie', 0, { best: 10 }),
  item('kind', 'icecream', 0, { best: 18 }),

  item('shape', 'soft'),
  item('shape', 'block'),
  item('shape', 'round', 2),
  item('shape', 'wavy', 3),
  item('shape', 'cloud', 3),
  item('shape', 'gem', 0, { streak: 4 }),

  item('cream', 'classic'),
  item('cream', 'milk', 0, { color: '#fffaf0' }),
  item('cream', 'berry', 2, { color: '#ff9fbd' }),
  item('cream', 'mint', 2, { color: '#a8e6cf' }),
  item('cream', 'lavender', 2, { color: '#c9b3ff' }),
  item('cream', 'choco', 3, { color: '#8a5a44' }),
  item('cream', 'sky', 3, { color: '#a9dcff' }),
  item('cream', 'golden', 0, { color: '#ffd34d', best: 25 }),

  item('sprinkle', 'none'),
  item('sprinkle', 'confetti'),
  item('sprinkle', 'pearls', 3),
  item('sprinkle', 'hearts', 4),
  item('sprinkle', 'chips', 3),
  item('sprinkle', 'petals', 4),
  item('sprinkle', 'stars', 0, { best: 15 }),

  item('topper', 'cherry'),
  item('topper', 'strawberry'),
  item('topper', 'candles', 3),
  item('topper', 'ribbon', 4),
  item('topper', 'starRainbow', 5),
  item('topper', 'balloon', 5),
  item('topper', 'yumoriMini', 0, { streak: 5 }),
  item('topper', 'crown', 0, { special: 'royal' }),
  item('topper', 'bunny', 0, { special: 'bunny' }),
  item('topper', 'teacup', 0, { special: 'artisan' }),
  item('topper', 'moon', 0, { special: 'starlight' }),

  item('plate', 'white'),
  item('plate', 'lace', 3),
  item('plate', 'wood', 3),
  item('plate', 'flower', 4),
  item('plate', 'cloud', 5),
  item('plate', 'gold', 0, { best: 20 }),

  item('scene', 'kitchen'),
  item('scene', 'bakery', 0, { best: 8 }),
  item('scene', 'picnic', 6),
  item('scene', 'night', 8),
];

export const slotItems = (slot: DecoSlot) => DECO.filter((d) => d.slot === slot);
export const defaultDeco = (slot: DecoSlot) => slotItems(slot)[0].id;
export const decoKey = (d: { slot: string; id: string }) => `${d.slot}:${d.id}`;

export function ownsDeco(p: Progress, d: DecoItem) {
  // the pack check also covers codes redeemed before toppers existed
  if (d.special) return hasExtra(p, decoKey(d)) || !!p.extras.packs[d.special];
  if (d.best) return Math.max(p.stack.best, p.stack.tallest ?? 0) >= d.best;
  if (d.streak) return p.stack.bestStreak >= d.streak;
  return d.cost === 0 || (p.stack.decoOwned ?? []).includes(decoKey(d));
}

/** the saved look with unknown or missing choices replaced by the default */
export function fullLook(look: CakeLook | undefined): Record<DecoSlot, string> {
  const out = {} as Record<DecoSlot, string>;
  DECO_SLOTS.forEach((s) => {
    const id = look?.[s];
    out[s] = id && DECO.some((d) => d.slot === s && d.id === id) ? id : defaultDeco(s);
  });
  return out;
}

/* ───────── cream + sprinkles on one layer (box 0..w × 0..26) ───────── */

/** steady pseudo-random number in 0..1, so a layer never changes its sprinkles */
const rnd = (k: number, i: number) => {
  const v = Math.sin(k * 127.1 + i * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function dripPath(w: number, k: number) {
  const a = 2.5, b = w - 2.5;
  const n = Math.max(1, Math.round((b - a) / 13));
  const seg = (b - a) / n;
  let d = `M${a} 3 H${b} V8`;
  for (let i = 0; i < n; i++) {
    const deep = 4 + rnd(k, i) * 8;
    d += ` q0 ${deep} ${-seg / 2} ${deep} q${-seg / 2} 0 ${-seg / 2} ${-deep}`;
  }
  return `${d}Z`;
}

const SPRINKLE_COLORS = ['#ff8fb1', '#ffd34d', '#8fd3f7', '#a8e6a0', '#c9a6f0'];

function sprinkle(id: string, x: number, y: number, r: number, i: number): ReactElement {
  const c = SPRINKLE_COLORS[i % SPRINKLE_COLORS.length];
  const at = `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.round(r * 180)})`;
  switch (id) {
    case 'pearls': return <circle key={i} cx={x} cy={y} r={2.3} fill="#fffdf8" stroke="#d8c3cf" strokeWidth={0.9} />;
    case 'hearts': return <path key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} d="M0 3 C-5 -1 -2.5 -4 0 -1.6 C2.5 -4 5 -1 0 3Z" fill={i % 2 ? '#ff6f9b' : '#fff'} stroke="#c94f7c" strokeWidth={0.6} />;
    case 'chips': return <path key={i} transform={at} d="M-2.6 2 L0 -2.8 L2.6 2Z" fill="#6e4632" stroke="#6e4632" strokeWidth={1} strokeLinejoin="round" />;
    case 'petals': return <ellipse key={i} transform={at} rx={3.2} ry={1.7} fill={i % 2 ? '#ffb3c8' : '#ffe0ea'} stroke="#e88aa8" strokeWidth={0.5} />;
    case 'stars': return <path key={i} transform={at} d="M0 -3.6 L1 -1.1 L3.6 -1 L1.6 .7 L2.3 3.3 L0 1.8 L-2.3 3.3 L-1.6 .7 L-3.6 -1 L-1 -1.1Z" fill="#ffe27a" stroke="#d99a1c" strokeWidth={0.6} />;
    default: return <rect key={i} transform={at} x={-3} y={-1.1} width={6} height={2.2} rx={1.1} fill={c} />;
  }
}

export function LayerDeco({ w, k, cream, stripe, sprinkles, kind = 'cake' }: { w: number; k: number; cream: string; stripe: string; sprinkles: string; kind?: string }) {
  const color = DECO.find((d) => d.slot === 'cream' && d.id === cream)?.color;
  const count = sprinkles === 'none' || w < 14 ? 0 : Math.max(1, Math.floor(w / 13));
  return (
    <g>
      {color
        ? w > 8 && <path d={dripPath(w, k)} fill={color} transform={kind === 'cake' ? undefined : 'translate(0 1.2) scale(1 0.55)'} />
        : kind === 'cake' && w > 10 && <rect x={5} y={5} width={w - 10} height={6} rx={3} fill={stripe} />}
      {Array.from({ length: count }, (_, i) => {
        const x = 7 + ((i + 0.2 + rnd(k, i + 40) * 0.6) / count) * (w - 14);
        return sprinkle(sprinkles, x, 15.5 + rnd(k, i + 80) * 5.5, rnd(k, i + 120), i + k);
      })}
    </g>
  );
}

/** the decoration of one layer in the running game (drawn once per width) */
export const LayerSkin = memo(function LayerSkin(p: { w: number; k: number; fill: string; kind: string; shape: string; cream: string; stripe: string; sprinkles: string }) {
  return (
    <svg className="stk-skin" width={p.w} height={LH} viewBox={`0 0 ${p.w} ${LH}`} aria-hidden="true">
      <LayerBody w={p.w} k={p.k} fill={p.fill} cream={p.stripe} kind={p.kind} shape={p.shape} />
      <LayerDeco {...p} />
    </svg>
  );
});

/* ───────── toppers: stand on (0, 0), about 50 units tall ───────── */
const TOPPER_FIT: Record<string, [scale: number, foot: number]> = {
  strawberry: [0.52, 38], ribbon: [0.55, 38], starRainbow: [0.55, 34], balloon: [0.62, 46], yumoriMini: [0.68, 32],
  crown: [0.55, 26], bunny: [0.6, 36], teacup: [0.58, 30], moon: [0.58, 36],
};

export function TopperArt({ id, color }: { id: string; color: string }) {
  if (id === 'candles') {
    return (
      <g>
        {[-14, 0, 14].map((x, i) => (
          <g key={x} transform={`translate(${x} ${i === 1 ? -2 : 0})`}>
            <rect x={-4} y={-26} width={8} height={28} rx={3} fill={['#ffb3c8', '#fff0a8', '#b9e3ff'][i]} {...S} strokeWidth={2} />
            <path d="M-3.4 -17 l6.8 -4 M-3.4 -8 l6.8 -4" stroke="#fff" strokeWidth={2.2} />
            <path d="M0 -44 C5 -37 6 -34 4 -31 C2 -28 -2 -28 -4 -31 C-6 -34 -4 -38 0 -44Z" fill="#ffcf4a" stroke="#f0913a" strokeWidth={1.8} />
          </g>
        ))}
      </g>
    );
  }
  if (id === 'cherry') {
    return (
      <g>
        <path d="M0 -20 C2 -30 8 -34 14 -35" fill="none" stroke="#7a9a4a" strokeWidth={3} strokeLinecap="round" />
        <circle cx={0} cy={-11} r={12} fill={color} {...S} />
        <ellipse cx={-4} cy={-15} rx={3} ry={2.2} fill="#fff" opacity={0.8} />
      </g>
    );
  }
  const [s, foot] = TOPPER_FIT[id] ?? [0.55, 36];
  return <g transform={`scale(${s}) translate(0 ${-foot})`}><Art id={id} /></g>;
}

/* ───────── plates: box 0..w × 0..24, cake stands at y = 6 ───────── */
export function PlateArt({ id, w }: { id: string; w: number }) {
  const c = w / 2;
  if (id === 'wood') {
    return (
      <g>
        <rect x={6} y={4} width={w - 12} height={16} rx={8} fill="#d9a873" {...S} />
        <path d={`M${w * 0.14} 11 H${w * 0.42} M${w * 0.56} 14 H${w * 0.84}`} stroke="#b98350" strokeWidth={2} strokeLinecap="round" />
      </g>
    );
  }
  if (id === 'cloud') {
    // one puffy outline: a flat top and round bumps below
    const n = Math.max(4, Math.round(w / 30));
    const r = (w - 24) / n;
    const bumps = Array.from({ length: n }, () => `a${r / 2} 9 0 0 1 ${-r} 0`).join(' ');
    return <path d={`M12 5 H${w - 12} a7 6 0 0 1 0 11 ${bumps} a7 6 0 0 1 0 -11Z`} fill="#fff" {...S} />;
  }
  const n = Math.round(w / 15);
  return (
    <g>
      {id === 'lace' && Array.from({ length: n }, (_, i) => {
        const a = (i / (n - 1)) * Math.PI;
        return <circle key={i} cx={c - Math.cos(a) * (c - 9)} cy={12 + Math.sin(a) * 6.5} r={7} fill="#fff" stroke="#e59ab5" strokeWidth={1.8} />;
      })}
      <ellipse cx={c} cy={12} rx={c - (id === 'lace' ? 10 : 3)} ry={8.5} fill={id === 'gold' ? '#ffd34d' : '#fff'} {...S} />
      {id === 'gold' && <ellipse cx={c} cy={11} rx={c - 14} ry={5} fill="#fffaf0" stroke="#e2a21c" strokeWidth={1.4} />}
      {id === 'flower' && Array.from({ length: 7 }, (_, i) => {
        const a = ((i + 0.5) / 7) * Math.PI;
        return (
          <g key={i} transform={`translate(${c - Math.cos(a) * (c - 14)} ${12 + Math.sin(a) * 4.5})`}>
            {[0, 72, 144, 216, 288].map((r) => <circle key={r} transform={`rotate(${r}) translate(0 -2.6)`} r={2.1} fill={i % 2 ? '#ff9fbd' : '#c9b3ff'} />)}
            <circle r={1.5} fill="#ffe27a" />
          </g>
        );
      })}
    </g>
  );
}

/* ───────── places: box 360 × 480, table surface at y = 422 ───────── */
const at = (id: string, x: number, y: number, s: number) => <g transform={`translate(${x} ${y}) scale(${s})`}><Art id={id} /></g>;

export function SceneArt({ id }: { id: string }) {
  if (id === 'bakery') {
    return (
      <g>
        <rect x={0} y={246} width={360} height={176} fill="#fff" opacity={0.35} />
        {[14, 236].map((x, i) => (
          <g key={x}>
            <rect x={x} y={300} width={110} height={9} rx={4} fill="#d9a873" {...S} />
            {at(i ? 'cupcake' : 'bread', x + 26, 281, 0.38)}
            {at(i ? 'creamPuff' : 'cake', x + 78, 280, 0.4)}
          </g>
        ))}
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${i * 40} 196 h40 v26 a20 14 0 0 1 -40 0Z`} fill={i % 2 ? '#fff' : '#ffb3c8'} {...S} />)}
        <rect x={-6} y={408} width={372} height={80} fill="#f3cfa6" {...S} />
        <path d="M0 424 H360" stroke="#fff" strokeWidth={5} opacity={0.6} />
      </g>
    );
  }
  if (id === 'picnic') {
    return (
      <g>
        <path d="M-10 372 C60 320 130 330 190 362 C250 326 320 330 370 366 V480 H-10Z" fill="#c4ecb4" {...S} />
        {at('treeRound', 42, 312, 0.95)}
        {at('treeSakura', 318, 312, 0.9)}
        {at('basket', 322, 392, 0.5)}
        {at('flower', 24, 398, 0.26)}
        <path d="M30 412 H330 L372 486 H-12Z" fill="#fff" {...S} />
        <path d="M80 412 L52 486 M130 412 L118 486 M180 412 V486 M230 412 L242 486 M280 412 L308 486" stroke="#ffb3c8" strokeWidth={13} opacity={0.75} />
        <path d="M18 434 H342 M2 462 H358" stroke="#ffb3c8" strokeWidth={9} opacity={0.6} />
      </g>
    );
  }
  if (id === 'night') {
    return (
      <g>
        {[[30, 40], [88, 92], [142, 30], [214, 74], [262, 26], [330, 104], [52, 170], [300, 186], [180, 140]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.8 : 2.8} fill="#fff6c9" />)}
        {at('moon', 304, 60, 0.62)}
        <path d="M0 410 V352 L34 326 L68 352 V338 H104 V366 L138 342 L172 366 V350 H214 V330 L250 304 L286 330 V356 H322 V340 H360 V410Z" fill="#4a4287" />
        {[[26, 362], [80, 356], [130, 372], [186, 366], [242, 340], [256, 340], [334, 358]].map(([x, y], i) => <rect key={i} x={x} y={y} width={9} height={11} rx={2} fill="#ffe27a" />)}
        <path d="M0 246 Q90 290 180 254 Q270 290 360 246" fill="none" stroke="#fff" strokeWidth={2} opacity={0.6} />
        {[[52, 268], [130, 270], [230, 270], [308, 268]].map(([x, y], i) => <g key={i}>{at(i % 2 ? 'paperLantern' : 'lanternGlow', x, y + 14, 0.34)}</g>)}
        <rect x={-6} y={408} width={372} height={80} fill="#8a6fb0" {...S} />
        <path d="M0 424 H360" stroke="#b59ce8" strokeWidth={5} />
      </g>
    );
  }
  return null;
}

/* ───────── a whole decorated tower as one picture ───────── */
const SCENE_SKY: Record<string, [string, string, string]> = {
  kitchen: ['#ffe0ec', '#fff0d6', '#d8f5e7'],
  bakery: ['#ffe9d6', '#fff3e2', '#ffe0ec'],
  picnic: ['#c4e8ff', '#eaf7ff', '#eafbe0'],
  night: ['#2f2a63', '#5b4f9a', '#9d86d8'],
};
const ZONE_SKY: Record<string, [string, string, string]> = {
  clouds: ['#bfe0ff', '#e6f3ff', '#ffffff'],
  sunset: ['#ffb3cf', '#ffd6b0', '#fff0c2'],
  space: ['#2f2a63', '#5b4f9a', '#9d86d8'],
};

/** widths (and left edges) of a tidy little show cake, on a 300-wide field */
export const SHOW_LAYERS = [{ x: 60, w: 180 }, { x: 74, w: 152 }, { x: 88, w: 124 }];

export function TowerArt({ layers, fieldW, design, look, zone, crop = 480, className, svgRef }: {
  layers: { x: number; w: number }[];
  /** width of the playing field the layers were measured in */
  fieldW: number;
  design: string;
  look: CakeLook | undefined;
  zone?: string;
  /** visible height, counted from the table up */
  crop?: number;
  className?: string;
  svgRef?: React.Ref<SVGSVGElement>;
}) {
  const L = fullLook(look);
  const d = DESIGNS.find((x) => x.id === design) ?? DESIGNS[0];
  const sky = (L.scene !== 'night' && zone && ZONE_SKY[zone]) || SCENE_SKY[L.scene];
  const gid = `sky-${sky[0].slice(1)}`;
  const floor = 424;
  const room = crop - (480 - floor) - 66; // leave space for the topper
  const s = Math.min(360 / fieldW, room / Math.max(1, layers.length * LH));
  const base = layers[0];
  const cx = base ? base.x + base.w / 2 : fieldW / 2;
  const top = layers[layers.length - 1];
  const plateW = Math.max(110, Math.min(300, (base?.w ?? 160) * s + 70));
  return (
    <svg ref={svgRef} viewBox={`0 ${480 - crop} 360 ${crop}`} className={className} role="img" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} /><stop offset="0.6" stopColor={sky[1]} /><stop offset="1" stopColor={sky[2]} />
        </linearGradient>
      </defs>
      <rect x={0} y={480 - crop} width={360} height={crop} fill={`url(#${gid})`} />
      <SceneArt id={L.scene} />
      <g transform={`translate(${180 - plateW / 2} ${floor - 6})`}><PlateArt id={L.plate} w={plateW} /></g>
      <g transform={`translate(180 ${floor}) scale(${s}) translate(${-cx} 0)`}>
        {layers.map((l, k) => (
          <g key={k} transform={`translate(${l.x} ${-(k + 1) * LH})`}>
            <g data-jl className="ta-layer">
              <LayerBody w={l.w} k={k} fill={layerColor(d, L.kind, k)} cream={d.cream} kind={L.kind} shape={L.shape} />
              <LayerDeco w={l.w} k={k} cream={L.cream} stripe={d.cream} sprinkles={L.sprinkle} kind={L.kind} />
            </g>
          </g>
        ))}
      </g>
      {top && (
        <g transform={`translate(${180 + (top.x + top.w / 2 - cx) * s} ${floor - layers.length * LH * s + 3})`}>
          <TopperArt id={L.topper} color={d.top} />
        </g>
      )}
    </svg>
  );
}

/** small picture of one item for the studio and collection shelves */
export function DecoThumb({ item: it, design, size = 58 }: { item: DecoItem; design: string; size?: number }) {
  const d = DESIGNS.find((x) => x.id === design) ?? DESIGNS[0];
  if (it.slot === 'scene') {
    return <TowerArt layers={[]} fieldW={300} design={design} look={{ scene: it.id }} crop={300} className="stk-scene-thumb" />;
  }
  if (it.slot === 'topper') {
    return <svg viewBox="-32 -56 64 64" width={size} height={size} aria-hidden="true"><TopperArt id={it.id} color={d.top} /></svg>;
  }
  if (it.slot === 'plate') {
    return <svg viewBox="-4 -24 128 60" width={size * 1.4} height={size * 0.68} aria-hidden="true"><PlateArt id={it.id} w={120} /></svg>;
  }
  return (
    <svg viewBox="0 -2 84 58" width={size * 1.2} height={size * 0.83} aria-hidden="true">
      {[1, 0].map((k) => (
        <g key={k} transform={`translate(${k ? 8 : 2} ${k ? 1 : 27})`}>
          <LayerBody w={k ? 68 : 80} k={k + 2} fill={layerColor(d, it.slot === 'kind' ? it.id : 'cake', k)} cream={d.cream} kind={it.slot === 'kind' ? it.id : 'cake'} shape={it.slot === 'shape' ? it.id : 'soft'} />
          <LayerDeco kind={it.slot === 'kind' ? it.id : 'cake'} w={k ? 68 : 80} k={k + 2} cream={it.slot === 'cream' ? it.id : 'classic'} stripe={d.cream} sprinkles={it.slot === 'sprinkle' ? it.id : 'none'} />
        </g>
      ))}
    </svg>
  );
}

/** the oven glove that catches one missed layer */
export function MittIcon({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      <path d="M12 28 V13 C12 5 26 4 27 13 V17 C31 12 37 15 34 20 L28 28Z" fill="#ff9fbd" {...S} />
      <path d="M19 12 C17 10 14.500 13 19 17 C23.500 13 21 10 19 12Z" fill="#fff" />
      <rect x={10} y={27} width={20} height={8} rx={3} fill="#fff0d6" {...S} />
    </svg>
  );
}
