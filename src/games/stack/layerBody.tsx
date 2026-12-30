/** What one layer is made of (kind) and how it is cut (shape). Box: 0..w × 0..26. */
const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 2.5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

/** how each kind moves: sideways push, layer ties, pull to the middle, damping, squash */
export interface Feel { /** no jelly at all: layers just click into place */ rigid?: boolean; side: number; tie: number; home: number; damp: number; soft: number; settle: number; squash: number; sound: 'drop' | 'bubble' | 'place' | 'pop' | 'boing' | 'crunch' | 'snap' }
export const FEEL: Record<string, Feel> = {
  cake: { side: 0.55, tie: 900, home: 46, damp: 4.4, soft: 320, settle: 12, squash: 0.7, sound: 'drop' },
  jelly: { side: 1.3, tie: 620, home: 20, damp: 2, soft: 200, settle: 5, squash: 1.5, sound: 'bubble' },
  pudding: { side: 1, tie: 700, home: 26, damp: 3.4, soft: 170, settle: 8, squash: 1.35, sound: 'bubble' },
  pancake: { side: 0.6, tie: 900, home: 50, damp: 6, soft: 280, settle: 12, squash: 0.95, sound: 'place' },
  macaron: { side: 0.45, tie: 1000, home: 70, damp: 6, soft: 420, settle: 14, squash: 0.5, sound: 'pop' },
  mochi: { side: 0.8, tie: 700, home: 34, damp: 3.4, soft: 150, settle: 5.5, squash: 1.9, sound: 'boing' },
  cookie: { rigid: true, side: 0.28, tie: 1100, home: 90, damp: 8, soft: 520, settle: 20, squash: 0.2, sound: 'crunch' },
  icecream: { side: 0.5, tie: 950, home: 50, damp: 5, soft: 300, settle: 12, squash: 0.65, sound: 'snap' },
};

const rgb = (hex: string) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const hexOf = (c: number[]) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a: string, b: string, k: number) => { const x = rgb(a), y = rgb(b); return hexOf(x.map((v, i) => v + (y[i] - v) * k)); };
/** a stronger version of a pastel, for see-through jelly */
const vivid = (hex: string) => { const c = rgb(hex); const m = (c[0] + c[1] + c[2]) / 3; return hexOf(c.map((v) => m + (v - m) * 1.9 - 14)); };

/** the outline of a layer */
export function outline(shape: string, w: number) {
  const a = 1.3, b = Math.max(a + 1, w - 1.3), t = 1.3, d = 24.7, W = b - a;
  const box = (r0: number) => { const r = Math.min(r0, W / 2); return `M${a + r} ${t} H${b - r} Q${b} ${t} ${b} ${t + r} V${d - r} Q${b} ${d} ${b - r} ${d} H${a + r} Q${a} ${d} ${a} ${d - r} V${t + r} Q${a} ${t} ${a + r} ${t}Z`; };
  if (W < 14) return box(shape === 'block' ? 1.5 : 6);
  if (shape === 'block') return box(2);
  if (shape === 'round') { const r = Math.min(11.7, W / 2); return `M${a + r} ${t} H${b - r} A${r} 11.7 0 0 1 ${b - r} ${d} H${a + r} A${r} 11.7 0 0 1 ${a + r} ${t}Z`; }
  if (shape === 'gem') { const c = Math.min(8, W / 3); return `M${a + c} ${t} H${b - c} L${b} ${t + 8} V${d - 6} L${b - c} ${d} H${a + c} L${a} ${d - 6} V${t + 8}Z`; }
  const n = Math.max(1, Math.round(W / 15)), s = W / n;
  if (shape === 'wavy') {
    let p = `M${a + 5} ${t} H${b - 5} Q${b} ${t} ${b} ${t + 5} V19`;
    for (let i = 0; i < n; i++) p += ` q0 5.7 ${-s / 2} 5.7 t${-s / 2} -5.7`;
    return `${p} V${t + 5} Q${a} ${t} ${a + 5} ${t}Z`;
  }
  if (shape === 'cloud') {
    let p = `M${a} 9`;
    for (let i = 0; i < n; i++) p += ` c0 -10 ${s} -10 ${s} 0`;
    return `${p} V${d - 7} Q${b} ${d} ${b - 7} ${d} H${a + 7} Q${a} ${d} ${a} ${d - 7}Z`;
  }
  return box(7);
}

