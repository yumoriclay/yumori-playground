import type { RefObject } from 'react';
import type { Progress } from '../../services/progress';

/** The four giant clouds: each is gloomy for its own reason and is helped in its own way. */
export type GiantId = 'rintik' | 'gluduk' | 'samar' | 'lelap';
export type Face = 'gloom' | 'effort' | 'hide' | 'curious' | 'giggle' | 'laugh';
export interface Giant { id: GiantId; body: string; light: string; happy: string; sky: string; ground: string; need: number[] }
export const GIANTS: Giant[] = [
  { id: 'rintik', body: '#a9c4ea', light: '#c6daf5', happy: '#d6ecff', sky: 'linear-gradient(180deg,#6d86bd 0%,#a5bfe6 55%,#e3ecf8 100%)', ground: '#a9dcc6', need: [6, 7, 8] },
  { id: 'gluduk', body: '#9d8fc6', light: '#b8abdc', happy: '#e0d2ff', sky: 'linear-gradient(180deg,#46427a 0%,#7d74b4 55%,#c9b8e2 100%)', ground: '#8d86b8', need: [4, 5, 5] },
  { id: 'samar', body: '#f3bfd3', light: '#fbd6e3', happy: '#ffe0ec', sky: 'linear-gradient(180deg,#8fb4e8 0%,#cfe0fa 50%,#ffeaf2 100%)', ground: '#ffd6e4', need: [2, 2, 3] },
  { id: 'lelap', body: '#b9a7e0', light: '#d2c4f0', happy: '#e9ddff', sky: 'linear-gradient(180deg,#241f52 0%,#4b4488 55%,#8d7cc0 100%)', ground: '#6a5fa3', need: [4, 5, 5] },
];
export const wins = (p: Progress, id: GiantId) => p.catcher.giants?.[id]?.wins ?? 0;
export const giantOpen = (p: Progress, i: number) => i === 0 || wins(p, GIANTS[i - 1].id) > 0;

/** soft balls the body is made of: x, y, radius. The game pushes each one on its own. */
export const PUFFS: [number, number, number][] = [
  [-92, 16, 40], [92, 16, 40], [-60, -24, 46], [60, -24, 46], [0, -44, 56], [-46, 34, 46], [46, 34, 46], [0, 26, 60],
];
const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 4.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export function GiantBody({ g, face, puffs }: { g: Giant; face: Face; puffs?: RefObject<SVGGElement | null> }) {
  const joy = face === 'giggle' || face === 'laugh';
  const fill = joy ? g.happy : g.body;
  const shut = face === 'hide' || joy || (g.id === 'lelap' && face === 'gloom');
  const mouth = face === 'laugh' ? 'M-22 24 Q 0 66 22 24Z' : face === 'giggle' ? 'M-14 26 Q 0 46 14 26Z' : face === 'effort' ? 'M-9 32 a9 8 0 1 0 18 0 a9 8 0 1 0 -18 0' : face === 'curious' ? 'M-9 32 Q 0 38 9 32' : g.id === 'gluduk' ? 'M-16 36 L-8 30 L0 36 L8 30 L16 36' : 'M-13 38 Q 0 25 13 38';
  return (
    <>
      <g ref={puffs} strokeWidth={9} stroke={O}>
        {PUFFS.map(([x, y, r], i) => <circle key={`o${i}`} cx={x} cy={y} r={r} fill={O} />)}
        {/* the middle stays whole while the puffs wobble */}
        <ellipse cy={6} rx={96} ry={66} fill={fill} stroke="none" className="gc-puff" />
        {PUFFS.map(([x, y, r], i) => <circle key={`f${i}`} cx={x} cy={y} r={r} fill={fill} stroke="none" className="gc-puff" />)}
        {PUFFS.slice(2, 5).map(([x, y, r], i) => <circle key={`l${i}`} cx={x - 8} cy={y - 12} r={r * 0.55} fill={joy ? '#fff' : g.light} stroke="none" opacity={0.7} />)}
      </g>
      <g data-face>
        {g.id === 'lelap' && (
          <g transform="translate(30 -84) rotate(14)">
            <path d="M-34 10 C -26 -30 6 -46 50 -34 C 34 -26 30 -10 32 10Z" fill="#7fb8d8" {...S} />
            <path d="M-20 -8 C -8 -20 10 -26 26 -24" fill="none" stroke="#fff6b0" strokeWidth={6} strokeLinecap="round" />
            <rect x={-40} y={4} width={80} height={16} rx={8} fill="#fff6f9" {...S} /><circle cx={54} cy={-30} r={11} fill="#fff" {...S} />
          </g>
        )}
        {g.id === 'samar' && <g transform="translate(58 -66) rotate(18)"><path d="M0 0 L-22 -14 V14Z M0 0 L22 -14 V14Z" fill="#fff0a8" {...S} /><circle r={7} fill="#ffe27a" {...S} /></g>}
        {shut
          ? <path d={joy ? 'M-48 8 Q -36 -12 -24 8 M24 8 Q 36 -12 48 8' : 'M-48 2 Q -36 14 -24 2 M24 2 Q 36 14 48 2'} fill="none" {...S} strokeWidth={5.5} />
          : <g data-eyes>
              {[-36, 36].map((x) => <g key={x}><ellipse cx={x} cy={2} rx={10} ry={face === 'curious' ? 14 : 12} fill={O} /><circle cx={x + 3.5} cy={-3} r={4} fill="#fff" /><circle cx={x - 3} cy={7} r={2} fill="#fff" /></g>)}
            </g>}
        {!joy && face !== 'curious' && face !== 'hide' && <path d={g.id === 'gluduk' ? 'M-54 -20 L-26 -10 M54 -20 L26 -10' : 'M-50 -14 L-28 -21 M50 -14 L28 -21'} fill="none" {...S} />}
        <path d={mouth} fill={joy || face === 'effort' ? '#ff7f9f' : 'none'} {...S} />
        <ellipse cx={-60} cy={24} rx={13} ry={8} fill="#ff8fb1" opacity={joy || g.id === 'samar' ? 0.9 : 0.5} /><ellipse cx={60} cy={24} rx={13} ry={8} fill="#ff8fb1" opacity={joy || g.id === 'samar' ? 0.9 : 0.5} />
        {face === 'laugh' && <path d="M-60 -4 C -68 6 -66 14 -60 14 C -54 14 -52 6 -60 -4Z M60 -4 C 52 6 54 14 60 14 C 66 14 68 6 60 -4Z" fill="#9ee3ff" stroke={O} strokeWidth={2.5} />}
        {/* little hands: over the eyes when hiding, waving about when laughing */}
        <g className={`gc-hands ${face}`}>
          <ellipse cx={face === 'hide' ? -34 : -84} cy={face === 'hide' ? 2 : 52} rx={20} ry={16} fill={fill} {...S} /><ellipse cx={face === 'hide' ? 34 : 84} cy={face === 'hide' ? 2 : 52} rx={20} ry={16} fill={fill} {...S} />
        </g>
      </g>
    </>
  );
}

export function GiantIcon({ g, happy, size = 74 }: { g: Giant; happy?: boolean; size?: number }) {
  return <svg width={size} height={size * 0.78} viewBox="-142 -118 284 222" aria-hidden="true"><GiantBody g={g} face={happy ? 'giggle' : 'gloom'} /></svg>;
}
