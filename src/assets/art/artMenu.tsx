import type { ReactElement } from 'react';

/**
 * Patisserie and coffee-bar dishes for Yumori's Little Café.
 * 100×100 box centred on (0,0), soft pastel fills, #6b4a5a rounded outline.
 */
const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const T = { ...S, strokeWidth: 2 };

const Face = ({ x = 0, y = 0, s = 0.85 }: { x?: number; y?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={-6} cy={0} rx={2} ry={2.6} fill={O} />
    <ellipse cx={6} cy={0} rx={2} ry={2.6} fill={O} />
    <path d="M-2.5 3.5 Q0 6 2.5 3.5" fill="none" stroke={O} strokeWidth={1.6} strokeLinecap="round" />
    <ellipse cx={-10} cy={4} rx={3} ry={1.8} fill="#ff8fb1" opacity={0.75} />
    <ellipse cx={10} cy={4} rx={3} ry={1.8} fill="#ff8fb1" opacity={0.75} />
  </g>
);
const Plate = ({ y = 30, w = 42 }: { y?: number; w?: number }) => <><ellipse cx={0} cy={y} rx={w} ry={9} fill="#fff" {...S} /><ellipse cx={0} cy={y - 1} rx={w - 9} ry={5} fill="#ffe3ec" /></>;
const Berry = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-9 -5 C -11 6 -3 12 0 12 C 3 12 11 6 9 -5 C 4 -9 -4 -9 -9 -5Z" fill="#ff7f9e" {...T} />
    <path d="M-6 -7 L0 -3 L6 -7 L2 -11 L-2 -11Z" fill="#9fe3c4" {...T} strokeWidth={1.6} />
    <circle cx={-3} cy={1} r={0.9} fill="#fff" /><circle cx={3} cy={3} r={0.9} fill="#fff" /><circle cx={0} cy={7} r={0.9} fill="#fff" />
  </g>
);
const Blue = ({ x, y, r = 5 }: { x: number; y: number; r?: number }) => <><circle cx={x} cy={y} r={r} fill="#8a9cf0" {...T} /><circle cx={x - 1.5} cy={y - 1.5} r={1.3} fill="#fff" opacity={0.8} /></>;
/** a tall glass with stacked liquids, bottom first */
const Tall = ({ layers, id, children, ice = true }: { layers: [string, number][]; id: string; children?: ReactElement | ReactElement[]; ice?: boolean }) => (
  <g>
    <defs><linearGradient id={id} x1={0} y1={1} x2={0} y2={0}>{layers.map(([c, o], i) => <stop key={i} offset={o} stopColor={c} />)}</linearGradient></defs>
    <ellipse cx={0} cy={38} rx={24} ry={5} fill="#ead9ea" />
    <path d="M-23 -26 L23 -26 L18 34 Q0 40 -18 34Z" fill="#f2fbff" {...S} />
    <path d="M-21 -16 L21 -16 L17 32 Q0 37 -17 32Z" fill={`url(#${id})`} />
    {ice && <><rect x={-15} y={-14} width={12} height={12} rx={3} fill="#fff" opacity={0.6} transform="rotate(-10 -9 -8)" /><rect x={3} y={-12} width={11} height={11} rx={3} fill="#fff" opacity={0.6} transform="rotate(14 8 -6)" /></>}
    {children}
    <path d="M-23 -26 L23 -26 L18 34 Q0 40 -18 34Z" fill="none" {...S} />
    <path d="M-16 -18 L-13 26" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.75} />
  </g>
);
/** a wide coffee cup seen a little from above, so the art on top shows */
const Wide = ({ top, children }: { top: string; children?: ReactElement | ReactElement[] }) => (
  <g>
    <ellipse cx={0} cy={34} rx={42} ry={8} fill="#ffe3ec" {...S} />
    <path d="M30 -2 C 48 -6 46 20 24 18" fill="none" {...S} strokeWidth={5} />
    <path d="M-36 -10 C -36 22 -20 34 0 34 C 20 34 36 22 36 -10Z" fill="#fff" {...S} />
    <ellipse cx={0} cy={-10} rx={36} ry={17} fill="#fff" {...S} />
    <ellipse cx={0} cy={-9} rx={31} ry={13.5} fill={top} />
    {children}
    <Face y={20} s={0.8} />
  </g>
);
const Steam = () => <path d="M-8 -30 C -13 -36 -3 -40 -8 -46 M8 -30 C 3 -36 13 -40 8 -46" fill="none" stroke="#c9b6e8" strokeWidth={2.5} strokeLinecap="round" />;
const Swirl = ({ c, y = 0, s = 1 }: { c: string; y?: number; s?: number }) => (
  <g transform={`translate(0 ${y}) scale(${s})`}>
    <path d="M-27 4 C -34 -8 -18 -13 0 -13 C 18 -13 34 -8 27 4 C 18 11 -18 11 -27 4Z" fill={c} {...S} />
    <path d="M-20 -10 C -25 -21 -10 -25 2 -25 C 16 -25 25 -19 19 -10 C 12 -4 -12 -4 -20 -10Z" fill={c} {...S} />
    <path d="M-11 -23 C -14 -33 0 -34 2 -42 C 9 -36 15 -29 10 -23 C 5 -18 -6 -18 -11 -23Z" fill={c} {...S} />
    <path d="M-18 -1 C -8 4 8 4 18 -1 M-11 -15 C -4 -11 6 -11 12 -15" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" opacity={0.75} />
  </g>
);

