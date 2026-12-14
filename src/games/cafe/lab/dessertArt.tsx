import { memo } from 'react';
import { H, W, Topping, blend } from './CakeArt';
import type { DessertLook } from './looks';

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
const SPRINKLE: Record<string, string[]> = {
  sprinkles: ['#ff8fb1', '#8fd3f7', '#ffd36b', '#a6d98c', '#c9a6f0'],
  cocoa: ['#8a5642', '#6e4232'],
  sugar: ['#ffffff', '#fdf7ff'],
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
export const DessertSvg = memo(function DessertSvg({ look, glow }: { look: DessertLook; glow?: boolean }) {
  const s = SURFACE[look.base];
  const strokes: number[][] = [];
  if (look.sauce) {
    let cur: number[] = [];
    for (let i = 0; i < look.sauce.pts.length; i += 2) {
      if (look.sauce.pts[i] < 0) { if (cur.length) strokes.push(cur); cur = []; continue; }
      cur.push(look.sauce.pts[i], look.sauce.pts[i + 1]);
    }
    if (cur.length) strokes.push(cur);
  }
  const shade = blend(look.creamColor, O, 0.15);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bench-svg" aria-hidden>
      <Base base={look.base} />
      {glow && <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill="none" stroke="#ff8fb1" strokeWidth={2} strokeDasharray="5 6" opacity={0.7} />}
      {strokes.map((p, i) => (
        <polyline key={i} points={p.join(' ')} fill="none" stroke={look.sauce!.color} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />
      ))}
      {look.cream.map((c, i) => (
        <g key={i} transform={`translate(${c.x} ${c.y})`}>
          <path d="M-13 4 C -14 -6 -6 -8 -4 -12 C -2 -18 2 -20 0 -26 C 8 -20 12 -12 10 -6 C 15 -4 15 4 13 4 Z" fill={look.creamColor} stroke={O} strokeWidth={2.2} strokeLinejoin="round" />
          <path d="M-8 -2 C -3 -6 4 -6 8 -2" fill="none" stroke={shade} strokeWidth={1.6} />
        </g>
      ))}
      {look.sprinkle && Array.from({ length: look.sprinkle.dots.length / 2 }, (_, i) => {
        const c = SPRINKLE[look.sprinkle!.kind] ?? SPRINKLE.sprinkles;
        const x = look.sprinkle!.dots[i * 2];
        const y = look.sprinkle!.dots[i * 2 + 1];
        return look.sprinkle!.kind === 'sprinkles'
          ? <rect key={i} x={x - 3} y={y - 1} width={6} height={2.4} rx={1.2} fill={c[i % c.length]} transform={`rotate(${(i * 47) % 180} ${x} ${y})`} />
          : <circle key={i} cx={x} cy={y} r={1.6} fill={c[i % c.length]} opacity={0.9} />;
      })}
    </svg>
  );
});

/** a finished dessert with its fruit (for results and the gallery) */
export function DessertView({ look, className = '' }: { look: DessertLook; className?: string }) {
  return (
    <div className={`bench-stage cake-view ${className}`}>
      <DessertSvg look={look} />
      {look.fruits.map((p, i) => (
        <span key={i} className="bench-topping still" style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}>
          <Topping id={p.id} />
        </span>
      ))}
    </div>
  );
}
