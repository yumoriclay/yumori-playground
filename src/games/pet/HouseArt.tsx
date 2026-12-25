import type { ReactNode } from 'react';
import type { ToolId } from './house';

const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const T = { ...S, strokeWidth: 2 };

/** an SVG that fills its box; `w`/`h` are the drawing size */
export function Draw({ w, h, children, className }: { w: number; h: number; children: ReactNode; className?: string }) {
  return <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" overflow="visible" className={className} aria-hidden="true">{children}</svg>;
}

// ---------------- living room ----------------
export const Sofa = () => (
  <Draw w={220} h={120}>
    <ellipse cx={110} cy={114} rx={104} ry={8} fill={O} opacity={0.12} />
    <path d="M24 108 v8 M196 108 v8" {...S} strokeWidth={7} />
    <path d="M26 70 C24 28 40 14 62 14 H158 C180 14 196 28 194 70Z" fill="#ffb8cf" {...S} />
    <path d="M110 18 V62" {...T} stroke="#f193b2" />
    <circle cx={70} cy={40} r={3} fill="#f193b2" /><circle cx={150} cy={40} r={3} fill="#f193b2" />
    <rect x={30} y={58} width={160} height={34} rx={13} fill="#ffcfdf" {...S} />
    <path d="M110 60 V90" {...T} stroke="#f193b2" />
    <path d="M10 62 C10 50 34 50 36 64 V108 H12Z M210 62 C210 50 186 50 184 64 V108 H208Z" fill="#ff9fbe" {...S} />
    <rect x={34} y={88} width={152} height={20} rx={7} fill="#ff9fbe" {...S} />
    <g transform="rotate(-9 164 48)"><rect x={148} y={34} width={32} height={30} rx={9} fill="#fff3c4" {...S} /><path d="M164 55 C156 48 160 42 164 46 C168 42 172 48 164 55Z" fill="#ff9fbe" /></g>
  </Draw>
);
export const Gramophone = ({ on }: { on: boolean }) => (
  <Draw w={110} h={150}>
    <path d="M18 96 H92 L88 144 M22 144 L18 96" fill="none" {...S} strokeWidth={6} />
    <rect x={14} y={76} width={82} height={24} rx={7} fill="#e9b98a" {...S} />
    <ellipse cx={48} cy={74} rx={30} ry={8} fill="#5a4668" {...T} />
    <g transform="translate(48 74) scale(1 .27)"><g className={on ? 'hs-spin' : ''} style={{ transformOrigin: '50% 50%', transformBox: 'fill-box' }}><path d="M-22 0 A22 22 0 0 1 0 -22 M22 0 A22 22 0 0 1 0 22" fill="none" stroke="#a58be0" strokeWidth={5} /><circle r={11} fill="#ffb8cf" /><circle cx={5} r={3} fill="#fff" /></g></g>
    <path d="M86 78 C92 50 78 44 70 40" fill="none" {...S} strokeWidth={5} />
    <g className={on ? 'hs-horn' : ''} style={{ transformOrigin: '72px 42px' }}>
      <path d="M76 44 C62 40 44 34 24 8 C52 -8 84 2 96 22 C94 34 86 42 76 44Z" fill="#ffd98a" {...S} />
      <ellipse cx={60} cy={13} rx={38} ry={11} fill="#c98a5a" {...S} transform="rotate(12 60 13)" />
    </g>
  </Draw>
);
export const TallLamp = ({ on }: { on: boolean }) => (
  <Draw w={70} h={190}>
    {on && <circle cx={35} cy={38} r={62} fill="#fff1a8" opacity={0.45} />}
    <path d="M35 50 V178" {...S} strokeWidth={5} /><ellipse cx={35} cy={180} rx={20} ry={6} fill="#c9b6f2" {...S} />
    <path d="M18 14 H52 L64 58 H6Z" fill={on ? '#fff3b8' : '#e4daf5'} {...S} /><path d="M52 58 V74" {...T} /><circle cx={52} cy={77} r={3.5} fill="#ff9fbe" {...T} />
  </Draw>
);
export const BookTable = () => (
  <Draw w={90} h={80}>
    <path d="M18 40 L14 76 M72 40 L76 76" {...S} strokeWidth={6} /><ellipse cx={45} cy={38} rx={42} ry={11} fill="#f3d6b0" {...S} />
    <g transform="rotate(-6 45 24)"><rect x={22} y={14} width={46} height={16} rx={4} fill="#c9b6f2" {...S} /><path d="M26 26 H64" stroke="#fff" strokeWidth={4} /><path d="M45 24 C39 19 42 15 45 18 C48 15 51 19 45 24Z" fill="#ff8fb1" /></g>
  </Draw>
);

