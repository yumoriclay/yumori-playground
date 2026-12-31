import { memo, useId } from 'react';
import { H, W, blend } from './CakeArt';
import { Toppings } from './toppingArt';
import type { DessertLook } from './looks';
import { GRAIN, KISS_D, coats, dripPath, dripsOf, ropePath, shinePath } from './sauce';

const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** the surface you can decorate, per base */
export const SURFACE: Record<DessertLook['base'], { cx: number; cy: number; rx: number; ry: number }> = {
  pancake: { cx: 150, cy: 92, rx: 84, ry: 28 },
  parfait: { cx: 150, cy: 62, rx: 52, ry: 15 },
  pudding: { cx: 150, cy: 86, rx: 50, ry: 15 },
};
export const onSurface = (base: DessertLook['base'], x: number, y: number) => {
  const s = SURFACE[base];
  return Math.hypot((x - s.cx) / s.rx, (y - s.cy) / s.ry);
};
function Base({ base }: { base: DessertLook['base'] }) {
  if (base === 'pancake') {
    return (
      <g>
        <ellipse cx={150} cy={170} rx={118} ry={26} fill="#fff" {...S} />
        {[148, 124, 100].map((y, i) => (
          <g key={y}>
            <path d={`M66 ${y - 6} L66 ${y + 10} C 66 ${y + 34} 234 ${y + 34} 234 ${y + 10} L234 ${y - 6}`} fill={i % 2 ? '#e8b06a' : '#dea05a'} {...S} />
            <ellipse cx={150} cy={y - 6} rx={84} ry={28} fill="#f6c98a" {...S} />
          </g>
        ))}
        <ellipse cx={150} cy={92} rx={84} ry={28} fill="#f8d39a" {...S} />
        <ellipse cx={128} cy={86} rx={30} ry={8} fill="#fff" opacity={0.3} />
      </g>
    );
  }
  if (base === 'parfait') {
    return (
      <g>
        <ellipse cx={150} cy={196} rx={40} ry={8} fill="#e9d6f0" />
        <path d="M134 168 L166 168 L172 192 L128 192 Z" fill="#f6fbff" {...S} />
        <path d="M98 62 C 100 120 120 160 134 168 L166 168 C 180 160 200 120 202 62 Z" fill="#f6fbff" opacity={0.9} {...S} />
        <path d="M104 92 C 108 126 124 156 136 164 L164 164 C 176 156 192 126 196 92 Z" fill="#fff4e0" />
        <path d="M110 120 C 118 144 128 158 138 162 L162 162 C 172 158 182 144 190 120 Z" fill="#ffc2d6" />
        <path d="M118 140 C 126 154 132 158 140 160 L160 160 C 168 158 174 154 182 140 Z" fill="#f2d2a6" />
        {[118, 136, 154, 172].map((x, i) => <circle key={x} cx={x + (i % 2) * 4} cy={104 + (i % 2) * 6} r={4} fill={i % 2 ? '#8fb7ff' : '#ff7f9e'} opacity={0.8} />)}
        <path d="M98 62 C 100 120 120 160 134 168 L166 168 C 180 160 200 120 202 62" fill="none" {...S} />
        <ellipse cx={150} cy={62} rx={52} ry={15} fill="#fffaf2" {...S} />
        <path d="M108 74 C 110 110 122 140 132 152" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.6} fill="none" />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx={150} cy={170} rx={98} ry={22} fill="#fff" {...S} />
      <path d="M100 86 L86 156 C 86 176 214 176 214 156 L200 86 Z" fill="#ffe08a" {...S} />
      <ellipse cx={150} cy={86} rx={50} ry={15} fill="#ffeaa8" {...S} />
      <path d="M96 110 C 110 116 130 118 150 118" stroke="#fff6cf" strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.7} />
    </g>
  );
}

/** a dessert being decorated (or finished) */
export const DessertSvg = memo(function DessertSvg({ look, only }: { look: DessertLook; only?: 'under' | 'deco' | 'fruit' }) {
  // only: one layer by itself, for the scenes that work between the layers
  const id = useId();
  const s = SURFACE[look.base];
  const shade = blend(look.creamColor, O, 0.15);
  const sauce = look.sauce;
  const w = sauce?.w ?? sauce?.pts.map(() => 6) ?? [];
  const edge = sauce ? blend(sauce.color, '#000000', 0.32) : '';
  const drips = sauce?.w ? dripsOf(look.base, s, sauce.pts, w) : [];
  const rope = sauce ? <><path d={ropePath(sauce.pts, w, 1.1)} fill={edge} /><path d={ropePath(sauce.pts, w)} fill={sauce.color} /></> : null;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bench-svg" aria-hidden>
      {(!only || only === 'under') && <Base base={look.base} />}
      {!only && sauce && (
        <g>
          {drips.map((d, i) => <path key={i} d={dripPath(d, 1, 0.9)} fill={edge} />)}
          <path d={ropePath(sauce.pts, w, 1.1)} fill={edge} />
          {drips.map((d, i) => <g key={i}><path d={dripPath(d)} fill={sauce.color} /><path d={`M${d.x + d.lean * d.len - d.w * 0.25} ${d.y + d.len * 0.75}v${d.len * 0.2}`} stroke="#fff" strokeWidth={1.3} strokeLinecap="round" opacity={0.55} /></g>)}
          <path d={ropePath(sauce.pts, w)} fill={sauce.color} />
          <path d={shinePath(sauce.pts, w)} fill="none" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" opacity={0.5} />
        </g>
      )}
      {(!only || only === 'deco') && [...look.cream].sort((a, b) => a.y - b.y).map((c, i) => (
        <g key={i}>
          <g transform={`translate(${c.x} ${c.y}) scale(${c.s ?? 1})`}>
            <path d={KISS_D} fill={look.creamColor} stroke={O} strokeWidth={2.2} strokeLinejoin="round" />
            <path d="M-8 -2 C -3 -6 4 -6 8 -2" fill="none" stroke={shade} strokeWidth={1.6} />
          </g>
          {!only && sauce?.w && coats(sauce.pts, c) && (
            <>
              <clipPath id={`k${id}${i}`}><path d={KISS_D} transform={`translate(${c.x} ${c.y}) scale(${c.s ?? 1})`} /></clipPath>
              <g clipPath={`url(#k${id}${i})`}><g transform={`translate(0 ${-11 * (c.s ?? 1)})`}>{rope}</g></g>
            </>
          )}
        </g>
      ))}
      {!only && look.sprinkle && Array.from({ length: look.sprinkle.dots.length / 2 }, (_, i) => {
        const c = GRAIN[look.sprinkle!.kind] ?? GRAIN.sprinkles;
        const x = look.sprinkle!.dots[i * 2];
        const y = look.sprinkle!.dots[i * 2 + 1];
        return look.sprinkle!.kind === 'sprinkles'
          ? <rect key={i} x={x - 3} y={y - 1} width={6} height={2.4} rx={1.2} fill={c[i % c.length]} transform={`rotate(${(i * 47) % 180} ${x} ${y})`} />
          : <circle key={i} cx={x} cy={y} r={1.6} fill={c[i % c.length]} opacity={0.9} />;
      })}
      {only !== 'under' && <Toppings list={look.fruits} soft={look.base === 'parfait' ? '#fffaf2' : null} shade="#cbb0a8" />}
    </svg>
  );
});

/** a finished dessert with its fruit (for results and the gallery) */
export function DessertView({ look, className = '' }: { look: DessertLook; className?: string }) {
  return (
    <div className={`bench-stage cake-view ${className}`}>
      <DessertSvg look={look} />
    </div>
  );
}
