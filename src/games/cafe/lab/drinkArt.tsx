import { Toppings } from './toppingArt';
import { memo, useId } from 'react';
import { CUPS, SYRUP_TINT, creamTiers, glassPath, pearls, seat } from './glass';
import { H, W, blend } from './CakeArt';
import type { DrinkLook } from './looks';

const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const BOTTOM = 192;

/** the glass outline for a cup size: top-left, top-right, bottom-right, bottom-left */
export function glassBox(cup: DrinkLook['cup']) {
  const { w, h } = CUPS[cup];
  const top = BOTTOM - h;
  return { top, bottom: BOTTOM, tl: 150 - w / 2, tr: 150 + w / 2, bl: 150 - w * 0.4, br: 150 + w * 0.4 };
}

/** liquid colour after stirring everything together */
export function mixedColor(look: Pick<DrinkLook, 'layers' | 'syrup'>) {
  const parts = [...look.layers, ...(look.syrup ? [{ ...look.syrup, h: look.syrup.h * SYRUP_TINT }] : [])];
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

export const GlassView = memo(function GlassView({ look }: { look: DrinkLook }) {
  const id = useId();
  const g = glassBox(look.cup);
  const hgt = g.bottom - g.top;
  const outline = glassPath(look.cup);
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
      <g>
        <path d={`${outline} Z`} fill="#f6fbff" opacity={0.85} />
        <g clipPath={`url(#glass${id})`}>
          {bands.map((b, i) => <rect key={i} x={g.tl - 4} y={b.y0} width={g.tr - g.tl + 8} height={b.y1 - b.y0 + 1} fill={b.color} />)}
          {stack.length > 0 && <rect x={g.tl - 4} y={surface} width={g.tr - g.tl + 8} height={4} fill="#fff" opacity={0.45} />}
          {look.toppings.includes('tapioca') && pearls(look.cup).map(([x, y], i) => <g key={`t${i}`}><circle cx={x} cy={y} r={4.9} fill="#4b3036" stroke="#2f2224" strokeWidth={0.9} /><circle cx={x - 1.5} cy={y - 1.7} r={1.2} fill="#fff" opacity={0.6} /></g>)}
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
        {/* straw for cold drinks, steam for warm ones */}
        {(cold || look.base === 'soda') && [[7.6, O], [4.8, '#ff8fb1'], [1.4, '#ffffff']].map(([w, c]) => <path key={c} d={`M155 ${surface + 34} L174 ${g.top - 40}`} stroke={c as string} strokeWidth={w} strokeLinecap="round" />)}
        {look.toppings.includes('cream') && creamTiers(look.cup).map((d, i) => <path key={i} d={d} fill={i % 2 ? '#fff5ea' : '#fffaf2'} stroke={O} strokeWidth={2.2} strokeLinejoin="round" />)}
        {[...look.toppings].filter((id) => id !== 'cream' && id !== 'tapioca').map((id) => {
          const cream = look.toppings.includes('cream');
          const [x, py, v, a, z] = seat(look.cup, id, cream);
          return <Toppings key={id} list={[{ id, x, y: py, v, a, s: z, u: cream ? 0.01 : 0 }]} soft={null} />;
        })}
      </g>
      {!cold && look.base !== 'soda' && look.layers.length > 0 && (
        <g className="drink-steam" opacity={0.7}>{[-14, 0, 14].map((dx, i) => <path key={i} d={`M${150 + dx} ${g.top - 10} c -6 -8 6 -14 0 -22`} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" style={{ animationDelay: `${i * 0.3}s` }} />)}</g>
      )}
    </svg>
  );
});