// ---------------- kitchen ----------------
export const Fridge = ({ open }: { open: boolean }) => (
  <Draw w={120} h={210}>
    <ellipse cx={60} cy={206} rx={56} ry={6} fill={O} opacity={0.12} />
    <rect x={8} y={6} width={104} height={196} rx={18} fill="#a9dfd0" {...S} />
    <rect x={18} y={60} width={84} height={132} rx={8} fill="#fffdf4" {...T} />
    <path d="M18 104 H102 M18 148 H102" {...T} stroke="#bfe0ee" strokeWidth={4} />
    <g {...T}><path d="M26 102 V84 l5 -7 h8 l5 7 V102Z" fill="#fff" /><rect x={54} y={86} width={18} height={16} rx={3} fill="#ffd98a" /><circle cx={86} cy={94} r={8} fill="#ff8fa8" />
      <path d="M26 146 C26 126 50 126 50 146Z" fill="#ffc2d6" /><rect x={60} y={124} width={14} height={22} rx={4} fill="#c9b6f2" /><circle cx={88} cy={138} r={8} fill="#ffc78a" />
      <circle cx={34} cy={180} r={9} fill="#a6e0a8" /><circle cx={54} cy={181} r={8} fill="#ffb48a" /><path d="M70 190 l6 -26 l10 0 l6 26Z" fill="#fff0c4" /></g>
    <g className={`fridge-door ${open ? 'open' : ''}`} style={{ transformOrigin: '8px 100px' }}>
      <rect x={8} y={56} width={104} height={146} rx={14} fill="#bff0e0" {...S} />
      <path d="M98 78 V116" {...S} strokeWidth={6} /><rect x={24} y={76} width={26} height={22} rx={4} fill="#fff" {...T} transform="rotate(-7 37 87)" />
      <path d="M37 93 C31 88 34 83 37 86 C40 83 43 88 37 93Z" fill="#ff8fb1" /><circle cx={62} cy={124} r={8} fill="#ffd34d" {...T} /><path d="M58 124 q4 5 8 0" {...T} fill="none" />
    </g>
    <path d="M8 56 V24 C8 14 14 6 26 6 H94 C106 6 112 14 112 24 V56Z" fill="#bff0e0" {...S} /><path d="M98 22 V42" {...S} strokeWidth={6} />
  </Draw>
);
export const Counter = () => (
  <Draw w={230} h={140}>
    <rect x={6} y={38} width={218} height={98} rx={10} fill="#ffe1ea" {...S} /><rect x={0} y={28} width={230} height={16} rx={7} fill="#fff6e4" {...S} />
    <rect x={18} y={56} width={52} height={66} rx={7} fill="#fff3f7" {...T} /><circle cx={62} cy={88} r={3} fill={O} />
    <rect x={84} y={54} width={70} height={72} rx={9} fill="#d9cdf5" {...S} /><rect x={94} y={74} width={50} height={36} rx={7} fill="#ffd79a" {...T} /><path d="M92 64 H146" {...T} strokeDasharray="1 11" strokeWidth={6} />
    <rect x={168} y={56} width={46} height={66} rx={7} fill="#fff3f7" {...T} /><circle cx={176} cy={88} r={3} fill={O} />
    <g className="hs-pot"><path d="M92 6 H146 V20 C146 27 140 30 134 30 H104 C98 30 92 27 92 20Z" fill="#ff9fbe" {...S} /><path d="M84 12 H92 M146 12 H154" {...S} strokeWidth={5} /><path d="M90 6 H148" {...S} strokeWidth={5} /><circle cx={119} cy={0} r={4} fill="#ffd34d" {...T} /></g>
    <path d="M178 28 V10 C178 2 192 2 192 10" fill="none" {...S} strokeWidth={5} /><path d="M20 28 L24 8 H44 L48 28Z" fill="#bfe6ff" {...T} /><path d="M28 8 L24 -8 M34 8 V-12 M40 8 L46 -6" {...S} stroke="#c98a5a" />
  </Draw>
);
export const Plate = ({ children }: { children?: ReactNode }) => (
  <Draw w={100} h={90}>
    <path d="M50 40 V80 M30 84 H70" {...S} strokeWidth={7} /><ellipse cx={50} cy={40} rx={48} ry={12} fill="#f3d6b0" {...S} /><ellipse cx={50} cy={35} rx={30} ry={7} fill="#fff" {...T} />
    {children && <svg x={24} y={-16} width={52} height={52} viewBox="0 0 52 52" overflow="visible">{children}</svg>}
  </Draw>
);

