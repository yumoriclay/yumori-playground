import type { ReactNode } from 'react';
import { ArtIcon } from '../../assets/art/art';
import { Draw } from './Draw';
import type { ToolId } from './house';
import { BUMP_AT, type AilId } from './clinic';

const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const T = { ...S, strokeWidth: 2 };
const heart = 'M0 9 C-12 0 -8 -11 0 -4 C8 -11 12 0 0 9Z';

// ---------------- furniture ----------------
export const ExamTable = () => (
  <Draw w={220} h={110}>
    <ellipse cx={110} cy={105} rx={98} ry={6} fill={O} opacity={0.12} />
    <path d="M40 48 V102 M180 48 V102 M40 82 H180" {...S} strokeWidth={9} /><path d="M40 48 V102 M180 48 V102 M40 82 H180" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
    <rect x={14} y={24} width={192} height={28} rx={13} fill="#a9e6d5" {...S} /><path d="M20 30 C30 26 190 26 200 30" fill="none" stroke="#d6f7ec" strokeWidth={5} strokeLinecap="round" />
    <path d="M58 24 H146 V66 C132 72 120 60 102 66 C88 70 74 62 58 67Z" fill="#fff" {...T} /><path d="M70 40 H134 M70 52 H134" stroke="#ffd6e4" strokeWidth={4} strokeDasharray="6 7" strokeLinecap="round" />
    <rect x={16} y={12} width={42} height={20} rx={10} fill="#fff" {...S} />
  </Draw>
);
export const Cabinet = ({ open }: { open: boolean }) => (
  <Draw w={110} h={190}>
    <ellipse cx={55} cy={186} rx={50} ry={5} fill={O} opacity={0.12} />
    <rect x={8} y={8} width={94} height={174} rx={13} fill="#fff" {...S} /><path d="M8 108 H102" {...S} />
    <rect x={18} y={18} width={74} height={82} rx={8} fill="#dff5f0" {...T} /><path d="M18 58 H92" {...T} />
    <rect x={26} y={34} width={13} height={23} rx={4} fill="#ffb8cf" {...T} /><rect x={46} y={28} width={15} height={29} rx={5} fill="#cdbbf5" {...T} /><rect x={69} y={38} width={15} height={19} rx={4} fill="#fff3b8" {...T} />
    <rect x={27} y={78} width={24} height={19} rx={4} fill="#a9e6d5" {...T} /><circle cx={72} cy={87} r={10} fill="#ffcfdf" {...T} />
    {!open && <path d="M26 92 L50 24 M42 96 L62 40" stroke="#fff" strokeWidth={6} opacity={0.65} strokeLinecap="round" />}
    <path d="M55 108 V182" {...T} /><circle cx={48} cy={134} r={3} fill={O} /><circle cx={62} cy={134} r={3} fill={O} />
    <g transform="translate(55 6)"><circle r={15} fill="#ff9fbe" {...S} /><path d={heart} fill="#fff" transform="scale(.9)" /></g>
  </Draw>
);
/** a mushroom to measure how tall Yumori is */
export const HeightChart = ({ level }: { level: number }) => (
  <Draw w={60} h={200}>
    <rect x={14} y={16} width={32} height={180} rx={10} fill="#fff6dc" {...S} />
    {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M14 ${184 - i * 18} H${i % 2 ? 26 : 34}`} {...T} />)}
    <path d="M4 26 C6 4 54 4 56 26 C40 34 20 34 4 26Z" fill="#ff9fbe" {...S} /><circle cx={20} cy={18} r={4} fill="#fff" /><circle cx={38} cy={16} r={5} fill="#fff" />
    <path d="M36 0 l7 -5 v10Z" transform={`translate(4 ${176 - Math.min(20, level) * 6.500})`} fill="#ff6f9b" {...T} />
  </Draw>
);
/** an eye chart with friendly pictures */
export const EyeChart = () => (
  <Draw w={100} h={120}>
    <path d="M50 0 V8" {...T} /><rect x={8} y={8} width={84} height={106} rx={9} fill="#fff" {...S} />
    <svg x={34} y={14} width={32} height={32} viewBox="0 0 32 32"><ArtIcon id="strawberry" size={32} /></svg>
    <svg x={18} y={50} width={24} height={24} viewBox="0 0 24 24"><ArtIcon id="star" size={24} /></svg><svg x={58} y={50} width={24} height={24} viewBox="0 0 24 24"><ArtIcon id="moon" size={24} /></svg>
    {['heart', 'flower', 'cookie'].map((a, i) => <svg key={a} x={18 + i * 24} y={84} width={16} height={16} viewBox="0 0 16 16"><ArtIcon id={a} size={16} /></svg>)}
  </Draw>
);
export const Puddle = () => <Draw w={120} h={40}><path d="M8 24 C4 10 34 4 54 8 C80 0 118 10 112 24 C106 38 20 38 8 24Z" fill="#a8dcf5" stroke="#7cbfe0" strokeWidth={3} /><path d="M28 18 C40 13 54 14 62 16 M78 24 H92" stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" /></Draw>;

// ---------------- tools (100 × 100) ----------------
const PLASTER_COL = ['#ffd0a8', '#ffc2d6', '#cdbbf5', '#a9e6d5'];
const plasterMark = (k: number): ReactNode => [
  <path key="s" d="M0 -9 L2.700 -2.900 9 -2.500 4 1.700 5.700 8 0 4.500 -5.700 8 -4 1.700 -9 -2.500 -2.700 -2.900Z" fill="#fff3b8" {...T} strokeWidth={1.500} />,
  <path key="h" d={heart} fill="#ff6f9b" {...T} strokeWidth={1.500} transform="scale(.9)" />,
  <g key="b"><path d="M0 9 C-11 2 -9 -7 0 -5 C9 -7 11 2 0 9Z" fill="#ff7f98" {...T} strokeWidth={1.500} /><path d="M-5 -6 L0 -3 L5 -6 L0 -10Z" fill="#8fdcb8" {...T} strokeWidth={1.200} /></g>,
  <g key="f">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy={-6} rx={3.600} ry={4.600} fill="#fff" {...T} strokeWidth={1.200} transform={`rotate(${a})`} />)}<circle r={3.400} fill="#ffe27a" /></g>,
][k % 4];
export const PlasterShape = ({ kind }: { kind: number }) => <g><rect x={-27} y={-10} width={54} height={20} rx={10} fill={PLASTER_COL[kind % 4]} {...S} strokeWidth={2.500} /><rect x={-12} y={-10} width={24} height={20} fill="#fff" opacity={0.45} />{[-20, 20].map((x) => <g key={x} fill={O} opacity={0.35}><circle cx={x} cy={-3} r={1.300} /><circle cx={x} cy={4} r={1.300} /></g>)}{plasterMark(kind)}</g>;

export const CLINIC_TOOLS: Partial<Record<ToolId, ReactNode>> = {
  thermo: <g transform="rotate(38 50 50)"><rect x={41} y={6} width={18} height={66} rx={9} fill="#fff" {...S} /><circle cx={50} cy={80} r={14} fill="#ff8fa8" {...S} /><path d="M50 78 V42" stroke="#ff8fa8" strokeWidth={7} strokeLinecap="round" /><path d="M59 22 H53 M59 34 H53 M59 46 H53" {...T} /><circle cx={45} cy={76} r={3} fill="#fff" /></g>,
  stetho: <g fill="none"><path d="M24 10 V34 C24 56 60 56 60 34 V10" {...S} strokeWidth={8} /><path d="M24 10 V34 C24 56 60 56 60 34 V10" stroke="#a58be0" strokeWidth={3.500} strokeLinecap="round" /><path d="M42 51 V68 C42 92 76 92 76 68" {...S} strokeWidth={8} /><path d="M42 51 V68 C42 92 76 92 76 68" stroke="#a58be0" strokeWidth={3.500} strokeLinecap="round" /><circle cx={76} cy={56} r={15} fill="#ffc2d6" {...S} /><path d={heart} transform="translate(76 57) scale(.8)" fill="#fff" /></g>,
  torch: <g transform="rotate(-32 50 50)"><path d="M22 34 L-2 18 V82 L22 66Z" fill="#fff6b0" opacity={0.75} /><path d="M22 32 H38 L46 40 H88 C94 40 94 60 88 60 H46 L38 68 H22Z" fill="#9ccdf0" {...S} /><rect x={18} y={30} width={9} height={40} rx={4} fill="#fff3b8" {...S} /><circle cx={62} cy={50} r={5} fill="#ff9fbe" {...T} /></g>,
  cotton: <g><path d="M30 62 L78 14" {...S} strokeWidth={8} /><path d="M30 62 L78 14" stroke="#ffe0b0" strokeWidth={3.500} /><path d="M14 70 C6 58 20 46 30 52 C44 46 54 60 46 72 C48 86 26 92 20 82 C14 82 10 76 14 70Z" fill="#fff" {...S} /><path d="M24 64 q6 -5 12 0 M24 76 q6 4 12 -1" fill="none" {...T} stroke="#cfe6f5" /></g>,
  pad: <g><path d="M38 14 H62 V28 C82 32 88 48 86 64 C84 88 16 88 14 64 C12 48 18 32 38 28Z" fill="#ffb48a" {...S} /><rect x={34} y={8} width={32} height={12} rx={5} fill="#fff3b8" {...S} /><path d={heart} transform="translate(50 58) scale(1.700)" fill="#fff" /><path d="M24 50 C26 42 32 38 38 37" fill="none" stroke="#ffd9c0" strokeWidth={5} strokeLinecap="round" /></g>,
  syrup: <g><path d="M10 52 C10 74 46 74 46 52Z" fill="#fff" {...S} /><ellipse cx={28} cy={52} rx={18} ry={6} fill="#ff8fa8" {...S} /><path d="M46 52 C64 50 74 38 90 22" fill="none" {...S} strokeWidth={8} /><path d="M46 52 C64 50 74 38 90 22" fill="none" stroke="#e8eef4" strokeWidth={3.500} strokeLinecap="round" /><circle cx={23} cy={50} r={2} fill="#fff" /></g>,
  plaster: <g transform="translate(50 50) rotate(-22) scale(1.500)"><PlasterShape kind={1} /></g>,
};

// ---------------- what a small problem looks like (mascot layers) ----------------
export function ailLayers(ail: AilId | null, plaster: number | null): { over?: ReactNode; hat?: ReactNode } {
  const over = ail === 'cold' ? (
    <g key="ail"><ellipse cx={100} cy={153} rx={7} ry={5} fill="#ff8f9f" opacity={0.85} /><path className="ail-drip" d="M104 156 c-4 6 -3 9 0 9 c3 0 4 -3 0 -9Z" fill="#a8dff5" stroke={O} strokeWidth={1.500} /></g>
  ) : ail === 'tummy' ? (
    <g key="ail" className="ail-swirl" style={{ transformOrigin: '100px 190px' }}><path d="M100 190 m-3 0 a4 4 0 1 1 6 2 a8 8 0 1 1 -11 -7 a12 12 0 0 1 16 5" fill="none" stroke="#b7a0e6" strokeWidth={3.500} strokeLinecap="round" /></g>
  ) : ail === 'tooth' ? (
    <g key="ail"><ellipse cx={144} cy={163} rx={14} ry={12} fill="#ffb0c0" stroke={O} strokeWidth={2.500} /><path className="ail-throb" d="M160 142 l5 -7 M166 152 l9 -3 M165 163 l8 3" {...S} stroke="#ff6f9b" /></g>
  ) : undefined;
  const at = `translate(${BUMP_AT[0]} ${BUMP_AT[1]}) rotate(-24)`;
  const hat = ail === 'bump' ? (
    <g key="bump" transform={at}><ellipse rx={17} ry={13} fill="#ff7f98" stroke={O} strokeWidth={2.500} /><ellipse cx={-5} cy={-5} rx={5} ry={3} fill="#ffc2cd" /><path className="ail-throb" d="M-20 -14 l-6 -5 M-2 -19 l0 -8 M17 -15 l6 -6" {...S} stroke="#ffd34d" /></g>
  ) : plaster !== null ? <g key="plaster" className="pet-sud"><g transform={at}><PlasterShape kind={plaster} /></g></g> : undefined;
  return { over, hat };
}
