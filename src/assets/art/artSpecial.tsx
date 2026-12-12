import type { ReactElement } from 'react';

/**
 * Illustrations for secret-code packs and seasonal events. Same rules as
 * art.tsx: 100×100 box centred on (0,0), soft pastel fills, #6b4a5a outline.
 */

const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function starD(cx: number, cy: number, r: number, inner = 0.5) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * inner;
    d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)} `;
  }
  return d + 'Z';
}

export const artSpecial: Record<string, () => ReactElement> = {
  crown: () => (
    <g>
      <path d="M-34 22 L-38 -18 L-18 0 L0 -30 L18 0 L38 -18 L34 22Z" fill="#ffe27a" {...S} />
      <rect x={-34} y={14} width={68} height={12} rx={4} fill="#ffcf4a" {...S} />
      <circle cx={0} cy={2} r={6} fill="#ff8fb1" {...S} strokeWidth={2} />
      <circle cx={-20} cy={8} r={4} fill="#9ee3e6" {...S} strokeWidth={1.8} />
      <circle cx={20} cy={8} r={4} fill="#b59ce8" {...S} strokeWidth={1.8} />
      <circle cx={-38} cy={-20} r={4} fill="#fff6b0" {...S} strokeWidth={1.8} />
      <circle cx={38} cy={-20} r={4} fill="#fff6b0" {...S} strokeWidth={1.8} />
      <circle cx={0} cy={-32} r={4} fill="#fff6b0" {...S} strokeWidth={1.8} />
    </g>
  ),
  snowflake: () => (
    <g>
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d="M0 -38 V38" stroke="#9ec9ef" strokeWidth={9} strokeLinecap="round" />
          <path d="M0 -38 V38" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
          {[-1, 1].map((d) => (
            <g key={d} transform={`scale(1 ${d})`}>
              <path d="M0 -24 L-10 -34 M0 -24 L10 -34" stroke="#9ec9ef" strokeWidth={5} strokeLinecap="round" />
            </g>
          ))}
        </g>
      ))}
      <circle r={9} fill="#fff" stroke="#9ec9ef" strokeWidth={4} />
    </g>
  ),
  lanternGlow: () => (
    <g>
      <circle cy={6} r={34} fill="#fff6b0" opacity={0.45} />
      <path d="M0 -40 V-30" {...S} />
      <path d="M-10 -30 H10 L16 -20 H-16Z" fill="#e9b84a" {...S} />
      <path d="M-18 -20 C -26 0 -26 18 -16 30 H16 C 26 18 26 0 18 -20Z" fill="#5fc4b0" {...S} />
      <path d="M-10 -14 C -14 2 -14 16 -8 26 M10 -14 C 14 2 14 16 8 26 M0 -18 V28" stroke="#e9b84a" strokeWidth={2.5} fill="none" />
      <ellipse cy={6} rx={8} ry={11} fill="#fff6b0" />
      <path d="M-14 30 H14 L10 38 H-10Z" fill="#e9b84a" {...S} />
      <path d="M-4 -2 a7 7 0 1 0 8 10 a5.5 5.5 0 1 1 -8 -10Z" fill="#ffcf4a" />
    </g>
  ),
  ketupat: () => (
    <g>
      <path d="M0 -34 L32 0 L0 34 L-32 0Z" fill="#a9e6a0" {...S} />
      <path d="M-16 -17 L16 17 M16 -17 L-16 17 M-24 -8 L8 24 M24 -8 L-8 24 M-8 -24 L24 8 M8 -24 L-24 8" stroke="#6fbf6a" strokeWidth={2.5} />
      <path d="M0 -34 C 4 -44 12 -46 18 -42 M0 -34 C -4 -46 -14 -46 -18 -40" fill="none" stroke="#6fbf6a" strokeWidth={4} strokeLinecap="round" />
    </g>
  ),
  flagRedWhite: () => (
    <g>
      <path d="M-26 -38 V40" stroke={O} strokeWidth={4} strokeLinecap="round" />
      <circle cx={-26} cy={-40} r={4} fill="#ffe27a" {...S} strokeWidth={2} />
      <path d="M-24 -32 C -6 -40 10 -24 32 -32 V-6 C 10 2 -6 -14 -24 -6Z" fill="#ff6b6b" {...S} />
      <path d="M-24 -6 C -6 -14 10 2 32 -6 V20 C 10 28 -6 12 -24 20Z" fill="#fff" {...S} />
    </g>
  ),
  secretCard: () => (
    <g>
      <rect x={-38} y={-26} width={76} height={52} rx={9} fill="#fff6e9" {...S} />
      <path d="M-38 -12 H38" stroke="#ffc2d6" strokeWidth={6} />
      <rect x={-26} y={2} width={52} height={14} rx={5} fill="#efe6ff" stroke={O} strokeWidth={2} strokeDasharray="4 3" />
      <path d={starD(28, -26, 11)} fill="#ffe27a" {...S} strokeWidth={2} />
      <circle cx={-14} cy={9} r={2.2} fill={O} /><circle cx={-4} cy={9} r={2.2} fill={O} /><circle cx={6} cy={9} r={2.2} fill={O} /><circle cx={16} cy={9} r={2.2} fill={O} />
    </g>
  ),
  magnet: () => (
    <g transform="rotate(-20)">
      <path d="M-26 -30 V4 C -26 22 -14 32 0 32 C 14 32 26 22 26 4 V-30 H10 V4 C 10 12 6 16 0 16 C -6 16 -10 12 -10 4 V-30Z" fill="#ff8fa8" {...S} />
      <rect x={-26} y={-34} width={16} height={12} rx={3} fill="#e9f8ff" {...S} />
      <rect x={10} y={-34} width={16} height={12} rx={3} fill="#e9f8ff" {...S} />
      <path d="M-38 -40 l-6 -6 M38 -40 l6 -6 M0 -44 v-6" stroke="#ffcf4a" strokeWidth={4} strokeLinecap="round" />
    </g>
  ),
  bubble: () => (
    <g>
      <circle r={36} fill="#c9e7ff" opacity={0.55} stroke="#8fc6ef" strokeWidth={3} />
      <ellipse cx={-13} cy={-15} rx={9} ry={14} fill="#fff" opacity={0.8} transform="rotate(35 -13 -15)" />
      <path d={starD(6, 6, 13)} fill="#ffe27a" {...S} strokeWidth={2} />
    </g>
  ),
  key: () => (
    <g transform="rotate(-35)">
      <circle cx={-18} cy={0} r={16} fill="#ffe27a" {...S} />
      <circle cx={-18} cy={0} r={6} fill="#fff6e9" {...S} strokeWidth={2} />
      <path d="M-2 -5 H34 V5 H-2Z" fill="#ffe27a" {...S} />
      <path d="M22 5 V15 M30 5 V12" {...S} strokeWidth={5} />
    </g>
  ),
};