// ---------------- bathroom ----------------
export const SinkMirror = () => (
  <Draw w={90} h={210}>
    <rect x={10} y={4} width={70} height={84} rx={32} fill="#dff3ff" {...S} stroke="#ffb8cf" strokeWidth={7} /><path d="M26 54 L52 22 M36 64 L62 34" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
    <path d="M45 146 V200 M30 204 H60" {...S} strokeWidth={10} stroke="#d9e8f2" /><path d="M4 124 H86 C86 148 70 158 45 158 C20 158 4 148 4 124Z" fill="#fff" {...S} />
    <path d="M45 124 V108 C45 100 58 100 58 108" fill="none" {...S} strokeWidth={6} stroke="#8fb9d4" /><rect x={66} y={104} width={12} height={20} rx={3} fill="#ffd98a" {...T} /><path d="M70 104 V88 M75 104 L79 90" {...S} stroke="#ff8fb1" />
  </Draw>
);
export const TubBack = () => <Draw w={200} h={90}><path d="M14 30 C14 12 186 12 186 30Z" fill="#e6f4fb" {...S} /><ellipse cx={100} cy={30} rx={86} ry={12} fill="#b9e6f5" {...S} /></Draw>;
export const TubFront = ({ foam }: { foam: boolean }) => (
  <Draw w={200} h={90}>
    <path d="M34 78 L28 90 M166 78 L172 90" {...S} strokeWidth={8} stroke="#ffd98a" />
    <path d="M14 28 C40 42 160 42 186 28 C188 66 168 84 140 84 H60 C32 84 12 66 14 28Z" fill="#fff" {...S} />
    <path d="M8 24 C36 40 164 40 192 24" fill="none" {...S} strokeWidth={10} /><path d="M8 24 C36 40 164 40 192 24" fill="none" stroke="#ffd3e1" strokeWidth={5} strokeLinecap="round" />
    <path d="M100 74 C86 64 92 52 100 60 C108 52 114 64 100 74Z" fill="#ffc2d6" />
    {foam && <g fill="#fff" {...T} stroke="#cfe6f5">{[24, 46, 70, 96, 122, 148, 172].map((x, i) => <circle key={x} cx={x} cy={25 + (i % 2 ? 7 : 4)} r={i % 2 ? 11 : 14} />)}</g>}
  </Draw>
);