export const artMenu: Record<string, () => ReactElement> = {
  caffeLatte: () => <Wide top="#b9784c"><path d="M0 0 C -20 -8 -13 -22 0 -15 C 13 -22 20 -8 0 0Z" fill="#fffaf2" /><Steam /></Wide>,
  cappuccino: () => (
    <Wide top="#b9784c">
      <circle cx={-14} cy={-16} r={5} fill="#fffaf2" /><circle cx={14} cy={-16} r={5} fill="#fffaf2" />
      <ellipse cx={0} cy={-9} rx={20} ry={10.5} fill="#fffaf2" />
      <path d="M-9 -10 q2.5 2.4 5 0 M4 -10 q2.5 2.4 5 0 M-2 -6 q2 2 4 0" fill="none" stroke="#8a5642" strokeWidth={1.7} strokeLinecap="round" />
    </Wide>
  ),
  einspanner: () => <Tall id="mEin" ice={false} layers={[['#5e3a2d', 0], ['#7a4a35', 0.7], ['#7a4a35', 1]]}><Swirl c="#fffaf2" y={-22} s={0.74} /><g fill="#a8715a"><circle cx={-8} cy={-26} r={1.3} /><circle cx={4} cy={-32} r={1.3} /><circle cx={9} cy={-24} r={1.3} /><circle cx={-3} cy={-38} r={1.2} /></g><Face y={14} /></Tall>,
  macchiato: () => <Tall id="mMac" layers={[['#fffaf6', 0], ['#fdf1e4', 0.45], ['#c48f66', 0.66], ['#8a5a44', 1]]}><ellipse cx={0} cy={-22} rx={20} ry={7} fill="#fffaf2" {...S} /><path d="M-15 -24 L-5 -19 L3 -25 L13 -20" fill="none" stroke="#d98a3a" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /><Face y={18} /></Tall>,
  bobaMilk: () => (
    <Tall id="mBoba" ice={false} layers={[['#c98f63', 0], ['#efd6bf', 0.35], ['#fdf6f0', 0.7], ['#fdf6f0', 1]]}>
      <path d="M-18 -14 C -14 0 -19 8 -15 22 M-4 -14 C -8 -2 0 6 -4 16 M13 -14 C 17 0 10 8 14 20" fill="none" stroke="#9a5a35" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
      <g fill="#4a3032" stroke={O} strokeWidth={1.2}>{[[-10, 30], [0, 32], [10, 30], [-5, 23], [6, 23], [-13, 22], [13, 22]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={4.4} />)}</g>
      <path d="M8 -48 L0 26" stroke={O} strokeWidth={9} strokeLinecap="round" /><path d="M8 -48 L4 -12" stroke="#ff9fbd" strokeWidth={5.5} strokeLinecap="round" />
      <Face y={4} />
    </Tall>
  ),
  dalgona: () => <Tall id="mDal" layers={[['#fffdfb', 0], ['#fff6ee', 1]]}><path d="M-22 -16 C -30 -30 -14 -36 -6 -32 C -4 -44 14 -44 12 -32 C 26 -36 30 -22 21 -15 C 10 -8 -12 -8 -22 -16Z" fill="#d9a873" {...S} /><path d="M-13 -22 C -5 -28 6 -26 12 -21" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" opacity={0.7} /><Face y={14} /></Tall>,
  smoothie: () => <Tall id="mSmo" ice={false} layers={[['#ff8fb1', 0], ['#ffb3c8', 0.6], ['#ffd3e2', 1]]}><Berry x={16} y={-28} s={1.15} /><path d="M-10 -46 L-6 -20" stroke={O} strokeWidth={8} strokeLinecap="round" /><path d="M-10 -46 L-6 -20" stroke="#9fe3c4" strokeWidth={4.6} strokeLinecap="round" /><Face y={10} /></Tall>,
  peaLemonade: () => <Tall id="mPea" layers={[['#6f88f0', 0], ['#8f86ee', 0.4], ['#d79be6', 0.75], ['#ffc6e2', 1]]}><circle cx={18} cy={-28} r={12} fill="#fff07a" {...S} /><path d="M18 -37 V-19 M9 -28 H27 M12 -34 L24 -22 M24 -34 L12 -22" stroke="#fff" strokeWidth={1.8} /><circle cx={18} cy={-28} r={12} fill="none" stroke="#f5d93a" strokeWidth={2} /><path d="M-12 -26 C -22 -36 -8 -42 -8 -32 C -2 -40 4 -30 -5 -26Z" fill="#9fe3c4" {...T} /><Face y={12} /></Tall>,
  cupcakeSwirl: () => (
    <g>
      <path d="M-26 4 L26 4 L19 36 Q0 41 -19 36Z" fill="#c9ecff" {...S} />
      <path d="M-15 7 L-12 36 M-5 7 L-4 38 M5 7 L4 38 M15 7 L12 36" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
      <Swirl c="#ffb3c8" y={2} s={1.08} />
      <circle cx={2} cy={-40} r={6} fill="#ff5f7f" {...T} />
      {[[-16, -2, '#ffe27a'], [12, 2, '#9fd8f7'], [-6, -14, '#9fe3c4'], [10, -16, '#ffe27a']].map(([x, y, c]) => <circle key={`${x}`} cx={x as number} cy={y as number} r={1.9} fill={c as string} />)}
    </g>
  ),
  donutPink: () => (
    <g>
      <Plate y={32} w={40} />
      <ellipse cx={0} cy={6} rx={38} ry={27} fill="#e2a35a" {...S} />
      <path d="M-36 2 C -38 -26 38 -26 36 2 C 33 12 27 4 22 10 C 16 18 10 8 3 14 C -4 21 -9 8 -17 13 C -26 18 -32 8 -36 2Z" fill="#ff9fbd" {...S} />
      <ellipse cx={0} cy={-5} rx={10} ry={5.5} fill="#fff6fa" {...S} />
      {[[-24, -6, 30, '#fff07a'], [-14, 5, -30, '#c9ecff'], [16, 4, 40, '#fff07a'], [24, -7, -20, '#c9f3d9'], [-10, -15, 10, '#c9f3d9'], [12, -15, -40, '#fff']].map(([x, y, r, c]) => <rect key={`${x}`} x={-4} y={-1.5} width={8} height={3} rx={1.5} fill={c as string} transform={`translate(${x} ${y}) rotate(${r})`} />)}
    </g>
  ),
  madeleine: () => (
    <g>
      <Plate y={30} />
      {[[-15, 4, -14], [16, 8, 12]].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M0 24 C -9 23 -21 8 -20 -9 C -19 -24 19 -24 20 -9 C 21 8 9 23 0 24Z" fill={i ? '#f2c27a' : '#eab25e'} {...S} />
          <path d="M0 20 L-14 -12 M0 20 L-6 -18 M0 20 L6 -18 M0 20 L14 -12" stroke="#c98a42" strokeWidth={2} strokeLinecap="round" />
          <path d="M-13 -13 C -8 -18 6 -19 13 -13" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
        </g>
      ))}
      <path d="M-4 -34 C -2 -42 12 -42 14 -32 C 8 -24 -2 -26 -4 -34Z" fill="#fff07a" {...T} />
    </g>
  ),
  strawberryTart: () => (
    <g>
      <Plate y={32} />
      <path d="M-37 2 L-29 28 C -16 34 16 34 29 28 L37 2Z" fill="#e9b877" {...S} />
      <path d="M-26 8 L-21 28 M-12 10 L-10 31 M2 11 L2 32 M15 10 L13 31 M27 8 L22 28" stroke="#c98a42" strokeWidth={2} strokeLinecap="round" />
      <ellipse cx={0} cy={1} rx={38} ry={12} fill="#ffe08f" {...S} />
      <Berry x={-20} y={-5} /><Berry x={20} y={-5} /><Berry x={0} y={-11} s={1.2} /><Blue x={-10} y={3} /><Blue x={11} y={3} />
      <Face y={21} s={0.75} />
    </g>
  ),
  eclair: () => (
    <g>
      <Plate y={28} w={46} />
      <path d="M-42 10 C -48 -8 -34 -14 -20 -14 L20 -14 C 34 -14 48 -8 42 10 C 38 24 -38 24 -42 10Z" fill="#eab364" {...S} />
      <path d="M-40 2 C -20 9 20 9 40 2 L41 9 C 20 15 -20 15 -41 9Z" fill="#fff3cf" {...T} />
      <path d="M-41 -2 C -44 -20 44 -20 41 -2 C 33 4 29 -2 20 2 C 12 6 6 -1 -3 3 C -14 7 -20 -1 -28 2 C -34 4 -39 2 -41 -2Z" fill="#8a5642" {...S} />
      <path d="M-26 -10 L-16 -4 L-6 -11 L4 -4 L14 -11 L24 -5" fill="none" stroke="#ffd3e2" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      <Berry x={0} y={-19} s={0.85} />
    </g>
  ),
  cinnamonRoll: () => (
    <g>
      <Plate y={32} />
      <path d="M-34 0 L-34 16 C -28 32 28 32 34 16 L34 0Z" fill="#e2a868" {...S} />
      <ellipse cx={0} cy={-3} rx={34} ry={22} fill="#f3cd95" {...S} />
      <path d="M2 -3 C 4 -8 -8 -10 -10 -2 C -12 7 12 9 15 -3 C 17 -16 -20 -18 -22 -2 C -22 14 24 15 27 -2" fill="none" stroke="#a86a40" strokeWidth={4} strokeLinecap="round" />
      <path d="M-27 -10 C -14 -4 -16 -18 -4 -12 C 6 -8 4 -20 16 -13 C 22 -10 24 -12 27 -8 M-24 3 C -12 10 -8 0 2 6 C 12 11 14 2 25 5" fill="none" stroke="#fff" strokeWidth={4.5} strokeLinecap="round" />
      <Face y={21} s={0.8} />
    </g>
  ),
  rollCake: () => (
    <g>
      <Plate y={32} w={45} />
      <path d="M-8 -24 L30 -18 C 44 -14 46 24 32 28 L-8 30Z" fill="#eab872" {...S} />
      <ellipse cx={-10} cy={3} rx={27} ry={27} fill="#f0c98a" {...S} />
      <ellipse cx={-10} cy={3} rx={20} ry={20} fill="#fffaf2" />
      <path d="M-10 -13 C 10 -14 10 18 -8 18 C -22 18 -24 -2 -12 -3" fill="none" stroke="#f0c98a" strokeWidth={5} strokeLinecap="round" />
      <Berry x={-9} y={3} s={0.9} />
      <path d="M8 -26 C 6 -34 20 -36 22 -28 C 30 -30 34 -20 26 -18Z" fill="#fffaf2" {...T} /><Berry x={18} y={-33} s={0.85} />
    </g>
  ),
  tiramisu: () => (
    <g>
      <Plate y={32} w={44} />
      <path d="M-32 -14 L32 -14 L30 28 L-30 28Z" fill="#fff6e0" {...S} />
      <path d="M-32 -2 H32 L31.500 7 H-31.500Z M-31 16 H31 L30 26 H-30Z" fill="#b57a52" /><path d="M-22 2 H-8 M4 3 H20 M-18 21 H-2 M8 21 H22" stroke="#8a5642" strokeWidth={2} strokeLinecap="round" />
      <path d="M-32 -14 C -30 -26 30 -26 32 -14 C 24 -8 16 -14 8 -10 C 0 -6 -8 -13 -16 -10 C -24 -7 -28 -11 -32 -14Z" fill="#8a5642" {...S} />
      <path d="M-32 -14 L32 -14 L30 28 L-30 28Z" fill="none" {...S} />
      <path d="M0 -24 C -8 -34 2 -40 4 -30 C 12 -36 16 -26 6 -23Z" fill="#9fe3c4" {...T} />
      <Face y={11} />
    </g>
  ),
  macaron: () => {
    const M = ({ x, y, c, d }: { x: number; y: number; c: string; d: string }) => (
      <g transform={`translate(${x} ${y})`}>
        <path d="M-22 4 C -23 18 23 18 22 4Z" fill={c} {...S} /><rect x={-22} y={-3} width={44} height={8} rx={4} fill="#fffaf2" {...T} />
        <path d="M-23 -3 C -25 -24 25 -24 23 -3 C 19 1 15 -2 11 0 C 7 2 3 -2 0 0 C -4 2 -7 -2 -11 0 C -15 2 -19 1 -23 -3Z" fill={c} {...S} />
        <ellipse cx={-9} cy={-12} rx={6} ry={2.6} fill={d} />
      </g>
    );
    return <g><Plate y={34} /><M x={-19} y={18} c="#c9b6e8" d="#efe6fb" /><M x={20} y={18} c="#bfe6a8" d="#eefae6" /><M x={0} y={-10} c="#ffb3c8" d="#ffe6ee" /><Face y={-12} s={0.6} /></g>;
  },
  basque: () => (
    <g>
      <Plate y={32} />
      <path d="M-34 -16 L-40 -22 L-30 -24 L30 -24 L40 -22 L34 -16 L31 28 C 16 34 -16 34 -31 28Z" fill="#e3c9a2" {...S} />
      <path d="M-29 -12 L-27 27 C -14 32 14 32 27 27 L29 -12Z" fill="#fff0b8" {...S} />
      <ellipse cx={0} cy={-13} rx={30} ry={11} fill="#a8623a" {...S} /><ellipse cx={-3} cy={-15} rx={19} ry={6} fill="#7d4328" opacity={0.6} />
      <Face y={12} s={0.95} />
    </g>
  ),
  brulee: () => (
    <g>
      <Plate y={32} w={45} />
      <path d="M-38 0 L-33 26 C -18 34 18 34 33 26 L38 0Z" fill="#fff" {...S} />
      <path d="M-28 8 L-25 27 M-14 11 L-12 30 M0 12 L0 31 M14 11 L12 30 M28 8 L25 27" stroke="#ead3e0" strokeWidth={2.5} strokeLinecap="round" />
      <ellipse cx={0} cy={-1} rx={39} ry={14} fill="#fff" {...S} /><ellipse cx={0} cy={0} rx={33} ry={10.5} fill="#e39a3d" {...T} />
      <path d="M-22 -2 L-8 1 L-2 -6 M-8 1 L-4 8 M10 -5 L14 2 L26 0" fill="none" stroke="#fff3cf" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx={-14} cy={-4} rx={8} ry={2} fill="#fff" opacity={0.55} /><Berry x={14} y={-12} s={1} /><Blue x={3} y={-6} r={4.5} />
      <Face y={19} />
    </g>
  ),
  croissant: () => (
    <g>
      <Plate y={30} w={45} />
      <path d="M-44 18 C -46 -2 -34 -12 -26 -14 C -14 -30 14 -30 26 -14 C 34 -12 46 -2 44 18 C 38 26 30 20 26 12 C 14 6 -14 6 -26 12 C -30 20 -38 26 -44 18Z" fill="#e6a656" {...S} />
      <path d="M-26 -14 C -30 -4 -30 4 -26 12 M-12 -23 C -16 -10 -15 0 -12 8 M12 -23 C 16 -10 15 0 12 8 M26 -14 C 30 -4 30 4 26 12" fill="none" {...T} />
      <path d="M-22 -9 C -20 -13 -18 -15 -16 -17 M-7 -20 C -3 -22 3 -22 7 -20 M17 -16 C 20 -14 22 -11 23 -8" stroke="#fff0c4" strokeWidth={3.4} strokeLinecap="round" fill="none" />
      <Face y={-6} s={0.95} />
    </g>
  ),
  milleCrepe: () => (
    <g>
      <Plate y={32} w={45} />
      <path d="M-36 -8 L34 -16 L34 22 L-30 30Z" fill="#fff6dc" {...S} />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M-35 ${-2 + i * 7} L34 ${-9.500 + i * 7}`} stroke="#eab872" strokeWidth={2.6} />)}
      <path d="M-36 -8 C -26 -26 16 -32 34 -16 L-36 -8Z" fill="#f0c27a" {...S} />
      <path d="M-36 -8 L34 -16 L34 22 L-30 30Z" fill="none" {...S} />
      <path d="M0 -24 C -8 -30 0 -38 8 -34 C 18 -36 20 -24 12 -22Z" fill="#fffaf2" {...T} /><Berry x={6} y={-36} s={0.95} />
    </g>
  ),
  lemonTart: () => (
    <g>
      <Plate y={32} />
      <path d="M-37 4 L-29 28 C -16 34 16 34 29 28 L37 4Z" fill="#e9b877" {...S} />
      <path d="M-24 11 L-20 28 M-8 13 L-7 31 M8 13 L7 31 M24 11 L20 28" stroke="#c98a42" strokeWidth={2} strokeLinecap="round" />
      <ellipse cx={0} cy={3} rx={38} ry={12} fill="#ffe45c" {...S} />
      {[[-24, 0], [24, 0], [-9, 5], [9, 5], [-14, -9], [14, -9], [0, -16]].map(([x, y]) => <g key={x}><path d={`M${x - 10} ${y} C ${x - 12} ${y - 9} ${x - 2} ${y - 9} ${x} ${y - 18} C ${x + 2} ${y - 9} ${x + 12} ${y - 9} ${x + 10} ${y} C ${x + 5} ${y + 4} ${x - 5} ${y + 4} ${x - 10} ${y}Z`} fill="#fffdf6" {...T} /><path d={`M${x - 3} ${y - 11} L${x} ${y - 17} L${x + 3} ${y - 11}Z`} fill="#d99a52" /></g>)}
    </g>
  ),
  lavaCake: () => (
    <g>
      <Plate y={32} w={45} />
      <path d="M-27 -14 L-31 26 C -16 32 16 32 31 26 L27 -14Z" fill="#94604a" {...S} />
      <ellipse cx={0} cy={-14} rx={27} ry={9} fill="#7d4a36" {...S} />
      <path d="M-10 -14 C -6 -22 10 -20 12 -12 C 14 -2 9 4 11 14 C 13 24 24 24 28 30 C 14 40 -14 38 -16 30 C -10 26 -6 20 -8 8 C -9 0 -12 -6 -10 -14Z" fill="#5a3024" {...T} />
      <path d="M-4 -12 C -3 -4 -4 2 -3 10" stroke="#b98a6a" strokeWidth={3} strokeLinecap="round" fill="none" />
      <g fill="#fff" opacity={0.9}><circle cx={-19} cy={-15} r={1.6} /><circle cx={18} cy={-14} r={1.6} /><circle cx={-14} cy={-19} r={1.4} /></g>
      <Berry x={-22} y={24} s={0.9} />
    </g>
  ),
  montBlanc: () => (
    <g>
      <Plate y={32} />
      <path d="M-34 14 L-28 29 C -14 34 14 34 28 29 L34 14Z" fill="#e9b877" {...S} />
      <path d="M-33 15 C -36 2 -20 -4 -16 -14 C -12 -26 12 -26 16 -14 C 20 -4 36 2 33 15 C 18 22 -18 22 -33 15Z" fill="#c9976f" {...S} />
      <path d="M-30 11 C -12 18 14 17 31 9 M-26 3 C -10 10 14 9 26 2 M-19 -5 C -8 2 10 2 20 -5 M-15 -13 C -6 -6 8 -6 16 -13" fill="none" stroke="#a87650" strokeWidth={2.6} strokeLinecap="round" />
      <path d="M-14 -20 C -8 -28 8 -28 14 -20 C 6 -15 -6 -15 -14 -20Z" fill="#fffaf2" {...T} />
      <path d="M-9 -26 C -10 -38 0 -42 2 -44 C 8 -40 12 -34 9 -26 C 4 -22 -5 -22 -9 -26Z" fill="#b5764f" {...S} /><ellipse cx={-2} cy={-33} rx={2.4} ry={4} fill="#fff" opacity={0.5} />
      <Face y={5} />
    </g>
  ),
};
