import { Toppings } from './toppingArt';
import { memo, useId } from 'react';
import { TipVessel } from './tipArt';
import { H, W, blend } from './CakeArt';
import type { DrinkLook } from './looks';

const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const CUPS: Record<DrinkLook['cup'], { w: number; h: number }> = { S: { w: 72, h: 96 }, M: { w: 82, h: 118 }, L: { w: 92, h: 140 } };
const BOTTOM = 192;

/** the glass outline for a cup size: top-left, top-right, bottom-right, bottom-left */
export function glassBox(cup: DrinkLook['cup']) {
  const { w, h } = CUPS[cup];
  const top = BOTTOM - h;
  return { top, bottom: BOTTOM, tl: 150 - w / 2, tr: 150 + w / 2, bl: 150 - w * 0.4, br: 150 + w * 0.4 };
}

/** liquid colour after stirring everything together */
export function mixedColor(look: Pick<DrinkLook, 'layers' | 'syrup'>) {
  const parts = [...look.layers, ...(look.syrup ? [look.syrup] : [])];
  const total = parts.reduce((a, b) => a + b.h, 0);
  if (!total) return '#ffffff';
  let c = parts[0].color;
  let acc = parts[0].h;
  for (const p of parts.slice(1)) {
    acc += p.h;
    c = blend(c, p.color, p.h / acc);
  }
  return c;
}

