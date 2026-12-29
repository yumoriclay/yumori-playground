import type { ReactNode } from 'react';
import { ArtIcon } from '../../assets/art/art';
import { hasExtra } from '../../data/specials';
import type { Progress } from '../../services/progress';

/** Card backs, chosen separately from the picture deck. */
export interface BackDef {
  id: string;
  /** stars; 0 = not for sale (free, earned or exclusive) */
  cost: number;
  /** earned by playing */
  goal?: 'hard' | 'golden' | 'combo' | 'adv';
  /** adventure stage that gives this back */
  stage?: number;
  /** exclusive pack */
  special?: string;
}
export const BACKS: BackDef[] = [
  { id: 'deck', cost: 0 },
  { id: 'dots', cost: 0 },
  { id: 'hearts', cost: 0 },
  { id: 'candy', cost: 2 },
  { id: 'gingham', cost: 2 },
  { id: 'clouds', cost: 3 },
  { id: 'berries', cost: 3 },
  { id: 'sakura', cost: 4 },
  { id: 'midnight', cost: 5 },
  { id: 'combo', cost: 0, goal: 'combo' },
  { id: 'rainbow', cost: 0, goal: 'hard' },
  { id: 'golden', cost: 0, goal: 'golden' },
  { id: 'adv-meadow', cost: 0, goal: 'adv', stage: 5 },
  { id: 'adv-shadow', cost: 0, goal: 'adv', stage: 10 },
  { id: 'adv-snow', cost: 0, goal: 'adv', stage: 15 },
  { id: 'adv-party', cost: 0, goal: 'adv', stage: 20 },
  { id: 'royal', cost: 0, special: 'royal' },
  { id: 'mochi', cost: 0, special: 'bunny' },
  { id: 'clay', cost: 0, special: 'artisan' },
  { id: 'moonlight', cost: 0, special: 'starlight' },
  { id: 'snow', cost: 0, special: 'winter' },
];
export const GOLDEN_GOAL = 5;
export const COMBO_GOAL = 4;
export const backById = (id?: string) => BACKS.find((b) => b.id === id) ?? BACKS[0];

export function ownsBack(p: Progress, b: BackDef): boolean {
  if (b.special) return hasExtra(p, `back:${b.id}`) || !!p.extras.packs[b.special];
  if (b.goal === 'adv') return !!p.memory.adv?.[b.stage ?? 0];
  if (b.goal === 'hard') return !!p.memory.best.hard;
  if (b.goal === 'golden') return (p.memory.golden ?? 0) >= GOLDEN_GOAL;
  if (b.goal === 'combo') return (p.memory.bestCombo ?? 0) >= COMBO_GOAL;
  return b.cost === 0 || (p.memory.backs ?? []).includes(b.id);
}
/** the back in use; falls back to the deck's own if it is not owned */
export const backOf = (p: Progress) => { const b = backById(p.memory.back); return ownsBack(p, b) ? b.id : 'deck'; };

const HEART = 'M0 4 C-6 -1 -4 -6 0 -3 C4 -6 6 -1 0 4Z';
const STAR = 'M0 -5 L1.5 -1.6 L5 -1.5 L2.2 .8 L3.2 4.4 L0 2.4 L-3.2 4.4 L-2.200 .8 L-5 -1.5 L-1.5 -1.6Z';
/** staggered little motifs over the whole card */
const scatter = (draw: (x: number, y: number, i: number) => ReactNode, dx = 15, dy = 13) => {
  const out: ReactNode[] = [];
  for (let r = 0, i = 0; r * dy < 92; r++) for (let c = 0; c * dx < 76; c++, i++) out.push(<g key={i}>{draw(c * dx + (r % 2 ? 0 : dx / 2), r * dy + 2, i)}</g>);
  return out;
};
const shape = (d: string, fill: string, s = 1) => (x: number, y: number) => <path d={d} fill={fill} transform={`translate(${x} ${y}) scale(${s})`} />;
const petal = (x: number, y: number, i: number) => <g transform={`translate(${x} ${y}) rotate(${i * 40})`}>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={0} cy={-3} rx={1.9} ry={3} fill={i % 3 ? '#fff' : '#ff9fbd'} transform={`rotate(${a})`} />)}<circle r={1.3} fill="#ffd76a" /></g>;
const flake = (x: number, y: number) => <g transform={`translate(${x} ${y})`} stroke="#fff" strokeWidth={1.2} strokeLinecap="round">{[0, 60, 120].map((a) => <path key={a} d="M-4 0 H4" transform={`rotate(${a})`} />)}</g>;

