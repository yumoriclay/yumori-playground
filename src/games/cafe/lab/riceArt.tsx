import { memo } from 'react';
import { H, W, blend } from './CakeArt';
import type { RiceLook } from './looks';

const O = '#6b4a5a';
const FILL: Record<string, string> = { salmon: '#ff9f7f', mushroom: '#b98a6a', cheese: '#ffd75e', redBean: '#8a4a4a', egg: '#ffd36b' };

/** a lump of rice that becomes a neat triangle as `shape` goes to 1 */
function ricePath(shape: number, size: number) {
  const s = size;
  const k = Math.max(0, Math.min(1, shape));
  // lump: a round blob; triangle: three rounded corners
  const pts = [
    [150, 116 - 52 * s * (0.75 + 0.25 * k)],
    [150 + 58 * s, 116 + 34 * s],
    [150 - 58 * s, 116 + 34 * s],
  ];
  const r = 26 * s * (1.4 - k * 0.8);
  const seg = (a: number[], b: number[], c: number[]) => {
    const ux = (b[0] - a[0]);
    const uy = (b[1] - a[1]);
    const len = Math.hypot(ux, uy);
    const vx = (c[0] - b[0]);
    const vy = (c[1] - b[1]);
    const len2 = Math.hypot(vx, vy);
    const p1 = [b[0] - (ux / len) * r, b[1] - (uy / len) * r];
    const p2 = [b[0] + (vx / len2) * r, b[1] + (vy / len2) * r];
    return { p1, p2, b };
  };
  const c0 = seg(pts[2], pts[0], pts[1]);
  const c1 = seg(pts[0], pts[1], pts[2]);
  const c2 = seg(pts[1], pts[2], pts[0]);
  return `M${c0.p2[0]} ${c0.p2[1]} L${c1.p1[0]} ${c1.p1[1]} Q ${c1.b[0]} ${c1.b[1]} ${c1.p2[0]} ${c1.p2[1]} L${c2.p1[0]} ${c2.p1[1]} Q ${c2.b[0]} ${c2.b[1]} ${c2.p2[0]} ${c2.p2[1]} L${c0.p1[0]} ${c0.p1[1]} Q ${c0.b[0]} ${c0.b[1]} ${c0.p2[0]} ${c0.p2[1]} Z`;
}

export const RiceSvg = memo(function RiceSvg({ look, scoops = 3, ring, fillAt }: { look: RiceLook; scoops?: number; ring?: number | null; fillAt?: { id: string; x: number; y: number }[] }) {
  const size = scoops <= 0 ? 0 : 0.55 + Math.min(scoops, 5) * 0.15;
  const rice = blend('#fffdf6', '#d9a066', look.grilled * 0.75);
  const glaze = look.sauce > 0 ? blend(rice, '#a0602f', Math.min(1, look.sauce) * 0.55) : rice;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bench-svg" aria-hidden>
      <rect x={40} y={148} width={220} height={40} rx={14} fill="#e6c79c" stroke={O} strokeWidth={3} />
      <path d="M52 160 L248 160" stroke="#d4b085" strokeWidth={3} strokeLinecap="round" />
      {size > 0 && (
        <g>
          <path d={ricePath(look.shape, size)} fill={glaze} stroke={O} strokeWidth={3} strokeLinejoin="round" />
          {Array.from({ length: 18 }, (_, i) => (
            <ellipse key={i} cx={150 + Math.cos(i * 2.4) * 34 * size * ((i % 5) / 5 + 0.2)} cy={118 + Math.sin(i * 2.4) * 22 * size * ((i % 4) / 4 + 0.2)} rx={3} ry={1.6} fill="#fff" opacity={look.grilled > 0.3 ? 0.25 : 0.8} transform={`rotate(${i * 37} ${150 + Math.cos(i * 2.4) * 34 * size * ((i % 5) / 5 + 0.2)} ${118 + Math.sin(i * 2.4) * 22 * size * ((i % 4) / 4 + 0.2)})`} />
          ))}
          {look.grilled > 0.2 && [0, 1, 2].map((i) => <path key={i} d={`M${126 + i * 16} ${100 + i * 3} l 14 18`} stroke={blend(glaze, '#5a3020', 0.5)} strokeWidth={3} strokeLinecap="round" opacity={0.6} />)}
          {fillAt?.map((f, i) => (
            <circle key={i} cx={f.x} cy={f.y} r={10} fill={FILL[f.id] ?? '#ff9f7f'} stroke={O} strokeWidth={2} />
          ))}
          {!fillAt && look.filling && (
            <path d="M138 80 C 142 70 158 70 162 80 Z" fill={FILL[look.filling] ?? '#ff9f7f'} stroke={O} strokeWidth={2} />
          )}
          {look.nori && <path d={`M${150 - 30 * size} ${150 - 4} L${150 - 26 * size} ${116 + 8} L${150 + 26 * size} ${116 + 8} L${150 + 30 * size} ${150 - 4} Z`} fill="#2f4a3a" stroke={O} strokeWidth={2.5} strokeLinejoin="round" />}
          {Array.from({ length: Math.min(40, look.sesame) }, (_, i) => (
            <ellipse key={`s${i}`} cx={150 + Math.cos(i * 1.7) * 28 * size * ((i % 6) / 6 + 0.15)} cy={100 + Math.sin(i * 1.7) * 16 * size * ((i % 5) / 5 + 0.2)} rx={1.8} ry={1} fill={i % 3 ? '#fffbe8' : '#3a2a2a'} transform={`rotate(${i * 29} ${150 + Math.cos(i * 1.7) * 28 * size * ((i % 6) / 6 + 0.15)} ${100 + Math.sin(i * 1.7) * 16 * size * ((i % 5) / 5 + 0.2)})`} />
          ))}
        </g>
      )}
      {ring != null && (
        <g>
          <circle cx={150} cy={112} r={60} fill="none" stroke="#ff8fb1" strokeWidth={2.5} strokeDasharray="6 6" />
          <circle cx={150} cy={112} r={60 * ring} fill="none" stroke="#8fd3f7" strokeWidth={4} opacity={0.9} />
        </g>
      )}
    </svg>
  );
});

export function RiceView({ look, className = '' }: { look: RiceLook; className?: string }) {
  return (
    <div className={`bench-stage cake-view rice-view ${className}`}>
      <RiceSvg look={look} />
    </div>
  );
}
