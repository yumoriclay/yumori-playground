import type { ReactNode } from 'react';
import { ArtIcon } from '../../assets/art/art';
import { Draw } from './Draw';
import { cropById, type AccId, type BuddyId, type CropId, type Plot } from './farm';

const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const T = { ...S, strokeWidth: 2 };
const At = ({ id, x, y, s }: { id: string; x: number; y: number; s: number }) => <svg x={x - s / 2} y={y - s / 2} width={s} height={s} viewBox={`0 0 ${s} ${s}`} overflow="visible"><ArtIcon id={id} size={s} /></svg>;
const Leaf = ({ x, y, r, k = 1, c = '#9fe0ac' }: { x: number; y: number; r: number; k?: number; c?: string }) => <path d="M0 0 C-12 -8 -11 -24 0 -32 C11 -24 12 -8 0 0Z" fill={c} {...T} transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`} />;

const G = 92;
const bushy = <g><Leaf x={50} y={G} r={-62} /><Leaf x={50} y={G} r={62} /><Leaf x={50} y={G} r={-28} k={1.150} c="#b4eabf" /><Leaf x={50} y={G} r={28} k={1.150} c="#b4eabf" /></g>;
const tall = (h: number) => <g><path d={`M50 ${G} V${G - h}`} stroke="#6fbf8a" strokeWidth={6} strokeLinecap="round" /><Leaf x={50} y={G - 10} r={-70} /><Leaf x={50} y={G - 18} r={68} /><Leaf x={50} y={G - h + 14} r={-50} k={0.900} c="#b4eabf" /><Leaf x={50} y={G - h + 8} r={46} k={0.900} c="#b4eabf" /></g>;
const RIPE: Record<CropId, ReactNode> = {
  strawberry: <g>{bushy}<At id="strawberry" x={26} y={82} s={28} /><At id="strawberry" x={74} y={82} s={28} /><At id="strawberry" x={50} y={70} s={30} /></g>,
  carrot: <g>{[22, 50, 78].map((x) => <g key={x}><Leaf x={x} y={82} r={-26} k={0.800} /><Leaf x={x} y={82} r={26} k={0.800} /><Leaf x={x} y={82} r={0} k={1} c="#b4eabf" /><path d={`M${x - 11} 96 C${x - 12} 78 ${x + 12} 78 ${x + 11} 96Z`} fill="#ffb070" {...T} /></g>)}</g>,
  tomato: <g>{tall(62)}<At id="tomato" x={28} y={62} s={26} /><At id="tomato" x={72} y={54} s={26} /><At id="tomato" x={54} y={80} s={27} /></g>,
  corn: <g>{tall(74)}<g transform="rotate(-16 34 56)"><At id="cornCob" x={33} y={54} s={36} /></g><g transform="rotate(16 67 48)"><At id="cornCob" x={68} y={46} s={36} /></g></g>,
  blueberry: <g>{bushy}<Leaf x={50} y={74} r={0} k={1.100} /><At id="blueberry" x={26} y={76} s={25} /><At id="blueberry" x={74} y={76} s={25} /><At id="blueberry" x={50} y={82} s={27} /><At id="blueberry" x={50} y={54} s={23} /></g>,
  pumpkin: <g><Leaf x={18} y={90} r={-40} /><Leaf x={84} y={90} r={40} /><At id="pumpkin" x={50} y={68} s={60} /></g>,
  starBerry: <g>{tall(66)}<At id="starBerry" x={30} y={54} s={30} /><At id="starBerry" x={70} y={46} s={30} /><path className="ail-throb" d="M50 16 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z" fill="#fff3b8" {...T} strokeWidth={1.500} /></g>,
};
/** one wooden bed with whatever grows in it */
export function PlotArt({ plot, tug }: { plot: Plot; tug: number }) {
  const { crop, stage, wet } = plot;
  return (
    <Draw w={100} h={122}>
      <ellipse cx={50} cy={118} rx={46} ry={4} fill={O} opacity={0.12} />
      <path d="M7 92 C20 84 80 84 93 92 V102 H7Z" fill={wet ? '#80594a' : '#b48a70'} {...S} style={{ transition: 'fill .6s' }} />
      {crop && (
        <g key={`${crop}${stage}`} className="pot-grow" style={{ transformOrigin: `50px ${G}px` }}>
          <g key={tug} className={tug ? 'farm-tug' : stage > 1 ? 'pot-bloom' : ''} style={{ transformOrigin: `50px ${G}px` }}>
            {stage === 0 && [26, 50, 74].map((x) => <path key={x} d={`M${x - 6} 93 C${x - 6} 84 ${x + 6} 84 ${x + 6} 93Z`} fill="#fff0c4" {...T} />)}
            {stage === 1 && [26, 50, 74].map((x) => <g key={x}><Leaf x={x} y={92} r={-42} k={0.550} /><Leaf x={x} y={92} r={42} k={0.550} /></g>)}
            {stage === 2 && (crop === 'tomato' || crop === 'corn' || crop === 'starBerry' ? tall(50) : <g>{bushy}{(crop === 'strawberry' || crop === 'blueberry' || crop === 'pumpkin') && [32, 66].map((x) => <g key={x} transform={`translate(${x} 72)`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy={-4} r={3.200} fill="#fff" stroke={O} strokeWidth={1} transform={`rotate(${a})`} />)}<circle r={2.600} fill="#ffd34d" /></g>)}</g>)}
            {stage >= 3 && RIPE[crop]}
          </g>
        </g>
      )}
      <path d="M5 96 H95 L91 116 H9Z" fill="#efc79c" {...S} /><path d="M8 106 H92" {...T} stroke="#d9a274" />
      <path d="M14 94 V118 M86 94 V118" stroke="#d9a274" strokeWidth={7} strokeLinecap="round" />
    </Draw>
  );
}
export const SeedBag = ({ crop, size = 44 }: { crop: CropId; size?: number }) => (
  <svg viewBox="0 0 100 100" width={size} height={size} overflow="visible" aria-hidden="true">
    <path d="M22 18 H78 L84 88 C84 94 16 94 16 88Z" fill="#fff6dc" {...S} /><path d="M20 18 l5 -8 6 8 6 -8 6 8 7 -8 6 8 6 -8 6 8 6 -8 6 8 V28 H20Z" fill="#ffc2d6" {...S} /><At id={cropById(crop)!.art} x={50} y={60} s={50} />
  </svg>
);
/** home of the little companions */
export const Hutch = () => (
  <Draw w={120} h={110}>
    <ellipse cx={60} cy={105} rx={54} ry={5} fill={O} opacity={0.12} />
    <path d="M20 50 H100 V96 C100 102 20 102 20 96Z" fill="#fff0dc" {...S} /><path d="M40 101 V80 C40 62 80 62 80 80 V101Z" fill="#8a6070" {...S} /><path d="M42 100 C50 92 70 92 78 100Z" fill="#ffe27a" {...T} />
    <path d="M6 54 C10 14 40 6 60 6 C80 6 110 14 114 54 C84 44 36 44 6 54Z" fill="#a9d8f5" {...S} /><circle cx={36} cy={30} r={7} fill="#fff" /><circle cx={64} cy={20} r={8} fill="#fff" /><circle cx={90} cy={34} r={6} fill="#fff" />
    <g transform="translate(60 56)"><path d="M0 8 C-11 0 -7 -10 0 -4 C7 -10 11 0 0 8Z" fill="#ff8fb1" {...T} /></g>
  </Draw>
);

const Eyes = ({ x, y, d, shut }: { x: number; y: number; d: number; shut: boolean }) => shut
  ? <path d={`M${x - d - 4} ${y} q4 4 8 0 M${x + d - 4} ${y} q4 4 8 0`} fill="none" {...T} strokeWidth={2.500} />
  : <g className="bd-blink">{[-d, d].map((k) => <g key={k}><ellipse cx={x + k} cy={y} rx={3.600} ry={4.600} fill={O} /><circle cx={x + k + 1.200} cy={y - 1.600} r={1.300} fill="#fff" /></g>)}</g>;
const Bow = ({ x, y, c = '#ff8fb1' }: { x: number; y: number; c?: string }) => <g transform={`translate(${x} ${y})`}><path d="M0 0 L-13 -8 V8Z M0 0 L13 -8 V8Z" fill={c} {...T} /><circle r={4} fill={c} {...T} /></g>;
const Daisy = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`}>{[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cy={-6} rx={3.600} ry={5} fill="#fff" {...T} strokeWidth={1.500} transform={`rotate(${a})`} />)}<circle r={3.600} fill="#ffd34d" {...T} strokeWidth={1.500} /></g>;
const Crown = ({ x, y }: { x: number; y: number }) => <path d="M-12 6 L-14 -8 L-6 -1 L0 -12 L6 -1 L14 -8 L12 6Z" fill="#ffe27a" {...T} transform={`translate(${x} ${y})`} />;
/** a companion, looking to the right; feet at y = 98 */
export function BuddyArt({ id, acc = null, shut = false, shape = false, still = false }: { id: BuddyId; acc?: AccId | null; shut?: boolean; shape?: boolean; /** for photos: no skateboard */ still?: boolean }) {
  return (
    <svg viewBox="0 0 110 100" width="100%" height="100%" overflow="visible" aria-hidden="true" className={shape ? 'bd-shape' : ''}>
      {id === 'bunny' ? (
        <g>
          <circle className="bd-tail" cx={24} cy={78} r={9} fill="#fff" {...S} />
          <ellipse cx={50} cy={80} rx={28} ry={18} fill="#fff" {...S} />
          <path d="M34 96 h16 M58 96 h14" stroke={O} strokeWidth={11} strokeLinecap="round" /><path d="M34 96 h16 M58 96 h14" stroke="#fff" strokeWidth={5.500} strokeLinecap="round" />
          <g className="bd-ears" style={{ transformOrigin: '62px 38px' }}>
            {[[-10, 52], [12, 72]].map(([r, x]) => <g key={x} transform={`rotate(${r} ${x} 36)`}><ellipse cx={x} cy={18} rx={8} ry={20} fill="#fff" {...S} /><ellipse cx={x} cy={19} rx={3.500} ry={13} fill="#ffc2d6" /></g>)}
          </g>
          <ellipse cx={62} cy={54} rx={27} ry={23} fill="#fff" {...S} />
          <Eyes x={66} y={53} d={10} shut={shut} /><path d="M64 60 h4 l-2 3Z" fill="#ff8fb1" /><path d="M61 65 q2.500 3 5 0 q2.500 3 5 0" fill="none" {...T} />
          <ellipse cx={48} cy={61} rx={5} ry={3} fill="#ffb8cf" /><ellipse cx={83} cy={61} rx={4} ry={3} fill="#ffb8cf" />
          {acc === 'bow' && <Bow x={44} y={36} />}{acc === 'daisy' && <Daisy x={46} y={37} />}{acc === 'crown' && <Crown x={62} y={31} />}
          {acc === 'scarf' && <g><path d="M40 73 C52 82 72 82 83 72" fill="none" stroke={O} strokeWidth={11} strokeLinecap="round" /><path d="M40 73 C52 82 72 82 83 72" fill="none" stroke="#8fd0ee" strokeWidth={6.500} strokeLinecap="round" /><path d="M46 76 l-5 16 h11 l2 -13Z" fill="#8fd0ee" {...T} /></g>}
        </g>
      ) : (
        <g>
          {!still && <g className="bd-board"><rect x={12} y={93} width={82} height={6} rx={3} fill="#ff9fbe" {...T} /><circle cx={28} cy={102} r={5} fill="#fff3b8" {...T} /><circle cx={78} cy={102} r={5} fill="#fff3b8" {...T} /></g>}
          <path d="M8 94 C10 86 26 84 46 84 C62 84 62 70 66 60 C70 48 94 48 96 62 C98 76 92 95 80 95 H14 C9 95 7 95 8 94Z" fill="#fff0a8" {...S} />
          <g className="bd-ears" style={{ transformOrigin: '82px 56px' }}><path d="M75 53 L70 36 M88 53 L93 36" {...S} /><circle cx={70} cy={34} r={4.500} fill="#ffd34d" {...T} /><circle cx={93} cy={34} r={4.500} fill="#ffd34d" {...T} /></g>
          <Eyes x={82} y={64} d={7} shut={shut} /><path d="M78 72 q4 4 8 0" fill="none" {...T} /><ellipse cx={70} cy={71} rx={4} ry={2.500} fill="#ffb48a" /><ellipse cx={93} cy={71} rx={3} ry={2.500} fill="#ffb48a" />
          <g className="bd-shell" style={{ transformOrigin: '40px 86px' }}><circle cx={40} cy={62} r={27} fill="#c9b6f2" {...S} /><path d="M40 62 m-4 0 a5 5 0 1 1 9 2 a10 10 0 1 1 -17 -7 a16 16 0 0 1 28 5 a18 18 0 0 1 -14 19" fill="none" stroke="#a88fe0" strokeWidth={3.500} strokeLinecap="round" /><circle cx={28} cy={44} r={3.500} fill="#fff" opacity={0.7} /></g>
          {acc === 'bow' && <Bow x={82} y={49} />}{acc === 'daisy' && <Daisy x={40} y={35} />}{acc === 'crown' && <Crown x={82} y={46} />}
          {acc === 'scarf' && <g><path d="M66 80 C74 86 86 86 93 79" fill="none" stroke={O} strokeWidth={10} strokeLinecap="round" /><path d="M66 80 C74 86 86 86 93 79" fill="none" stroke="#8fdcb8" strokeWidth={6} strokeLinecap="round" /></g>}
        </g>
      )}
    </svg>
  );
}
export const AccArt = ({ id }: { id: AccId }) => <svg viewBox="-20 -20 40 40" width={40} height={40} aria-hidden="true">{id === 'bow' ? <Bow x={0} y={0} /> : id === 'daisy' ? <Daisy x={0} y={0} /> : id === 'crown' ? <Crown x={0} y={2} /> : <g><path d="M-14 -6 C-6 4 6 4 14 -6" fill="none" stroke={O} strokeWidth={10} strokeLinecap="round" /><path d="M-14 -6 C-6 4 6 4 14 -6" fill="none" stroke="#8fd0ee" strokeWidth={6} strokeLinecap="round" /><path d="M-8 0 l-4 15 h9 l2 -12Z" fill="#8fd0ee" {...T} /></g>}</svg>;