/** colour, pattern and the picture in the middle medallion */
const LOOK: Record<string, { bg: string; art?: string; draw: () => ReactNode; ring?: string }> = {
  dots: { bg: '#bfe9dc', draw: () => scatter((x, y, i) => <circle cx={x} cy={y} r={3.2} fill={i % 2 ? '#fff' : '#fff3b0'} />) },
  hearts: { bg: '#ffc2d6', draw: () => scatter(shape(HEART, '#fff', 0.95)) },
  candy: { bg: '#fff3f7', art: 'lemonCandy', ring: '#ff9fbd', draw: () => Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${-70 + i * 14} 84 L${10 + i * 14} -4`} stroke={i % 2 ? '#ffb0c9' : '#cfe8ff'} strokeWidth={6} />) },
  gingham: { bg: '#fffaf0', art: 'strawberry', ring: '#ff9f9f', draw: () => <g fill="#ff9f9f" opacity={0.5}>{[0, 1, 2, 3, 4].map((i) => <rect key={`v${i}`} x={i * 14 - 2} y={0} width={7} height={80} />)}{[0, 1, 2, 3, 4, 5].map((i) => <rect key={`h${i}`} x={0} y={i * 14 + 1} width={60} height={7} />)}</g> },
  clouds: { bg: '#b5dcfb', art: 'rainbow', ring: '#8fc4f2', draw: () => scatter((x, y) => <path d="M-6 3 C-9 3 -9 -1 -6 -1 C-6 -5 0 -6 1 -3 C5 -5 8 0 6 3Z" fill="#fff" opacity={0.9} transform={`translate(${x} ${y})`} />, 20, 15) },
  berries: { bg: '#fff0f4', art: 'strawberry', ring: '#ff8fae', draw: () => scatter((x, y, i) => <g transform={`translate(${x} ${y}) rotate(${i % 2 ? 14 : -14})`}><path d="M-4 -2 C-4 3 -1 6 0 6 C1 6 4 3 4 -2 C2 -4 -2 -4 -4 -2Z" fill="#ff7f9e" /><path d="M-3 -3 L0 -1 L3 -3 L0 -5Z" fill="#7fcfa0" /></g>) },
  sakura: { bg: '#ffd9e6', art: 'flower', ring: '#ff9fbd', draw: () => scatter(petal, 19, 15) },
  midnight: { bg: '#4b4f96', art: 'moon', ring: '#ffe27a', draw: () => scatter((x, y, i) => (i % 3 ? <circle cx={x} cy={y} r={1.1} fill="#fff" /> : <path d={STAR} fill="#ffe27a" transform={`translate(${x} ${y}) scale(.72)`} />)) },
  combo: { bg: '#e7dcff', art: 'butterfly', ring: '#a98be0', draw: () => [0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M-4 ${i * 14 - 4} L8 ${i * 14 + 5} L20 ${i * 14 - 4} L32 ${i * 14 + 5} L44 ${i * 14 - 4} L56 ${i * 14 + 5} L68 ${i * 14 - 4}`} fill="none" stroke={['#b79bf0', '#fff', '#ff9fc4'][i % 3]} strokeWidth={3.6} strokeLinejoin="round" />) },
  rainbow: { bg: '#e3f4ff', art: 'star', ring: '#ffb3c8', draw: () => ['#ffb3c8', '#ffd8a8', '#fff3a8', '#c4efc9', '#bfe0ff', '#d9c9ff'].map((c, i) => <circle key={c} cx={30} cy={82} r={76 - i * 10} fill={c} />) },
  golden: { bg: '#ffd76a', art: 'starHeart', ring: '#e8a92e', draw: () => <>{Array.from({ length: 16 }, (_, i) => <path key={i} d="M30 40 L24 -26 L36 -26Z" fill="#fff0a8" opacity={0.75} transform={`rotate(${i * 22.5} 30 40)`} />)}</> },
  'adv-meadow': { bg: '#bfead0', art: 'balloon', ring: '#7fcf9f', draw: () => <>{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-4 ${i * 15 + 6} H${i % 2 ? 40 : 26} q9 0 8 -7 q-2 -5 -7 -3`} fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" />)}</> },
  'adv-shadow': { bg: '#3f4384', art: 'starHeart', ring: '#b9a5f5', draw: () => <><path d="M8 12 L24 7 L40 16 L52 9 M8 66 L20 73 L38 65 L52 71 M8 12 L6 40 L8 66 M52 9 L55 38 L52 71" fill="none" stroke="#b9a5f5" strokeWidth={1} />{[[8, 12], [24, 7], [40, 16], [52, 9], [6, 40], [55, 38], [8, 66], [20, 73], [38, 65], [52, 71]].map(([x, y], i) => <path key={i} d={STAR} fill="#ffe9a0" transform={`translate(${x} ${y}) scale(.7)`} />)}</> },
  'adv-snow': { bg: '#d8f0ff', art: 'pine', ring: '#8cc9ee', draw: () => <><path d="M-2 30 L10 12 L22 30 L36 8 L52 32 L62 20 V82 H-2Z" fill="#b7ddf5" /><path d="M5 20 L10 12 L15 20Z M29 19 L36 8 L43 19Z" fill="#fff" /><path d="M-2 58 Q15 48 30 58 T62 56 V82 H-2Z" fill="#fff" /></> },
  'adv-party': { bg: '#ffd1e3', art: 'crown', ring: '#ffc93d', draw: () => scatter((x, y, i) => <rect x={x - 2.4} y={y - 1.6} width={5} height={3.2} rx={1} fill={['#ffe27a', '#fff', '#b9a5f5', '#9fe0cf'][i % 4]} transform={`rotate(${(i * 47) % 180} ${x} ${y})`} />, 11, 8) },
  royal: { bg: '#8f6fc8', art: 'crown', ring: '#ffd76a', draw: () => <>{scatter((x, y) => <path d="M0 -6 L6 0 L0 6 L-6 0Z" fill="none" stroke="#ffd76a" strokeWidth={1.2} transform={`translate(${x} ${y})`} />, 12, 6)}</> },
  mochi: { bg: '#ffe3ec', art: 'bunny', ring: '#ffafc6', draw: () => scatter((x, y) => <g transform={`translate(${x} ${y})`} fill="#fff"><ellipse cx={-2.2} cy={-4} rx={1.6} ry={3.6} /><ellipse cx={2.2} cy={-4} rx={1.6} ry={3.600} /><circle r={4} /></g>, 19, 16) },
  clay: { bg: '#e2a385', art: 'teacup', ring: '#b8694a', draw: () => <>{[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M-2 ${i * 13 + 2} Q 8 ${i * 13 - 5} 16 ${i * 13 + 2} T 34 ${i * 13 + 2} T 52 ${i * 13 + 2} T 70 ${i * 13 + 2}`} fill="none" stroke={i % 2 ? '#c97f60' : '#f7d2bd'} strokeWidth={3} strokeLinecap="round" />)}</> },
  moonlight: { bg: '#6a5bb5', art: 'starMoon', ring: '#cdb8ff', draw: () => <><circle cx={30} cy={40} r={46} fill="#8674d0" /><circle cx={30} cy={40} r={33} fill="#a592e6" />{scatter((x, y, i) => <path d={STAR} fill={i % 2 ? '#fff' : '#ffe9a0'} transform={`translate(${x} ${y}) scale(${i % 2 ? 0.35 : 0.6})`} />)}</> },
  snow: { bg: '#a9d6f5', art: 'snowflake', ring: '#7fb8e6', draw: () => scatter(flake, 17, 14) },
};