// ---------------- bedroom ----------------
export const BedBack = () => (
  <Draw w={220} h={150}>
    <path d="M14 150 V46 C14 20 40 24 52 12 C74 -8 146 -8 168 12 C180 24 206 20 206 46 V150Z" fill="#f3c98b" {...S} />
    <path d="M30 150 V54 C30 38 50 38 60 28 C80 12 140 12 160 28 C170 38 190 38 190 54 V150Z" fill="#ffe0b0" {...T} />
    <path d="M110 40 l5 10 11 1 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -1Z" fill="#fff3b8" {...T} />
    <ellipse cx={110} cy={104} rx={78} ry={30} fill="#fff" {...S} /><path d="M52 98 Q110 82 168 98" fill="none" stroke="#e7dcff" strokeWidth={4} strokeLinecap="round" />
  </Draw>
);
export const BedFront = ({ covered }: { covered: boolean }) => (
  <Draw w={220} h={96}>
    <path d="M22 84 V96 M198 84 V96" {...S} strokeWidth={10} stroke="#d9a566" />
    <rect x={8} y={26} width={204} height={62} rx={16} fill="#fff6e9" {...S} />
    <g className={`bed-quilt ${covered ? 'on' : ''}`}>
      <path d="M4 34 C40 20 72 36 110 26 C148 36 180 20 216 34 V82 C216 90 210 92 204 92 H16 C10 92 4 90 4 82Z" fill="#cdbbf5" {...S} />
      <path d="M4 34 C40 20 72 36 110 26 C148 36 180 20 216 34 V46 C180 34 148 48 110 40 C72 48 40 34 4 46Z" fill="#fff" {...S} />
      {[[40, 64], [80, 74], [120, 62], [160, 74], [194, 62]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y}) scale(.9)`} d="M0 -7 L2 -2 7 -2 3 1.500 5 7 0 3.500 -5 7 -3 1.500 -7 -2 -2 -2Z" fill="#fff3b8" />)}
    </g>
  </Draw>
);
export const NightLamp = ({ on }: { on: boolean }) => (
  <Draw w={80} h={130}>
    {on && <circle cx={40} cy={34} r={50} fill="#fff1a8" opacity={0.5} />}
    <rect x={8} y={76} width={64} height={50} rx={9} fill="#f3c98b" {...S} /><path d="M14 100 H66" {...T} /><circle cx={40} cy={90} r={3} fill={O} /><circle cx={40} cy={112} r={3} fill={O} />
    <path d="M40 54 V74 M28 75 H52" {...S} strokeWidth={6} /><path d="M12 48 C12 20 26 10 40 10 C54 10 68 20 68 48 C52 56 28 56 12 48Z" fill={on ? '#ffe58a' : '#ffc2d6'} {...S} /><circle cx={30} cy={28} r={5} fill="#fff" opacity={0.9} /><circle cx={50} cy={36} r={4} fill="#fff" opacity={0.9} />
  </Draw>
);

// ---------------- play room ----------------
export const TrampBack = () => <Draw w={200} h={80}><path d="M22 36 L14 78 M178 36 L186 78 M70 44 L66 80 M130 44 L134 80" {...S} strokeWidth={7} stroke="#8fc4e6" /><ellipse cx={100} cy={30} rx={92} ry={20} fill="#8fd0ee" {...S} /><ellipse className="tramp-mat" cx={100} cy={29} rx={76} ry={14} fill="#5a4e86" {...T} /></Draw>;
export const TrampFront = () => <Draw w={200} h={80}><path d="M8 30 C8 56 192 56 192 30 C192 42 150 50 100 50 C50 50 8 42 8 30Z" fill="#ffb8cf" {...S} />{[30, 65, 100, 135, 170].map((x) => <circle key={x} cx={x} cy={x === 30 || x === 170 ? 43 : 48} r={3} fill="#fff3b8" />)}</Draw>;
export const Arcade = () => (
  <Draw w={110} h={200}>
    <ellipse cx={55} cy={196} rx={52} ry={6} fill={O} opacity={0.12} /><path d="M12 192 V30 C12 14 24 6 55 6 C86 6 98 14 98 30 V192Z" fill="#c9b6f2" {...S} />
    <rect x={20} y={16} width={70} height={22} rx={9} fill="#fff3b8" {...T} /><path d="M55 20 l2.500 5 5.500 .5 -4 4 1 5.500 -5 -3 -5 3 1 -5.500 -4 -4 5.500 -.5Z" fill="#ff9fbe" />
    <rect x={20} y={48} width={70} height={56} rx={9} fill="#4d4782" {...S} />
    <g className="arcade-screen"><circle cx={40} cy={74} r={7} fill="#ffb8cf" /><circle cx={62} cy={64} r={5} fill="#fff3b8" /><circle cx={74} cy={84} r={6} fill="#a9e6d5" /></g>
    <path d="M12 116 H98 L104 134 H6Z" fill="#ffb8cf" {...S} /><path d="M32 126 V112" {...S} strokeWidth={5} /><circle cx={32} cy={110} r={6} fill="#ff6f9b" {...T} /><circle cx={62} cy={124} r={5} fill="#ffd34d" {...T} /><circle cx={78} cy={124} r={5} fill="#9ee3c4" {...T} />
    <rect x={38} y={150} width={34} height={24} rx={5} fill="#fff" {...T} /><path d="M46 162 H64" {...T} />
  </Draw>
);

// ---------------- garden ----------------
export const SwingFrame = () => (
  <Draw w={200} h={220}>
    <path d="M22 216 L46 10 L62 216 M178 216 L154 10 L138 216" fill="none" {...S} strokeWidth={9} stroke={O} /><path d="M22 216 L46 10 L62 216 M178 216 L154 10 L138 216" fill="none" stroke="#f3c98b" strokeWidth={5} strokeLinecap="round" />
    <rect x={30} y={4} width={140} height={13} rx={6} fill="#e9a878" {...S} /><g fill="#9fdcb0" {...T}>{[44, 74, 104, 134, 156].map((x, i) => <circle key={x} cx={x} cy={7 + (i % 2) * 7} r={7} />)}</g>{[58, 120, 148].map((x) => <circle key={x} cx={x} cy={10} r={4} fill="#ffb8cf" {...T} />)}
  </Draw>
);
export const PotArt = ({ stage, thirsty }: { stage: number; thirsty: boolean }) => (
  <Draw w={80} h={120}>
    <path d="M16 78 H64 L58 114 C57 118 23 118 22 114Z" fill="#e2a385" {...S} /><rect x={10} y={68} width={60} height={14} rx={6} fill="#efb79c" {...S} /><ellipse cx={40} cy={69} rx={24} ry={4} fill={thirsty ? '#b98a6e' : '#7a5546'} />
    <g key={stage} className="pot-grow" style={{ transformOrigin: '40px 68px' }}>
      {stage === 0 && <path d="M34 66 C34 60 46 60 46 66Z" fill="#fff0c4" {...T} />}
      {stage >= 1 && <path d={stage === 1 ? 'M40 68 V52' : 'M40 68 V34'} {...S} stroke="#6fbf8a" strokeWidth={5} />}
      {stage >= 1 && <path d={stage === 1 ? 'M40 56 C30 56 26 48 28 44 C36 44 40 50 40 56 C40 50 46 44 54 46 C54 52 48 56 40 56Z' : 'M40 58 C26 58 20 50 22 44 C32 44 40 50 40 58 C40 48 50 42 58 46 C58 54 50 58 40 58Z'} fill="#9fe0ac" {...T} />}
      {stage === 2 && <path d="M40 36 C28 34 30 18 40 14 C50 18 52 34 40 36Z" fill="#ffb8cf" {...T} />}
      {stage >= 3 && <g className="pot-bloom" style={{ transformOrigin: '40px 24px' }}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={40} cy={10} rx={10} ry={13} fill="#ff9fbe" {...T} transform={`rotate(${a} 40 24)`} />)}<circle cx={40} cy={24} r={9} fill="#ffe27a" {...T} /><path d="M36 25 q4 4 8 0" fill="none" {...T} /></g>}
    </g>
  </Draw>
);

// ---------------- tools held in the hand (100 × 100) ----------------
const TOOL: Record<ToolId, ReactNode> = {
  brush: <g transform="rotate(-38 50 50)"><rect x={6} y={44} width={84} height={12} rx={6} fill="#8fd0ee" {...S} /><rect x={8} y={26} width={30} height={19} rx={4} fill="#fff" {...S} /><path d="M15 28 V44 M23 28 V44 M31 28 V44" {...T} stroke="#cfe6f5" /><path d="M10 25 C16 14 30 16 36 25Z" fill="#c4f3e4" {...T} /></g>,
  soap: <g><rect x={14} y={32} width={72} height={44} rx={18} fill="#ffc2d6" {...S} /><path d="M50 64 C38 55 43 44 50 51 C57 44 62 55 50 64Z" fill="#fff" /><circle cx={24} cy={26} r={9} fill="#fff" {...T} /><circle cx={40} cy={18} r={6} fill="#fff" {...T} /></g>,
  shampoo: <g><path d="M26 42 C26 32 74 32 74 42 V82 C74 92 26 92 26 82Z" fill="#cdbbf5" {...S} /><rect x={42} y={18} width={16} height={18} rx={3} fill="#fff" {...S} /><path d="M50 18 V10 H28" fill="none" {...S} strokeWidth={6} /><rect x={34} y={50} width={32} height={26} rx={7} fill="#fff" {...T} /><path d="M41 64 C40 56 60 56 59 64Z" fill="#ff9fbe" {...T} /></g>,
  shower: <g><path d="M80 6 C84 34 66 36 56 42" fill="none" {...S} strokeWidth={13} /><path d="M80 6 C84 34 66 36 56 42" fill="none" stroke="#cfe0ee" strokeWidth={7} strokeLinecap="round" /><path d="M18 60 C20 36 74 34 78 58 C60 68 36 68 18 60Z" fill="#8fd0ee" {...S} /><path d="M30 60 h.1 M42 62 h.1 M54 62 h.1 M66 60 h.1" stroke="#fff" strokeWidth={5} strokeLinecap="round" /></g>,
  towel: <g><path d="M16 26 C34 18 66 34 84 24 V74 C66 84 34 68 16 78Z" fill="#fff3b8" {...S} /><path d="M16 62 C34 54 66 70 84 60" fill="none" stroke="#ffb8cf" strokeWidth={6} /><path d="M16 38 C34 30 66 46 84 36" fill="none" stroke="#ffb8cf" strokeWidth={3} /></g>,
  dryer: <g><path d="M52 56 L66 90 H48 L38 58Z" fill="#ff9fbe" {...S} /><path d="M10 32 L28 26 H66 C90 26 90 62 66 62 H28 L10 56Z" fill="#ffc2d6" {...S} /><path d="M10 30 V58" {...S} strokeWidth={6} /><circle cx={66} cy={44} r={9} fill="#fff" {...T} /></g>,
  napkin: <g><path d="M14 30 L50 14 L86 30 L78 80 L50 88 L22 80Z" fill="#fff" {...S} /><path d="M50 14 V88 M22 34 L50 46 L78 34" fill="none" {...T} stroke="#ffb8cf" /></g>,
  can: <g><path d="M28 40 H72 V80 C72 86 28 86 28 80Z" fill="#a9e6d5" {...S} /><path d="M28 62 L8 40 M4 46 L14 34" {...S} strokeWidth={7} /><path d="M72 46 C92 42 92 76 72 72" fill="none" {...S} strokeWidth={6} /><path d="M34 40 C36 24 64 24 66 40" fill="none" {...S} strokeWidth={5} /><path d="M50 72 C42 65 46 58 50 62 C54 58 58 65 50 72Z" fill="#fff" /></g>,
  blanket: <g><rect x={12} y={24} width={76} height={56} rx={12} fill="#cdbbf5" {...S} /><path d="M12 42 C30 34 70 50 88 42" fill="none" stroke="#fff" strokeWidth={9} /><path d="M50 74 l3 -7 7 -1 -5 -5 1 -7 -6 4 -6 -4 1 7 -5 5 7 1Z" fill="#fff3b8" /></g>,
};
export const ToolArt = ({ id, size = 44 }: { id: ToolId; size?: number }) => <svg viewBox="0 0 100 100" width={size} height={size} overflow="visible" aria-hidden="true">{TOOL[id]}</svg>;
export const PajamaIcon = ({ size = 44 }: { size?: number }) => (
  <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true"><path d="M32 18 L12 34 L20 52 L30 46 V84 H70 V46 L80 52 L88 34 L68 18 C60 28 40 28 32 18Z" fill="#bcd8ff" {...S} /><path d="M50 30 V84" {...T} /><circle cx={44} cy={44} r={2.500} fill={O} /><circle cx={44} cy={60} r={2.500} fill={O} /><path d="M62 60 a7 7 0 1 0 5 9 a6 6 0 0 1 -5 -9Z" fill="#fff3b8" {...T} /></svg>
);

/** pyjamas and night cap, as mascot layers */
export const pajamaLayers = {
  over: (
    <g key="pj">
      <path d="M50 174 C49 183 52 188 57 192 C71 207 129 207 143 192 C148 188 151 183 150 174 C128 184 72 184 50 174Z" fill="#bcd8ff" {...S} />
      <path d="M100 183 V202" {...T} /><circle cx={94} cy={189} r={2} fill={O} /><circle cx={94} cy={197} r={2} fill={O} />
      <path d="M72 190 a4 4 0 1 0 4 5 a3.500 3.500 0 0 1 -4 -5Z M126 189 l1.500 3 3 .3 -2.300 2 .7 3 -2.900 -1.600 -2.900 1.600 .7 -3 -2.300 -2 3 -.3Z" fill="#fff3b8" />
    </g>
  ),
  hat: (
    <g key="pjhat">
      <path d="M46 42 C54 6 96 -22 150 -8 C158 -6 166 4 168 20 C150 4 142 14 152 46 C128 24 72 24 46 42Z" fill="#bcd8ff" {...S} />
      <path d="M40 48 C70 24 130 24 160 50 C162 42 158 36 152 33 C126 12 74 12 48 31 C42 35 38 41 40 48Z" fill="#fff" {...S} /><circle cx={169} cy={26} r={10} fill="#fff" {...S} />
      <path d="M84 4 l2 4 4.500 .5 -3.300 3 1 4.500 -4.200 -2.300 -4.200 2.300 1 -4.500 -3.300 -3 4.500 -.5Z M122 -2 l2 4 4.500 .5 -3.300 3 1 4.500 -4.200 -2.300 -4.200 2.300 1 -4.500 -3.300 -3 4.500 -.5Z" fill="#fff3b8" />
    </g>
  ),
};
