import type { ReactElement } from 'react';

/**
 * Illustrations for Yumori's Home (virtual pet). Same rules as art.tsx:
 * 100×100 box centred on (0,0), soft pastel fills, #6b4a5a rounded outline.
 */

const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function Face({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={-6} cy={0} rx={2} ry={2.6} fill={O} />
      <ellipse cx={6} cy={0} rx={2} ry={2.6} fill={O} />
      <path d="M-2.5 3.5 Q0 6 2.5 3.5" fill="none" stroke={O} strokeWidth={1.6} strokeLinecap="round" />
      <ellipse cx={-10} cy={4} rx={3} ry={1.8} fill="#ff8fb1" opacity={0.75} />
      <ellipse cx={10} cy={4} rx={3} ry={1.8} fill="#ff8fb1" opacity={0.75} />
    </g>
  );
}

export const artPet: Record<string, () => ReactElement> = {
  apple: () => (
    <g>
      <path d="M0 -18 C 18 -30 38 -14 32 8 C 28 26 14 36 0 32 C -14 36 -28 26 -32 8 C -38 -14 -18 -30 0 -18Z" fill="#ff9a9a" {...S} />
      <path d="M0 -18 C 0 -26 2 -32 6 -36" fill="none" {...S} strokeWidth={3} />
      <path d="M4 -30 C 12 -40 24 -36 22 -28 C 14 -24 8 -26 4 -30Z" fill="#9fe3c4" {...S} strokeWidth={2} />
      <ellipse cx={-18} cy={-6} rx={4} ry={8} fill="#fff" opacity={0.5} transform="rotate(20 -18 -6)" />
      <Face y={8} s={0.9} />
    </g>
  ),
  mochi: () => (
    <g>
      <ellipse cx={0} cy={22} rx={34} ry={8} fill="#e8d9c4" {...S} />
      <path d="M-32 16 C -34 -10 -18 -26 0 -26 C 18 -26 34 -10 32 16 C 20 24 -20 24 -32 16Z" fill="#ffe3ec" {...S} />
      <path d="M-18 -20 C -10 -24 0 -25 8 -24" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.8} />
      <path d="M8 -26 C 12 -34 20 -34 22 -28 C 18 -24 12 -24 8 -26Z" fill="#9fe3c4" {...S} strokeWidth={2} />
      <Face y={4} s={0.95} />
    </g>
  ),
  muffin: () => (
    <g>
      <path d="M-24 0 L-18 34 L18 34 L24 0Z" fill="#ffc2d6" {...S} />
      <path d="M-12 2 L-9 34 M0 2 V34 M12 2 L9 34" stroke="#ff9fbd" strokeWidth={2} />
      <path d="M-30 4 C -36 -16 -18 -32 0 -30 C 18 -32 36 -16 30 4 C 18 10 -18 10 -30 4Z" fill="#c9a4e8" {...S} />
      {[[-14, -14], [6, -20], [16, -6], [-4, -4]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.4} fill="#6b4fa8" />
      ))}
      <Face y={18} s={0.8} />
    </g>
  ),
  candy: () => (
    <g>
      <path d="M0 10 V44" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
      <path d="M0 10 V44" stroke={O} strokeWidth={2} strokeLinecap="round" opacity={0.6} />
      <circle cx={0} cy={-10} r={26} fill="#fff" {...S} />
      <path d="M0 -10 m-18 0 a18 18 0 1 1 18 18 a12 12 0 1 1 -12 -12 a7 7 0 1 1 7 7" fill="none" stroke="#ff8fb1" strokeWidth={6} strokeLinecap="round" />
      <path d="M0 -10 m-10 -14 a20 20 0 0 1 20 2" fill="none" stroke="#9fe3c4" strokeWidth={5} strokeLinecap="round" />
    </g>
  ),
  soap: () => (
    <g>
      <rect x={-30} y={-12} width={60} height={34} rx={14} fill="#bfefff" {...S} />
      <path d="M-20 -4 C -10 -8 6 -8 18 -4" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
      {[[-22, -24, 8], [0, -30, 10], [20, -22, 7], [12, -40, 5]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.85} {...S} strokeWidth={1.6} />
      ))}
      <Face y={6} s={0.85} />
    </g>
  ),
  ball: () => (
    <g>
      <circle r={30} fill="#fff6e9" {...S} />
      <path d="M-30 0 C -18 -10 18 -10 30 0" fill="#ff9fbd" stroke="none" />
      <path d="M-29 -6 C -16 -16 16 -16 29 -6 C 22 -24 -22 -24 -29 -6Z" fill="#ffd34d" {...S} strokeWidth={1.8} />
      <path d="M-28 8 C -16 18 16 18 28 8 C 20 26 -20 26 -28 8Z" fill="#9fe3c4" {...S} strokeWidth={1.8} />
      <circle r={30} fill="none" {...S} />
      <ellipse cx={-12} cy={-16} rx={6} ry={3} fill="#fff" opacity={0.8} />
    </g>
  ),
  bathTub: () => (
    <g>
      <path d="M-44 -2 H44 C 44 22 30 34 0 34 C -30 34 -44 22 -44 -2Z" fill="#fff" {...S} />
      <rect x={-48} y={-8} width={96} height={10} rx={5} fill="#cfe8ff" {...S} />
      <path d="M-30 34 L-34 42 M30 34 L34 42" stroke={O} strokeWidth={4} strokeLinecap="round" />
    </g>
  ),
  bowl: () => (
    <g>
      <ellipse cx={0} cy={-4} rx={36} ry={10} fill="#fff0d6" {...S} />
      <path d="M-36 -4 C -34 22 -18 32 0 32 C 18 32 34 22 36 -4" fill="#ffc2d6" {...S} />
      <path d="M-20 14 C -10 20 10 20 20 14" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
    </g>
  ),
  memoryBook: () => (
    <g>
      <rect x={-30} y={-36} width={60} height={72} rx={8} fill="#c9b6f2" {...S} />
      <rect x={-22} y={-36} width={6} height={72} fill="#b39ce6" />
      <path d="M2 -12 C -10 -24 -22 -8 2 8 C 26 -8 14 -24 2 -12Z" fill="#ff9fbd" {...S} strokeWidth={2} />
      <path d="M-14 22 H18" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
      <rect x={-30} y={-36} width={60} height={72} rx={8} fill="none" {...S} />
    </g>
  ),
  pillow: () => (
    <g>
      <path d="M-38 -12 C -40 -26 -26 -28 0 -26 C 26 -28 40 -26 38 -12 C 42 4 42 14 38 22 C 26 28 -26 28 -38 22 C -42 14 -42 4 -38 -12Z" fill="#fff4e3" {...S} />
      <path d="M-22 -4 C -10 2 10 2 22 -4" fill="none" stroke="#ffc2d6" strokeWidth={3} strokeLinecap="round" />
      <circle cx={-20} cy={10} r={3} fill="#ffc2d6" />
      <circle cx={20} cy={10} r={3} fill="#ffc2d6" />
    </g>
  ),
  medkit: () => (
    <g>
      <path d="M-14 -20 V-32 H14 V-20" fill="none" {...S} strokeWidth={5} />
      <rect x={-38} y={-20} width={76} height={54} rx={13} fill="#a9e6d5" {...S} />
      <path d="M-38 -2 H38" {...S} strokeWidth={2} />
      <circle cy={6} r={18} fill="#fff" {...S} />
      <path d="M0 17 C-15 7 -11 -6 0 1 C11 -6 15 7 0 17Z" fill="#ff8fb1" {...S} strokeWidth={2} />
    </g>
  ),
  hanger: () => (
    <g>
      <path d="M0 -16 C0 -26 12 -24 11 -33 C10 -43 -8 -42 -9 -32" fill="none" {...S} strokeWidth={4.5} />
      <path d="M0 -16 L38 10 C42 16 38 20 32 20 H-32 C-38 20 -42 16 -38 10Z" fill="none" {...S} strokeWidth={5} />
      <path d="M-26 6 L-10 -4 C-4 2 4 2 10 -4 L26 6 L20 38 H-20Z" fill="#ffc2d6" {...S} />
      <path d="M0 26 C-8 20 -6 12 0 16 C6 12 8 20 0 26Z" fill="#fff" />
    </g>
  ),
  plaster: () => (
    <g transform="rotate(-28)">
      <rect x={-40} y={-15} width={80} height={30} rx={15} fill="#ffd0a8" {...S} />
      <rect x={-17} y={-15} width={34} height={30} fill="#fff3e0" {...S} strokeWidth={2} />
      <path d="M0 9 C-12 1 -8 -9 0 -4 C8 -9 12 1 0 9Z" fill="#ff8fb1" />
    </g>
  ),
  carrot: () => (
    <g>
      <path d="M0 -18 C-14 -24 -18 -36 -12 -42 C-6 -40 -2 -34 0 -28 C2 -36 4 -42 12 -44 C18 -36 12 -24 0 -18Z" fill="#9fe0ac" {...S} />
      <path d="M0 42 C-12 26 -24 4 -20 -10 C-14 -22 14 -22 20 -10 C24 4 12 26 0 42Z" fill="#ffb070" {...S} />
      <path d="M-18 6 h9 M20 -2 h-8 M-10 24 h7" {...S} strokeWidth={2} stroke="#e8894a" />
      <Face y={4} s={0.8} />
    </g>
  ),
  tomato: () => (
    <g>
      <circle cy={6} r={32} fill="#ff8f86" {...S} />
      <path d="M0 -20 C-8 -14 -18 -14 -24 -20 C-14 -24 -8 -28 -2 -30 L2 -40 L6 -30 C12 -28 18 -24 24 -20 C18 -14 8 -14 0 -20Z" fill="#8fd6a2" {...S} />
      <ellipse cx={-17} cy={-4} rx={4} ry={8} fill="#fff" opacity={0.5} transform="rotate(24 -17 -4)" />
      <Face y={10} />
    </g>
  ),
  cornCob: () => (
    <g>
      <path d="M0 -40 C18 -34 20 6 14 34 H-14 C-20 6 -18 -34 0 -40Z" fill="#ffe27a" {...S} />
      {[-24, -13].map((y) => <path key={y} d={`M-10 ${y} h20`} stroke="#eebf4a" strokeWidth={4} strokeDasharray="4 4" strokeLinecap="round" />)}
      <Face y={2} s={0.8} />
      <path d="M-4 40 C-26 36 -32 10 -24 -10 C-14 4 -10 22 -4 40Z M4 40 C26 36 32 10 24 -10 C14 4 10 22 4 40Z" fill="#9fe0ac" {...S} />
    </g>
  ),
  blueberry: () => (
    <g>
      <circle cy={6} r={31} fill="#9fb2f2" {...S} />
      <path d="M0 -28 L6 -18 L18 -20 L12 -10 L0 -8 L-12 -10 L-18 -20 L-6 -18Z" fill="#7c8fdc" {...S} strokeWidth={2} />
      <ellipse cx={-17} cy={0} rx={4} ry={7} fill="#fff" opacity={0.55} transform="rotate(24 -17 0)" />
      <Face y={12} />
    </g>
  ),
  pumpkin: () => (
    <g>
      <path d="M-2 -22 C-4 -34 2 -40 10 -40 L12 -32 C8 -32 6 -28 6 -22Z" fill="#8fd6a2" {...S} />
      <ellipse cx={-20} cy={8} rx={20} ry={28} fill="#ffb870" {...S} /><ellipse cx={20} cy={8} rx={20} ry={28} fill="#ffb870" {...S} />
      <ellipse cy={8} rx={20} ry={31} fill="#ffc98c" {...S} />
      <Face y={10} />
    </g>
  ),
  starBerry: () => (
    <g>
      <path d="M0 -34 L10 -13 L33 -10 L16 6 L21 30 L0 18 L-21 30 L-16 6 L-33 -10 L-10 -13Z" fill="#ffc2ec" {...S} strokeWidth={3} />
      <path d="M0 -32 C-8 -38 -14 -38 -18 -34 C-12 -28 -6 -28 0 -32 C6 -28 12 -28 18 -34 C14 -38 8 -38 0 -32Z" fill="#9fe0ac" {...S} strokeWidth={2} />
      <circle cx={-12} cy={-6} r={2} fill="#fff" /><circle cx={14} cy={-4} r={2} fill="#fff" /><Face y={4} s={0.8} />
    </g>
  ),
  camera: () => (
    <g>
      <path d="M-14 -22 L-8 -32 H8 L14 -22Z" fill="#ffc2d6" {...S} />
      <rect x={-38} y={-22} width={76} height={50} rx={12} fill="#ffc2d6" {...S} />
      <path d="M-37 2 H37" {...S} strokeWidth={2} />
      <circle cy={4} r={18} fill="#fff" {...S} /><circle cy={4} r={11} fill="#a9d8f5" {...S} /><circle cx={-4} cy={0} r={3.4} fill="#fff" />
      <circle cx={27} cy={-13} r={4} fill="#ffe27a" {...S} strokeWidth={2} />
    </g>
  ),
  seashell: () => (
    <g>
      <path d="M0 34 C-14 34 -14 26 -10 24 C-40 14 -42 -14 -26 -26 C-14 -36 14 -36 26 -26 C42 -14 40 14 10 24 C14 26 14 34 0 34Z" fill="#ffd0c2" {...S} />
      <path d="M0 24 V-30 M-5 24 L-18 -28 M5 24 L18 -28 M-8 22 L-32 -12 M8 22 L32 -12" {...S} strokeWidth={2} opacity={0.5} fill="none" />
    </g>
  ),
  letter: () => (
    <g>
      <rect x={-38} y={-26} width={76} height={54} rx={9} fill="#fff6e9" {...S} />
      <path d="M-34 -22 L0 8 L34 -22" fill="#ffe0ec" {...S} />
      <path d="M0 18 C-12 9 -9 -1 0 5 C9 -1 12 9 0 18Z" fill="#ff7fa6" {...S} strokeWidth={2} />
    </g>
  ),
};