/** fills its parent (3:4) with the chosen back */
export function CardBack({ id }: { id: string }) {
  const L = LOOK[id];
  if (!L) {
    return (
      <svg viewBox="0 0 40 40" width="60%" aria-hidden="true">
        <path d="M6 22 C5 12 12 6 20 6 C28 6 35 12 34 22 C28 25 12 25 6 22Z" fill="#fff" opacity=".85" />
        <circle cx="14" cy="15" r="2.4" fill="#e7dcff" /><circle cx="24" cy="12" r="2" fill="#e7dcff" />
        <path d="M14 24 C13 30 15 34 20 34 C25 34 27 30 26 24" fill="#fff" opacity=".85" />
      </svg>
    );
  }
  return (
    <span className="cback" style={{ background: L.bg }} aria-hidden="true">
      <svg viewBox="0 0 60 80" preserveAspectRatio="xMidYMid slice">
        {L.draw()}
        <rect x={4} y={4} width={52} height={72} rx={8} fill="none" stroke="#fff" strokeWidth={1.6} opacity={0.9} />
        {L.art && <circle cx={30} cy={40} r={17} fill="#fffdf8" stroke={L.ring} strokeWidth={2.4} />}
      </svg>
      {L.art && <span className="cback-art"><ArtIcon id={L.art} size="100%" /></span>}
    </span>
  );
}