export const GlassView = memo(function GlassView({ look, jug, pouring = false, shake = 0 }: { look: DrinkLook; jug?: string | null; pouring?: boolean; shake?: number }) {
  const id = useId();
  const g = glassBox(look.cup);
  const hgt = g.bottom - g.top;
  const xAt = (y: number, side: 'l' | 'r') => {
    const t = (y - g.top) / hgt;
    return side === 'l' ? g.tl + (g.bl - g.tl) * t : g.tr + (g.br - g.tr) * t;
  };
  const outline = `M${g.tl} ${g.top} L${g.bl} ${g.bottom - 6} Q ${g.bl} ${g.bottom} ${g.bl + 8} ${g.bottom} L${g.br - 8} ${g.bottom} Q ${g.br} ${g.bottom} ${g.br} ${g.bottom - 6} L${g.tr} ${g.top}`;
  // stack: syrup at the bottom (unless mixed), then the poured layers
  const stack: { color: string; h: number }[] = look.mixed
    ? [{ color: mixedColor(look), h: look.layers.reduce((a, b) => a + b.h, 0) + (look.syrup?.h ?? 0) }]
    : [...(look.syrup && look.syrup.h > 0 ? [look.syrup] : []), ...look.layers];
  let y = g.bottom;
  const bands = stack.map((l) => {
    const hh = Math.min(1.05, l.h) * hgt;
    const band = { y0: y - hh, y1: y, color: l.color };
    y -= hh;
    return band;
  });
  const surface = Math.max(g.top - 4, y);
  const cold = look.ice > 0;
  const iceTop = Math.max(g.top + 6, surface - 8);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bench-svg" aria-hidden>
      <ellipse cx={150} cy={BOTTOM + 6} rx={70} ry={7} fill="#e9d6f0" opacity={0.6} />
      <defs>
        <clipPath id={`glass${id}`}><path d={`${outline} Z`} /></clipPath>
      </defs>
      <g transform={shake ? `rotate(${Math.sin(shake) * 8} 150 ${BOTTOM})` : undefined}>
        <path d={`${outline} Z`} fill="#f6fbff" opacity={0.85} />
        <g clipPath={`url(#glass${id})`}>
          {bands.map((b, i) => <rect key={i} x={g.tl - 4} y={b.y0} width={g.tr - g.tl + 8} height={b.y1 - b.y0 + 1} fill={b.color} />)}
          {stack.length > 0 && <rect x={g.tl - 4} y={surface} width={g.tr - g.tl + 8} height={4} fill="#fff" opacity={0.45} />}
          {look.toppings.includes('tapioca') && Array.from({ length: 11 }, (_, i) => (
            <circle key={`t${i}`} cx={xAt(g.bottom - 10, 'l') + 8 + ((i * 9.3) % (g.br - g.bl - 14))} cy={g.bottom - 7 - (i % 3) * 7} r={5} fill="#4b3a3a" stroke="#2f2224" strokeWidth={1} />
          ))}
          {Array.from({ length: Math.min(look.ice, 6) }, (_, i) => (
            <rect key={`i${i}`} x={g.tl + 10 + ((i * 23) % (g.tr - g.tl - 30))} y={iceTop + (i % 2) * 14} width={20} height={18} rx={5} fill="#eaf8ff" opacity={0.8} stroke="#9fd8f7" strokeWidth={2} transform={`rotate(${(i * 17) % 30 - 15} ${g.tl + 20 + ((i * 23) % (g.tr - g.tl - 30))} ${iceTop + 9})`} />
          ))}
          {look.toppings.includes('soda') || look.base === 'soda'
            ? Array.from({ length: 7 }, (_, i) => <circle key={`b${i}`} cx={g.bl + 8 + i * 9} cy={g.bottom - 14 - ((i * 23) % Math.max(10, g.bottom - surface - 20))} r={2.2} fill="#fff" opacity={0.8} className="drink-bubble" style={{ animationDelay: `${i * 0.2}s` }} />)
            : null}
        </g>
        <path d={outline} fill="none" {...S} />
        <ellipse cx={150} cy={g.top} rx={(g.tr - g.tl) / 2} ry={6} fill="none" {...S} />
        <path d={`M${g.tl + 8} ${g.top + 14} L${g.bl + 6} ${g.bottom - 16}`} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.7} />
        {/* toppings on top */}
        {look.toppings.includes('cream') && (
          <g>
            <path d={`M${g.tl + 4} ${g.top + 2} C ${g.tl + 4} ${g.top - 26} ${g.tr - 4} ${g.top - 26} ${g.tr - 4} ${g.top + 2} Z`} fill="#fffaf2" stroke={O} strokeWidth={2.5} />
            <path d={`M${150 - 14} ${g.top - 16} C 140 ${g.top - 34} 160 ${g.top - 34} ${150 + 12} ${g.top - 16}`} fill="#fffaf2" stroke={O} strokeWidth={2.5} />
          </g>
        )}
        {(() => {
          const cream = look.toppings.includes('cream');
          const y = g.top + (cream ? -15 : 3);
          const spot: Record<string, [number, number, number, number, number]> = { cherry: [146, cream ? g.top - 29 : y, 0, 0, 0.9], strawberry: [g.tr - 17, y + 1, 1, 0.2, 0.85], mint: [g.tl + 17, y + 1, 1, -0.35, 0.9], sakura: [cream ? 164 : 166, y + 3, 0, 0.1, 0.7], chocolate: [cream ? 134 : 138, y, 1, -0.15, 0.75] };
          return Object.entries(spot).filter(([id]) => look.toppings.includes(id)).map(([id, [x, py, v, a, s]]) => (
            <g key={id} className="top-drop"><Toppings list={[{ id, x, y: py, v, a, s, u: cream ? 0.01 : 0 }]} soft={null} /></g>
          ));
        })()}
        {/* straw for cold drinks, steam for warm ones */}
        {cold || look.base === 'soda' ? <path d={`M${150 + 10} ${surface + 20} L${150 + 30} ${g.top - 40}`} stroke="#ff8fb1" strokeWidth={7} strokeLinecap="round" /> : null}
      </g>
      {!cold && look.base !== 'soda' && look.layers.length > 0 && (
        <g className="drink-steam" opacity={0.7}>{[-14, 0, 14].map((dx, i) => <path key={i} d={`M${150 + dx} ${g.top - 10} c -6 -8 6 -14 0 -22`} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" style={{ animationDelay: `${i * 0.3}s` }} />)}</g>
      )}
      {jug && <TipVessel x={146} y={Math.max(34, g.top - 22)} to={surface} r={28} color={jug} pour={pouring} />}
      {look.ice === 0 && look.toppings.length === 0 && stack.length === 0 && (
        <text x={150} y={g.top + hgt / 2} textAnchor="middle" fontSize={14} fill="#c9b5d4" fontWeight={800}>{look.cup}</text>
      )}
      <line x1={g.tl - 6} x2={g.tr + 6} y1={g.bottom - hgt * 0.78} y2={g.bottom - hgt * 0.78} stroke="#ff8fb1" strokeWidth={2} strokeDasharray="5 5" opacity={look.mixed ? 0 : 0.8} className="drink-line" />
    </svg>
  );
});