/** a wavy line between x1 and x2 */
const ruffle = (x1: number, x2: number, y: number, up: number) => {
  const n = Math.max(1, Math.round((x2 - x1) / 7)), s = (x2 - x1) / n;
  return `M${x1} ${y}${Array.from({ length: n }, () => ` q${s / 2} ${up} ${s} 0`).join('')}`;
};
const spots = (w: number, k: number, gap: number) => Array.from({ length: Math.max(0, Math.floor((w - 16) / gap)) }, (_, i) => {
  const r = Math.abs(Math.sin(k * 91.7 + i * 47.3) * 9871) % 1;
  return { x: 10 + i * gap + r * gap * 0.7, y: 6 + ((r * 97) % 1) * 13, r };
});

export function LayerBody({ w, k, fill, cream, kind, shape }: { w: number; k: number; fill: string; cream: string; kind: string; shape: string }) {
  const p = outline(shape, w);
  const big = w > 18;
  const edge = <path d={p} fill="none" {...S} />;
  const x1 = 3, x2 = w - 3;
  switch (kind) {
    case 'jelly': {
      const c = vivid(fill);
      return (
        <g>
          <path d={p} fill="#fff" opacity={0.4} />
          <path d={p} fill={c} opacity={0.62} />
          {big && <path d={`M6 20.5 H${w - 6}`} stroke={mix(c, '#7a3a5c', 0.25)} strokeWidth={4} strokeLinecap="round" opacity={0.3} />}
          {big && <path d={`M8 6.5 H${Math.max(10, w * 0.55)} M${w * 0.55 + 6} 6.5 h${Math.min(5, w * 0.06)}`} stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.9} />}
          {spots(w, k, 24).map((s, i) => <circle key={i} cx={s.x} cy={11 + (s.y % 7)} r={1.2 + s.r * 1.3} fill="#fff" opacity={0.65} />)}
          <path d={p} fill="none" {...S} stroke={mix(c, O, 0.62)} />
        </g>
      );
    }
    case 'pudding': {
      const top = mix(fill, '#a35f2c', 0.62);
      return (
        <g>
          <path d={p} fill={mix(fill, '#ffe9a8', 0.45)} />
          {big && <path d={`M4 4 H${w - 4} V8 ${Array.from({ length: Math.max(1, Math.round((w - 8) / 22)) }, (_, i, a = Math.max(1, Math.round((w - 8) / 22))) => { const s = (w - 8) / a; const h = 3 + ((i * 7 + k * 3) % 5); return `q0 ${h} ${-s / 4} ${h} t${-s / 4} ${-h} h${-s / 2}`; }).join(' ')} Z`} fill={top} />}
          {big && <path d={`M9 5 H${Math.max(11, w * 0.35)}`} stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.7} />}
          {edge}
        </g>
      );
    }
    case 'pancake': {
      const brown = mix(fill, '#c07a3c', 0.6);
      return (
        <g>
          <path d={p} fill={mix(fill, '#fff0c4', 0.35)} />
          {big && <path d={`M5 5 H${w - 5} M5 21.3 H${w - 5}`} stroke={brown} strokeWidth={5} strokeLinecap="round" />}
          {spots(w, k, 26).map((s, i) => <ellipse key={i} cx={s.x} cy={13} rx={2} ry={1.1} fill={brown} opacity={0.45} />)}
          {edge}
        </g>
      );
    }
    case 'macaron': {
      const dark = mix(fill, O, 0.18);
      return (
        <g>
          <path d={p} fill={fill} />
          <rect x={2.6} y={10} width={Math.max(1, w - 5.2)} height={6} fill={mix(cream, '#fff', 0.2)} />
          <path d={ruffle(x1, x2, 10, 3.6)} fill="none" stroke={dark} strokeWidth={2.6} />
          <path d={ruffle(x1, x2, 16.4, -3.6)} fill="none" stroke={dark} strokeWidth={2.6} />
          {big && <path d={`M10 5 H${Math.max(12, w * 0.4)}`} stroke="#fff" strokeWidth={2.2} strokeLinecap="round" opacity={0.7} />}
          {edge}
        </g>
      );
    }
    case 'mochi':
      return (
        <g>
          <path d={p} fill={mix(fill, '#ffffff', 0.45)} />
          {big && <path d={`M8 21 H${w - 8}`} stroke={fill} strokeWidth={4.5} strokeLinecap="round" opacity={0.9} />}
          {spots(w, k, 17).map((s, i) => <circle key={i} cx={s.x} cy={3.6 + s.r * 3} r={0.9} fill="#fff" />)}
          {w > 46 && k % 2 === 0 && (
            <g transform={`translate(${w / 2} 12)`}>
              <ellipse cx={-7} rx={1.8} ry={2.3} fill={O} /><ellipse cx={7} rx={1.8} ry={2.3} fill={O} />
              <path d="M-2.5 2.5 Q0 5 2.5 2.5" fill="none" stroke={O} strokeWidth={1.5} strokeLinecap="round" />
              <ellipse cx={-12} cy={3.5} rx={3} ry={1.7} fill="#ff8fb1" opacity={0.7} /><ellipse cx={12} cy={3.5} rx={3} ry={1.7} fill="#ff8fb1" opacity={0.7} />
            </g>
          )}
          {edge}
        </g>
      );
    case 'cookie': {
      const c = mix(fill, '#dda15e', 0.55);
      return (
        <g>
          <path d={p} fill={c} />
          {big && <path d={`M7 5.5 H${w - 7}`} stroke={mix(c, '#fff', 0.4)} strokeWidth={3} strokeLinecap="round" />}
          {spots(w, k, 13).map((s, i) => (i % 2 ? <circle key={i} cx={s.x} cy={8 + (s.y % 12)} r={0.9} fill={mix(c, O, 0.4)} /> : <ellipse key={i} cx={s.x} cy={9 + (s.y % 10)} rx={3.1} ry={2.5} fill="#6e4632" />))}
          {edge}
        </g>
      );
    }
    case 'icecream': {
      const n = Math.floor((w - 8) / 9);
      return (
        <g>
          <path d={p} fill={mix(fill, '#fff', 0.15)} />
          {big && <path d={`M4.5 4.8 H${w - 4.5} M4.5 21.3 H${w - 4.5}`} stroke="#e2ab6b" strokeWidth={5.6} strokeLinecap="round" />}
          {Array.from({ length: Math.max(0, n) }, (_, i) => <path key={i} d={`M${8 + i * 9} 3 l2.5 3.6 M${8 + i * 9} 19.6 l2.5 3.6`} stroke="#b67b3e" strokeWidth={1.2} />)}
          {big && <path d={`M3 8.3 H${w - 3} M3 17.7 H${w - 3}`} stroke={O} strokeWidth={1.3} opacity={0.55} />}
          {w > 34 && <path d={`M${w * 0.28} 18 q0 5 3 5 t3 -5Z M${w * 0.66} 18 q0 4 2.5 4 t2.5 -4Z`} fill={mix(fill, '#fff', 0.15)} stroke={O} strokeWidth={1} />}
          {edge}
        </g>
      );
    }
    default:
      return <g><path d={p} fill={fill} />{big && <path d={`M6 22 H${w - 6}`} stroke={O} strokeWidth={3} strokeLinecap="round" opacity={0.09} />}{edge}</g>;
  }
}
