import type { ReactElement } from 'react';

/**
 * Illustrations added for the Living World expansion. Same rules as art.tsx:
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

function star(r: number, inner = 0.5) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * inner;
    d += `${i === 0 ? 'M' : 'L'}${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)} `;
  }
  return d + 'Z';
}

const cup = (fill: string, top: string, extra?: ReactElement) => (
  <g>
    <path d="M-24 -14 L24 -14 L18 32 C 17 38 -17 38 -18 32Z" fill="#fff" {...S} />
    <path d="M-22 -4 L22 -4 L18 30 C 17 35 -17 35 -18 30Z" fill={fill} />
    <path d="M-24 -14 L24 -14 L18 32 C 17 38 -17 38 -18 32Z" fill="none" {...S} />
    <ellipse cx={0} cy={-14} rx={24} ry={6} fill={top} {...S} />
    <path d="M24 0 C 36 0 36 18 21 20" fill="none" {...S} strokeWidth={3} />
    {extra}
    <Face y={14} s={0.8} />
  </g>
);

export const artWorld: Record<string, () => ReactElement> = {
  // ---------- icons & badges ----------
  puzzlePiece: () => (
    <path d="M-30 -30 H-8 C -10 -44 10 -44 8 -30 H30 V-8 C 44 -10 44 10 30 8 V30 H8 C 10 16 -10 16 -8 30 H-30 V8 C -16 10 -16 -10 -30 -8Z" fill="#ffc2d6" {...S} />
  ),
  magnifier: () => (
    <g>
      <path d="M14 14 L36 36" stroke={O} strokeWidth={10} strokeLinecap="round" />
      <path d="M14 14 L36 36" stroke="#f3c98b" strokeWidth={5} strokeLinecap="round" />
      <circle cx={-6} cy={-6} r={26} fill="#d6f3f4" {...S} strokeWidth={4} />
      <path d="M-20 -14 C -16 -22 -8 -26 0 -26" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
    </g>
  ),
  basket: () => (
    <g>
      <path d="M-30 -6 C -30 -40 30 -40 30 -6" fill="none" stroke={O} strokeWidth={6} />
      <path d="M-30 -6 C -30 -40 30 -40 30 -6" fill="none" stroke="#f3c98b" strokeWidth={3} />
      <path d="M-38 -6 H38 L30 30 C 28 36 -28 36 -30 30Z" fill="#f6d39c" {...S} />
      <path d="M-34 6 H34 M-32 18 H32" stroke="#d9a866" strokeWidth={3} />
      <path d="M-38 -6 H38" {...S} strokeWidth={4} />
      <path d={star(9)} fill="#ffe27a" {...S} strokeWidth={1.6} transform="translate(-14 -14)" />
      <path d={star(7)} fill="#ffe27a" {...S} strokeWidth={1.6} transform="translate(10 -16)" />
    </g>
  ),
  cake: () => (
    <g>
      <rect x={-34} y={2} width={68} height={30} rx={6} fill="#ffd6a8" {...S} />
      <rect x={-30} y={-24} width={60} height={28} rx={6} fill="#ffc2d6" {...S} />
      <path d="M-30 -12 C -24 -4 -20 -14 -14 -6 C -8 2 -4 -12 2 -4 C 8 4 14 -12 20 -4 C 24 2 28 -8 30 -10 V-18 H-30Z" fill="#fff6e9" />
      <rect x={-30} y={-24} width={60} height={28} rx={6} fill="none" {...S} />
      <circle cx={0} cy={-32} r={9} fill="#ff8fa8" {...S} />
      <path d="M0 -41 l-3 -5 M0 -41 l4 -4" stroke="#5fc49a" strokeWidth={2.5} strokeLinecap="round" />
      <Face y={18} s={0.85} />
    </g>
  ),
  musicNote: () => (
    <g>
      <path d="M-6 22 V-30 L26 -38 V12" fill="none" stroke={O} strokeWidth={6} strokeLinejoin="round" />
      <path d="M-6 -30 L26 -38 V-26 L-6 -18Z" fill="#b59ce8" {...S} />
      <ellipse cx={-16} cy={24} rx={13} ry={10} fill="#b59ce8" {...S} transform="rotate(-20 -16 24)" />
      <ellipse cx={16} cy={14} rx={13} ry={10} fill="#ffc2d6" {...S} transform="rotate(-20 16 14)" />
    </g>
  ),
  ribbon: () => (
    <g>
      <path d="M0 0 L-34 -22 C -42 -18 -42 18 -34 22Z" fill="#ff9fbd" {...S} />
      <path d="M0 0 L34 -22 C 42 -18 42 18 34 22Z" fill="#ff9fbd" {...S} />
      <path d="M-4 4 L-16 36 L-8 32 L-4 40Z M4 4 L16 36 L8 32 L4 40Z" fill="#ff8fb1" {...S} />
      <rect x={-9} y={-10} width={18} height={20} rx={7} fill="#ffc2d6" {...S} />
    </g>
  ),
  flowerCrown: () => (
    <g>
      <path d="M-40 8 C -20 22 20 22 40 8" fill="none" stroke="#8fdcb8" strokeWidth={6} strokeLinecap="round" />
      {[-30, -10, 10, 30].map((x, i) => (
        <g key={x} transform={`translate(${x} ${10 + (i === 1 || i === 2 ? 4 : 0)})`}>
          {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx={0} cy={-7} rx={5} ry={7} fill={['#ffc2d6', '#fff0a8', '#e0d2ff', '#ffd6a8'][i]} {...S} strokeWidth={1.8} transform={`rotate(${r})`} />)}
          <circle r={4} fill="#ffe27a" {...S} strokeWidth={1.6} />
        </g>
      ))}
    </g>
  ),
  lamp: () => (
    <g>
      <path d="M-26 -8 L-16 -38 H16 L26 -8Z" fill="#fff0a8" {...S} />
      <path d="M-18 -26 H18" stroke="#ffd34d" strokeWidth={3} />
      <rect x={-4} y={-8} width={8} height={30} fill="#f3c98b" {...S} />
      <ellipse cx={0} cy={26} rx={20} ry={7} fill="#ffc2d6" {...S} />
      <circle cx={0} cy={-20} r={30} fill="#fff6b0" opacity={0.25} />
    </g>
  ),
  sofa: () => (
    <g>
      <rect x={-40} y={-16} width={80} height={30} rx={12} fill="#c9b6f2" {...S} />
      <rect x={-46} y={-4} width={16} height={30} rx={7} fill="#b59ce8" {...S} />
      <rect x={30} y={-4} width={16} height={30} rx={7} fill="#b59ce8" {...S} />
      <rect x={-32} y={6} width={64} height={18} rx={7} fill="#e0d2ff" {...S} />
      <path d="M-36 26 V32 M36 26 V32" stroke={O} strokeWidth={4} strokeLinecap="round" />
      <circle cx={-14} cy={-4} r={6} fill="#ffc2d6" {...S} strokeWidth={1.8} />
    </g>
  ),
  drum: () => (
    <g>
      <path d="M-30 -10 V18 C -30 32 30 32 30 18 V-10" fill="#ff9fbd" {...S} />
      <path d="M-30 -4 L-14 22 L0 -4 L14 22 L30 -4" fill="none" stroke="#fff0a8" strokeWidth={3} />
      <ellipse cx={0} cy={-10} rx={30} ry={10} fill="#fff6e9" {...S} />
      <path d="M-26 -40 L-6 -14 M26 -40 L6 -14" stroke={O} strokeWidth={4} strokeLinecap="round" />
      <circle cx={-26} cy={-40} r={5} fill="#ffe27a" {...S} />
      <circle cx={26} cy={-40} r={5} fill="#ffe27a" {...S} />
    </g>
  ),
  handbell: () => (
    <g>
      <rect x={-5} y={-40} width={10} height={18} rx={4} fill="#f3c98b" {...S} />
      <path d="M-24 18 C -24 -10 -16 -24 0 -24 C 16 -24 24 -10 24 18 L30 24 H-30Z" fill="#ffe27a" {...S} />
      <circle cx={0} cy={30} r={6} fill="#ffd34d" {...S} />
      <path d="M-12 -10 C -10 -16 -6 -18 -2 -18" stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" />
    </g>
  ),
  xylophone: () => (
    <g transform="rotate(-10)">
      {['#ffc2d6', '#ffd6a8', '#fff0a8', '#bfefd8', '#c9e7ff', '#e0d2ff'].map((c, i) => (
        <rect key={c} x={-36 + i * 12.5} y={-26 + i * 3} width={10} height={52 - i * 6} rx={4} fill={c} {...S} strokeWidth={2} />
      ))}
      <path d="M-40 -12 L38 4 M-40 16 L38 18" stroke={O} strokeWidth={2} opacity={0.6} />
    </g>
  ),
  starJar: () => (
    <g>
      <rect x={-14} y={-40} width={28} height={10} rx={3} fill="#f3c98b" {...S} />
      <path d="M-22 -30 H22 C 30 -22 30 30 22 36 H-22 C -30 30 -30 -22 -22 -30Z" fill="#e9f8ff" {...S} />
      {[[-8, 18, 9], [10, 8, 8], [-4, -6, 7], [12, 26, 6], [-14, 30, 5]].map(([x, y, r], i) => (
        <path key={i} d={star(r)} fill="#ffe27a" {...S} strokeWidth={1.5} transform={`translate(${x} ${y})`} />
      ))}
      <path d="M-16 -20 V20" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
    </g>
  ),
  teddy: () => (
    <g>
      <circle cx={-18} cy={-28} r={9} fill="#e8b98a" {...S} />
      <circle cx={18} cy={-28} r={9} fill="#e8b98a" {...S} />
      <ellipse cx={0} cy={20} rx={24} ry={20} fill="#e8b98a" {...S} />
      <circle cx={0} cy={-14} r={22} fill="#f0c89c" {...S} />
      <ellipse cx={0} cy={-6} rx={9} ry={6} fill="#fff4e3" />
      <Face y={-12} s={0.85} />
      <ellipse cx={0} cy={22} rx={11} ry={10} fill="#fff4e3" />
      <path d="M-8 4 L0 10 L8 4 L8 12 L0 8 L-8 12Z" fill="#ff9fbd" {...S} strokeWidth={1.6} />
    </g>
  ),
  balloon: () => (
    <g>
      <path d="M0 22 C -4 30 6 34 0 44" fill="none" stroke={O} strokeWidth={2} />
      <ellipse cx={0} cy={-8} rx={24} ry={28} fill="#ffc2d6" {...S} />
      <path d="M-4 20 L4 20 L0 26Z" fill="#ff9fbd" {...S} strokeWidth={1.8} />
      <ellipse cx={-10} cy={-20} rx={5} ry={9} fill="#fff" opacity={0.6} transform="rotate(20 -10 -20)" />
    </g>
  ),
  mapScroll: () => (
    <g>
      <path d="M-34 -24 L-12 -32 L12 -24 L34 -32 V28 L12 36 L-12 28 L-34 36Z" fill="#fff4d6" {...S} />
      <path d="M-12 -32 V28 M12 -24 V36" stroke={O} strokeWidth={1.6} opacity={0.5} />
      <path d="M-26 20 C -18 4 -4 14 2 0 C 8 -12 18 -6 24 -18" fill="none" stroke="#ff8fb1" strokeWidth={2.5} strokeDasharray="4 4" />
      <path d="M20 -24 l4 6 m0 -6 l-4 6" stroke="#ff6f9b" strokeWidth={3} strokeLinecap="round" />
      <circle cx={-24} cy={22} r={4} fill="#8fdcb8" {...S} strokeWidth={1.6} />
    </g>
  ),
  sun: () => (
    <g>
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d="M0 -40 L5 -30 L-5 -30Z" fill="#ffd34d" {...S} strokeWidth={1.6} transform={`rotate(${i * 36})`} />
      ))}
      <circle r={24} fill="#ffe27a" {...S} />
      <Face y={2} s={1} />
    </g>
  ),
  chefHat: () => (
    <g>
      <path d="M-22 6 C -40 6 -40 -26 -20 -22 C -20 -40 4 -44 8 -30 C 22 -42 42 -24 26 -6 L22 6Z" fill="#fff" {...S} />
      <rect x={-22} y={4} width={44} height={22} rx={5} fill="#fff6e9" {...S} />
      <path d="M-10 10 V20 M0 10 V20 M10 10 V20" stroke="#eadff7" strokeWidth={3} strokeLinecap="round" />
    </g>
  ),
  palette: () => (
    <g>
      <path d="M0 -34 C 30 -34 40 -10 36 6 C 32 18 18 10 12 20 C 6 30 18 36 4 38 C -24 40 -40 20 -38 -2 C -36 -22 -20 -34 0 -34Z" fill="#fff4e3" {...S} />
      {[[-18, -14, '#ff9fbd'], [0, -22, '#ffe27a'], [18, -14, '#8fdcb8'], [-22, 8, '#b59ce8'], [22, 0, '#9ee3e6']].map(([x, y, c], i) => (
        <circle key={i} cx={x as number} cy={y as number} r={6} fill={c as string} {...S} strokeWidth={1.8} />
      ))}
      <circle cx={-4} cy={20} r={6} fill="#fff8ef" {...S} strokeWidth={1.8} />
    </g>
  ),
  stormCloud: () => (
    <g>
      <path d="M-30 14 C -44 14 -44 -6 -30 -6 C -30 -26 -6 -30 2 -16 C 12 -30 36 -22 32 -4 C 46 -4 46 14 32 14Z" fill="#8f86a8" {...S} />
      <path d="M-6 16 L-12 30 L-2 28 L-8 42" fill="none" stroke="#ffe27a" strokeWidth={4} strokeLinejoin="round" />
      <ellipse cx={-10} cy={2} rx={2.4} ry={3} fill={O} />
      <ellipse cx={8} cy={2} rx={2.4} ry={3} fill={O} />
      <path d="M-5 10 Q-1 6 3 10" fill="none" stroke={O} strokeWidth={1.8} strokeLinecap="round" />
    </g>
  ),
  starRainbow: () => (
    <g>
      <path d={star(34)} fill="#ffe27a" {...S} />
      <path d={star(24)} fill="#ffc2d6" />
      <path d={star(15)} fill="#c9e7ff" />
      <path d={star(34)} fill="none" {...S} />
      <Face y={4} s={0.9} />
    </g>
  ),
  starHeart: () => (
    <g>
      <path d={star(32)} fill="#ffc2d6" {...S} />
      <path d="M0 14 C -14 4 -10 -10 0 -4 C 10 -10 14 4 0 14Z" fill="#ff6f9b" {...S} strokeWidth={2} />
    </g>
  ),
  starMoon: () => (
    <g>
      <path d={star(32)} fill="#e0d2ff" {...S} />
      <path d="M6 -14 C -10 -12 -12 10 6 14 C -16 18 -20 -12 6 -14Z" fill="#fff0a8" {...S} strokeWidth={2} />
    </g>
  ),
  // ---------- café ingredients ----------
  matcha: () => cup('#bfe6a8', '#d8f5c4'),
  cocoa: () => cup('#c99a7a', '#e2bb9a', <ellipse cx={-6} cy={-16} rx={8} ry={3} fill="#fff" opacity={0.8} />),
  cream: () => (
    <g>
      <path d="M-26 20 C -34 8 -22 -2 -12 2 C -14 -14 0 -22 8 -12 C 16 -24 34 -10 24 4 C 34 8 30 22 22 22Z" fill="#fff" {...S} />
      <path d="M-14 12 C -6 6 6 6 14 12" fill="none" stroke="#eadff7" strokeWidth={3} strokeLinecap="round" />
      <path d="M0 -30 l3 6 l-6 0z" fill="#ff8fa8" />
      <rect x={-24} y={20} width={48} height={14} rx={5} fill="#c9e7ff" {...S} />
    </g>
  ),
  ice: () => (
    <g>
      <rect x={-26} y={-22} width={40} height={40} rx={8} fill="#d9f4ff" {...S} transform="rotate(-10)" />
      <rect x={-6} y={-6} width={34} height={34} rx={8} fill="#eafaff" {...S} transform="rotate(12)" />
      <path d="M-16 -14 L-6 -16" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
      <Face x={10} y={12} s={0.75} />
    </g>
  ),
  pancake: () => (
    <g>
      <ellipse cx={0} cy={26} rx={40} ry={9} fill="#fff" {...S} />
      {[14, 2, -10].map((y) => (
        <g key={y}>
          <ellipse cx={0} cy={y + 4} rx={32} ry={9} fill="#e9b26b" {...S} />
          <ellipse cx={0} cy={y} rx={32} ry={9} fill="#f6d39c" {...S} />
        </g>
      ))}
      <rect x={-8} y={-20} width={16} height={8} rx={2} fill="#fff3a8" {...S} strokeWidth={2} />
      <Face y={14} s={0.8} />
    </g>
  ),
  sponge: () => (
    <g>
      <path d="M-30 -14 L26 -26 L30 18 L-30 24Z" fill="#ffe7a8" {...S} />
      {[[-18, -2], [0, -10], [14, 4], [-10, 14], [18, -14]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2.5} fill="#f3c98b" />
      ))}
      <Face y={6} s={0.8} />
    </g>
  ),
  bread: () => (
    <g>
      <path d="M-28 30 V-6 C -40 -10 -36 -34 -16 -32 C -8 -40 8 -40 16 -32 C 36 -34 40 -10 28 -6 V30Z" fill="#f6d39c" {...S} />
      <path d="M-22 24 V-4 C -30 -8 -28 -26 -14 -24 C -6 -30 6 -30 14 -24 C 28 -26 30 -8 22 -4 V24Z" fill="#fff4e3" />
      <Face y={4} s={0.9} />
    </g>
  ),
  // ---------- café dishes ----------
  drinkStrawberry: () => cup('#ffc2d6', '#ffd6e4', <circle cx={10} cy={-20} r={6} fill="#ff8fa8" {...S} strokeWidth={1.8} />),
  drinkMatcha: () => cup('#bfe6a8', '#fff', <path d="M-12 -16 C -6 -22 6 -22 12 -16" fill="none" stroke="#9fd38a" strokeWidth={2.5} />),
  drinkCocoa: () => cup('#c99a7a', '#fff', <g><circle cx={-6} cy={-20} r={5} fill="#fff" {...S} strokeWidth={1.6} /><circle cx={6} cy={-20} r={5} fill="#ffc2d6" {...S} strokeWidth={1.6} /></g>),
  drinkHoney: () => cup('#fff3c4', '#fff8e0', <path d="M8 -22 C 14 -30 22 -24 16 -18" fill="#ffd34d" {...S} strokeWidth={1.6} />),
  drinkPeach: () => (
    <g>
      <path d="M-20 -26 H20 L16 34 H-16Z" fill="#ffe3d6" {...S} />
      <path d="M-18 -6 H18 L16 34 H-16Z" fill="#ffc3a8" />
      <path d="M-20 -26 H20 L16 34 H-16Z" fill="none" {...S} />
      <circle cx={-6} cy={6} r={3} fill="#fff" opacity={0.8} />
      <circle cx={6} cy={18} r={2.5} fill="#fff" opacity={0.8} />
      <path d="M8 -26 L18 -44" stroke="#ff8fb1" strokeWidth={4} strokeLinecap="round" />
      <Face y={14} s={0.75} />
    </g>
  ),
  parfait: () => (
    <g>
      <path d="M-24 -20 H24 L10 18 H-10Z" fill="#fff" {...S} />
      <path d="M-22 -14 H22 L19 -6 H-19Z" fill="#ffc2d6" />
      <path d="M-19 -6 H19 L15 4 H-15Z" fill="#fff6e9" />
      <path d="M-15 4 H15 L11 14 H-11Z" fill="#e9b26b" />
      <path d="M-24 -20 H24 L10 18 H-10Z" fill="none" {...S} />
      <rect x={-4} y={18} width={8} height={12} fill="#fff" {...S} />
      <ellipse cx={0} cy={32} rx={16} ry={5} fill="#fff" {...S} />
      <path d="M-18 -20 C -18 -34 18 -34 18 -20Z" fill="#fff" {...S} />
      <circle cx={0} cy={-34} r={7} fill="#ff8fa8" {...S} />
      <rect x={8} y={-40} width={6} height={18} rx={3} fill="#c99a7a" {...S} strokeWidth={1.8} transform="rotate(20 11 -31)" />
    </g>
  ),
  honeyToast: () => (
    <g>
      <ellipse cx={0} cy={28} rx={40} ry={9} fill="#fff" {...S} />
      <rect x={-26} y={-16} width={52} height={40} rx={8} fill="#f6d39c" {...S} />
      <rect x={-20} y={-10} width={40} height={28} rx={5} fill="#fff4e3" />
      <path d="M-18 -10 C -10 0 -6 -6 0 4 C 6 -6 10 2 18 -10" fill="#ffd34d" opacity={0.9} />
      <path d="M-10 -26 C -20 -26 -20 -14 -10 -14 C -4 -14 0 -18 0 -20 C 0 -24 -4 -26 -10 -26Z" fill="#fff" {...S} strokeWidth={2} />
      <Face y={8} s={0.8} />
    </g>
  ),
  pancakeStack: () => (
    <g>
      <ellipse cx={0} cy={28} rx={40} ry={9} fill="#fff" {...S} />
      {[16, 4, -8].map((y) => (
        <g key={y}>
          <ellipse cx={0} cy={y + 4} rx={30} ry={8} fill="#e9b26b" {...S} />
          <ellipse cx={0} cy={y} rx={30} ry={8} fill="#f6d39c" {...S} />
        </g>
      ))}
      <path d="M-20 -8 C -16 4 -10 -2 -6 8 C -2 -2 4 6 8 -4 C 12 6 18 0 22 -8Z" fill="#ffd34d" opacity={0.85} />
      <circle cx={-6} cy={-16} r={6} fill="#ff8fa8" {...S} strokeWidth={1.8} />
      <circle cx={8} cy={-14} r={5} fill="#ff8fa8" {...S} strokeWidth={1.8} />
    </g>
  ),
  // ---------- café customers ----------
  kitty: () => (
    <g>
      <path d="M-26 -10 L-30 -40 L-8 -26Z M26 -10 L30 -40 L8 -26Z" fill="#fff4e3" {...S} />
      <path d="M-24 -18 L-26 -34 L-14 -26Z M24 -18 L26 -34 L14 -26Z" fill="#ffc2d6" />
      <ellipse cx={0} cy={2} rx={32} ry={28} fill="#fff4e3" {...S} />
      <path d="M-12 -24 C -8 -30 -2 -28 0 -22 C 2 -28 8 -30 12 -24" fill="#f6d39c" />
      <Face y={4} s={1.1} />
      <path d="M-34 8 H-20 M-34 14 H-20 M34 8 H20 M34 14 H20" stroke={O} strokeWidth={1.4} />
    </g>
  ),
  bear: () => (
    <g>
      <circle cx={-24} cy={-22} r={10} fill="#c99a7a" {...S} />
      <circle cx={24} cy={-22} r={10} fill="#c99a7a" {...S} />
      <ellipse cx={0} cy={2} rx={32} ry={28} fill="#d9ae8a" {...S} />
      <ellipse cx={0} cy={12} rx={12} ry={9} fill="#fff4e3" />
      <Face y={4} s={1.1} />
    </g>
  ),
  duck: () => (
    <g>
      <ellipse cx={0} cy={4} rx={30} ry={28} fill="#fff3a8" {...S} />
      <path d="M-2 -30 C 2 -38 8 -38 6 -30" fill="none" {...S} />
      <ellipse cx={0} cy={12} rx={11} ry={6} fill="#ffb36b" {...S} strokeWidth={2} />
      <ellipse cx={-10} cy={-2} rx={2.4} ry={3} fill={O} />
      <ellipse cx={10} cy={-2} rx={2.4} ry={3} fill={O} />
      <ellipse cx={-18} cy={6} rx={4} ry={2.4} fill="#ff8fb1" opacity={0.7} />
      <ellipse cx={18} cy={6} rx={4} ry={2.4} fill="#ff8fb1" opacity={0.7} />
    </g>
  ),
  // ---------- room ----------
  bed: () => (
    <g>
      <rect x={-44} y={-30} width={14} height={58} rx={5} fill="#f3c98b" {...S} />
      <rect x={-34} y={-2} width={78} height={22} rx={8} fill="#fff" {...S} />
      <rect x={-6} y={-6} width={50} height={26} rx={9} fill="#ffc2d6" {...S} />
      <ellipse cx={-20} cy={-6} rx={12} ry={8} fill="#fff6e9" {...S} />
      <path d="M2 4 H40" stroke="#ff9fbd" strokeWidth={2} strokeDasharray="4 4" />
      <path d="M-36 20 V30 M40 20 V30" stroke={O} strokeWidth={4} strokeLinecap="round" />
    </g>
  ),
  armchair: () => (
    <g>
      <rect x={-26} y={-32} width={52} height={40} rx={14} fill="#bfefd8" {...S} />
      <rect x={-34} y={-6} width={14} height={30} rx={7} fill="#a9e6c3" {...S} />
      <rect x={20} y={-6} width={14} height={30} rx={7} fill="#a9e6c3" {...S} />
      <rect x={-22} y={4} width={44} height={18} rx={7} fill="#d8f5e7" {...S} />
      <path d="M-26 24 V32 M26 24 V32" stroke={O} strokeWidth={4} strokeLinecap="round" />
    </g>
  ),
  table: () => (
    <g>
      <ellipse cx={0} cy={-10} rx={40} ry={11} fill="#f6d39c" {...S} />
      <path d="M-40 -10 V-4 C -40 4 40 4 40 -4 V-10" fill="#e9b26b" {...S} />
      <path d="M-26 0 L-30 32 M26 0 L30 32 M0 4 V34" stroke={O} strokeWidth={4} strokeLinecap="round" />
      <path d="M-26 0 L-30 32 M26 0 L30 32 M0 4 V34" stroke="#f3c98b" strokeWidth={2} strokeLinecap="round" />
    </g>
  ),
  chair: () => (
    <g>
      <rect x={-20} y={-40} width={40} height={34} rx={10} fill="#ffd6a8" {...S} />
      <path d="M-12 -30 H12 M-12 -20 H12" stroke="#f3c98b" strokeWidth={3} strokeLinecap="round" />
      <rect x={-24} y={-6} width={48} height={12} rx={5} fill="#ffc2d6" {...S} />
      <path d="M-18 6 V36 M18 6 V36" stroke={O} strokeWidth={4} strokeLinecap="round" />
    </g>
  ),
  floorLamp: () => (
    <g>
      <path d="M-20 -24 L-12 -46 H12 L20 -24Z" fill="#ffd6e4" {...S} />
      <path d="M0 -24 V36" stroke={O} strokeWidth={4} />
      <ellipse cx={0} cy={38} rx={16} ry={5} fill="#c9b6f2" {...S} />
      <circle cx={0} cy={-30} r={26} fill="#fff6b0" opacity={0.22} />
    </g>
  ),
  bookshelf: () => (
    <g>
      <rect x={-32} y={-44} width={64} height={88} rx={6} fill="#f3c98b" {...S} />
      <path d="M-32 -14 H32 M-32 16 H32" stroke={O} strokeWidth={2.5} />
      {[
        ['#ffc2d6', -26, -40, 8, 24], ['#c9e7ff', -17, -38, 7, 22], ['#bfefd8', -9, -40, 9, 24], ['#fff0a8', 12, -36, 8, 20],
        ['#e0d2ff', -26, -10, 9, 24], ['#ffd6a8', -16, -8, 7, 22], ['#ffc2d6', 4, -10, 8, 24], ['#bfefd8', 14, -8, 10, 22],
        ['#fff0a8', -24, 20, 8, 22], ['#c9e7ff', -14, 22, 8, 20],
      ].map(([c, x, y, w, h], i) => (
        <rect key={i} x={x as number} y={y as number} width={w as number} height={h as number} rx={2} fill={c as string} {...S} strokeWidth={1.6} />
      ))}
      <circle cx={16} cy={32} r={8} fill="#a9e6c3" {...S} strokeWidth={1.8} />
    </g>
  ),
  window: () => (
    <g>
      <rect x={-34} y={-36} width={68} height={64} rx={30} fill="#cfe8ff" {...S} />
      <circle cx={14} cy={-14} r={7} fill="#fff0a8" />
      <path d="M-20 10 C -14 2 -6 2 0 8 C 6 0 16 2 20 10" fill="#fff" opacity={0.9} />
      <path d="M0 -36 V28 M-34 -4 H34" stroke={O} strokeWidth={2.5} />
      <rect x={-34} y={-36} width={68} height={64} rx={30} fill="none" {...S} strokeWidth={3} />
      <rect x={-40} y={26} width={80} height={8} rx={3} fill="#fff4e3" {...S} />
      <path d="M-34 -32 C -44 -10 -42 14 -38 26 M34 -32 C 44 -10 42 14 38 26" fill="none" stroke="#ffc2d6" strokeWidth={6} strokeLinecap="round" />
    </g>
  ),
  frame: () => (
    <g>
      <rect x={-30} y={-26} width={60} height={50} rx={6} fill="#f3c98b" {...S} />
      <rect x={-22} y={-18} width={44} height={34} rx={3} fill="#fff6e9" {...S} strokeWidth={1.6} />
      <g transform="translate(0 2) scale(0.42)">
        <path d="M-18 -2 C -22 12 -20 26 -10 30 C 0 34 0 34 10 30 C 20 26 22 12 18 -2Z" fill="#fff4e3" {...S} />
        <path d="M-34 2 C -36 -24 -18 -36 0 -36 C 18 -36 36 -24 34 2 C 24 8 -24 8 -34 2Z" fill="#f9a9c6" {...S} />
      </g>
      <path d="M0 -26 L0 -40" stroke={O} strokeWidth={2} />
    </g>
  ),
  clock: () => (
    <g>
      <circle r={30} fill="#fff6e9" {...S} strokeWidth={3} />
      <circle r={24} fill="#fff" stroke="#ffc2d6" strokeWidth={3} />
      {[0, 90, 180, 270].map((r) => <circle key={r} cx={0} cy={-19} r={2.2} fill={O} transform={`rotate(${r})`} />)}
      <path d="M0 0 V-14 M0 0 L10 6" stroke={O} strokeWidth={3} strokeLinecap="round" />
      <circle r={3} fill="#ff8fb1" />
      <path d="M-22 -26 L-30 -34 M22 -26 L30 -34" stroke={O} strokeWidth={5} strokeLinecap="round" />
    </g>
  ),
  rugRound: () => (
    <g>
      <ellipse rx={46} ry={20} fill="#ffd6e4" {...S} />
      <ellipse rx={34} ry={13} fill="#fff0f6" stroke="#ff9fbd" strokeWidth={2} strokeDasharray="5 4" />
      <ellipse rx={18} ry={6} fill="#ffc2d6" />
    </g>
  ),
  rugRect: () => (
    <g>
      <rect x={-46} y={-18} width={92} height={36} rx={8} fill="#c9e7ff" {...S} />
      <path d="M-36 -8 H36 M-36 0 H36 M-36 8 H36" stroke="#fff" strokeWidth={3} />
      <path d="M-46 -12 h-5 M-46 -4 h-5 M-46 4 h-5 M-46 12 h-5 M46 -12 h5 M46 -4 h5 M46 4 h5 M46 12 h5" stroke={O} strokeWidth={2} />
    </g>
  ),
  plantPot: () => (
    <g>
      <path d="M0 -6 C -20 -16 -26 -38 -10 -42 C -2 -30 -2 -18 0 -6 C 4 -26 18 -40 28 -30 C 22 -16 10 -10 0 -6Z" fill="#a9e6c3" {...S} />
      <path d="M0 -6 C -10 -20 -30 -14 -30 -2 C -18 2 -8 -2 0 -6Z" fill="#8fdcb8" {...S} />
      <path d="M-20 -4 H20 L14 34 H-14Z" fill="#ffb59a" {...S} />
      <rect x={-23} y={-8} width={46} height={10} rx={4} fill="#ff9f86" {...S} />
      <Face y={16} s={0.8} />
    </g>
  ),
  cactus: () => (
    <g>
      <path d="M-10 14 V-26 C -10 -40 10 -40 10 -26 V14Z" fill="#a9e6c3" {...S} />
      <path d="M-10 -4 H-20 C -26 -4 -26 -20 -20 -20" fill="none" stroke={O} strokeWidth={9} strokeLinecap="round" />
      <path d="M-10 -4 H-20 C -26 -4 -26 -20 -20 -20" fill="none" stroke="#a9e6c3" strokeWidth={5} strokeLinecap="round" />
      <circle cx={0} cy={-36} r={5} fill="#ff9fbd" {...S} strokeWidth={1.8} />
      <path d="M-16 12 H16 L12 36 H-12Z" fill="#c9b6f2" {...S} />
      <Face y={-14} s={0.6} />
    </g>
  ),
  cushion: () => (
    <g>
      <path d="M-30 -20 C -20 -26 20 -26 30 -20 C 36 -6 36 6 30 20 C 20 26 -20 26 -30 20 C -36 6 -36 -6 -30 -20Z" fill="#fff0a8" {...S} />
      <path d="M0 -6 C -10 -16 -20 -2 0 10 C 20 -2 10 -16 0 -6Z" fill="#ff9fbd" {...S} strokeWidth={2} />
    </g>
  ),
  shelf: () => (
    <g>
      <rect x={-40} y={6} width={80} height={8} rx={3} fill="#f3c98b" {...S} />
      <path d="M-30 14 L-24 24 M30 14 L24 24" stroke={O} strokeWidth={3} strokeLinecap="round" />
      <rect x={-32} y={-16} width={14} height={22} rx={4} fill="#c9e7ff" {...S} strokeWidth={2} />
      <circle cx={0} cy={-4} r={10} fill="#ffc2d6" {...S} strokeWidth={2} />
      <path d="M18 6 V-14 L30 -18 V6Z" fill="#bfefd8" {...S} strokeWidth={2} />
    </g>
  ),
  garland: () => (
    <g>
      <path d="M-46 -20 C -20 6 20 6 46 -20" fill="none" stroke={O} strokeWidth={2} />
      {[-34, -12, 12, 34].map((x, i) => {
        const y = -20 + 20 * (1 - Math.pow(x / 46, 2)) - 2;
        return <path key={x} d={star(10)} fill={['#ffe27a', '#ffc2d6', '#c9e7ff', '#bfefd8'][i]} {...S} strokeWidth={1.8} transform={`translate(${x} ${y + 8})`} />;
      })}
    </g>
  ),
  fairyLights: () => (
    <g>
      <path d="M-46 -14 C -30 4 -16 4 0 -10 C 16 4 30 4 46 -14" fill="none" stroke="#8fdcb8" strokeWidth={2} />
      {[-38, -24, -10, 10, 24, 38].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i % 3 === 1 ? 0 : -4})`}>
          <circle r={9} fill={['#fff6b0', '#ffd6e4', '#d6f3f4'][i % 3]} opacity={0.5} />
          <ellipse rx={4} ry={6} fill={['#ffe27a', '#ff9fbd', '#9ee3e6'][i % 3]} {...S} strokeWidth={1.6} />
        </g>
      ))}
    </g>
  ),
  mirror: () => (
    <g>
      <ellipse rx={26} ry={36} fill="#f3c98b" {...S} />
      <ellipse rx={19} ry={29} fill="#e9f8ff" {...S} strokeWidth={1.8} />
      <path d="M-8 -16 L4 -24 M-10 -6 L8 -18" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
      <path d={star(7)} fill="#ffc2d6" {...S} strokeWidth={1.5} transform="translate(0 -40)" />
    </g>
  ),
  desk: () => (
    <g>
      <rect x={-44} y={-8} width={88} height={10} rx={3} fill="#f6d39c" {...S} />
      <rect x={14} y={2} width={26} height={30} rx={3} fill="#f3c98b" {...S} />
      <path d="M20 14 H34" stroke={O} strokeWidth={2.5} strokeLinecap="round" />
      <path d="M-38 2 V32" stroke={O} strokeWidth={4} strokeLinecap="round" />
      <rect x={-30} y={-26} width={10} height={18} rx={2} fill="#c9e7ff" {...S} strokeWidth={1.8} />
      <path d="M0 -8 L-4 -28 L8 -30Z" fill="#ffe27a" {...S} strokeWidth={1.8} />
    </g>
  ),
  toyBox: () => (
    <g>
      <rect x={-34} y={-10} width={68} height={40} rx={6} fill="#ffc2d6" {...S} />
      <rect x={-38} y={-18} width={76} height={12} rx={4} fill="#ff9fbd" {...S} />
      <circle cx={-14} cy={-24} r={8} fill="#c9e7ff" {...S} strokeWidth={2} />
      <path d="M8 -18 L14 -34 L22 -18" fill="#fff0a8" {...S} strokeWidth={2} />
      <path d={star(9)} fill="#fff0a8" {...S} strokeWidth={1.6} transform="translate(0 10)" />
    </g>
  ),
  fireplace: () => (
    <g>
      <rect x={-40} y={-30} width={80} height={62} rx={8} fill="#ffd6c4" {...S} />
      <rect x={-46} y={-38} width={92} height={12} rx={4} fill="#f3c98b" {...S} />
      <path d="M-22 32 V0 C -22 -16 22 -16 22 0 V32Z" fill="#6b4a5a" />
      <path d="M-10 30 C -16 18 -6 12 -4 2 C 4 10 2 16 6 10 C 14 18 12 26 8 30Z" fill="#ffb36b" />
      <path d="M-4 30 C -6 22 0 18 0 12 C 4 18 6 24 4 30Z" fill="#ffe27a" />
    </g>
  ),
};
