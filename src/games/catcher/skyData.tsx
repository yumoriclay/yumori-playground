import type { ReactNode } from 'react';
import type { Progress } from '../../services/progress';
import { hasExtra } from '../../data/specials';

/** Skies, basket trails and the Sky Journey stages of Starry Catcher. */

export type SkyId = 'dusk' | 'sakura' | 'candy' | 'clouds' | 'aurora' | 'galaxy' | 'storm';
export interface CatcherItem {
  slot: 'trail' | 'sky';
  id: string;
  cost: number;
  /** opened by befriending the grumpy cloud */
  journey?: boolean;
  special?: string;
}

export const CATCHER_ITEMS: CatcherItem[] = [
  { slot: 'trail', id: 'none', cost: 0 },
  { slot: 'trail', id: 'sparkle', cost: 0 },
  { slot: 'trail', id: 'hearts', cost: 3 },
  { slot: 'trail', id: 'petals', cost: 3 },
  { slot: 'trail', id: 'bubbles', cost: 4 },
  { slot: 'trail', id: 'sweets', cost: 5 },
  { slot: 'trail', id: 'rainbow', cost: 0, journey: true },
  { slot: 'trail', id: 'crowns', cost: 0, special: 'royal' },
  { slot: 'trail', id: 'bunnies', cost: 0, special: 'bunny' },
  { slot: 'trail', id: 'teacups', cost: 0, special: 'artisan' },
  { slot: 'trail', id: 'moons', cost: 0, special: 'starlight' },
  { slot: 'sky', id: 'dusk', cost: 0 },
  { slot: 'sky', id: 'clouds', cost: 4 },
  { slot: 'sky', id: 'sakura', cost: 4 },
  { slot: 'sky', id: 'candy', cost: 5 },
  { slot: 'sky', id: 'galaxy', cost: 6 },
  { slot: 'sky', id: 'aurora', cost: 0, journey: true },
];
/** little pictures left behind the basket */
export const TRAIL_ART: Record<string, string[]> = {
  none: [], sparkle: ['sparkle'], hearts: ['heart'], petals: ['flower', 'tulip'], bubbles: ['bubble'], sweets: ['strawberry', 'cookie', 'lemonCandy'], rainbow: ['rainbow', 'starRainbow'],
  crowns: ['crown', 'sparkle'], bunnies: ['bunny', 'heart'], teacups: ['teacup', 'flower'], moons: ['moon', 'star'],
};

export const itemKey = (i: CatcherItem) => `${i.slot}:${i.id}`;
export const itemsOf = (slot: CatcherItem['slot']) => CATCHER_ITEMS.filter((i) => i.slot === slot);
export function ownsCatcherItem(p: Progress, i: CatcherItem) {
  if (i.special) return hasExtra(p, itemKey(i)) || !!p.extras.packs[i.special];
  if (i.journey) return (p.catcher.journey?.wins ?? 0) > 0;
  return i.cost === 0 || (p.catcher.owned ?? []).includes(itemKey(i));
}
export const lookOf = (p: Progress) => ({
  trail: p.catcher.look?.trail ?? 'none',
  sky: (p.catcher.look?.sky ?? 'dusk') as SkyId,
  outfit: p.catcher.look?.outfit ?? true,
});

// ───────── journey ─────────
export type StageId = 'dusk' | 'clouds' | 'aurora' | 'storm';
export const STAGES: { id: StageId; secs: number }[] = [
  { id: 'dusk', secs: 20 },
  { id: 'clouds', secs: 22 },
  { id: 'aurora', secs: 22 },
  { id: 'storm', secs: 50 },
];
export const WORD = 'YUMORI';
export const BOSS_MOOD = 5;
/** stars needed to charge one throw */
export const CHARGE = 4;

/**
 * Star formations: each row is one star (or a cloud), x from -1 to 1 around the
 * middle of the formation. One star per row, so a full catch is always possible.
 */
type Row = { x: number; cloud?: number };
const rows = (xs: number[]): Row[] => xs.map((x) => ({ x }));
export const FORMATIONS: Row[][] = [
  rows([0, 0, 0, 0, 0]),
  rows([-0.9, -0.45, 0, 0.45, 0.9]),
  rows([0.9, 0.45, 0, -0.45, -0.9]),
  rows([0, 0.6, 0.9, 0.6, 0, -0.6, -0.9]),
  rows([-0.6, 0.6, -0.6, 0.6, -0.6]),
  rows([-0.8, -0.3, 0.3, 0.8, 0.3, -0.3]),
];
/** the same idea with a storm cloud next to the path */
export const GUARDED: Row[][] = [
  [{ x: 0 }, { x: 0, cloud: 0.95 }, { x: 0 }, { x: 0, cloud: -0.95 }, { x: 0 }],
  [{ x: -0.7 }, { x: -0.7, cloud: 0.4 }, { x: 0 }, { x: 0.7, cloud: -0.4 }, { x: 0.7 }],
  [{ x: 0.8 }, { x: 0.3, cloud: -0.8 }, { x: -0.3 }, { x: -0.8, cloud: 0.4 }],
];

// ───────── pictures ─────────
const BG: Record<SkyId, string> = {
  dusk: 'linear-gradient(180deg, #4f4390 0%, #8f7bd6 45%, #f3c9ef 100%)',
  sakura: 'linear-gradient(180deg, #a78be0 0%, #ffb3d1 55%, #ffe6ef 100%)',
  candy: 'linear-gradient(180deg, #7ec8e8 0%, #c9b6f2 45%, #ffd6e4 100%)',
  clouds: 'linear-gradient(180deg, #6fa8e8 0%, #a5d4f7 50%, #fdeef6 100%)',
  aurora: 'linear-gradient(180deg, #1f2a5c 0%, #3a4c8f 55%, #6f7fc4 100%)',
  galaxy: 'linear-gradient(180deg, #241a4d 0%, #4b3490 50%, #a05cb8 100%)',
  storm: 'linear-gradient(180deg, #4a4a72 0%, #7674a6 55%, #c3b3d8 100%)',
};
const dots = (n: number, fill = '#fff6d0') =>
  Array.from({ length: n }, (_, i) => <circle key={i} cx={(i * 97 + 31) % 400} cy={(i * 61 + 17) % 330} r={1.2 + (i % 3) * 0.7} fill={fill} opacity={0.45 + (i % 4) * 0.15} />);
const puff = (x: number, y: number, s: number, fill: string) => (
  <path key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${s})`} d="M-60 30 C -84 28 -82 -4 -56 -4 C -54 -34 -16 -40 -4 -20 C 12 -40 50 -30 48 -4 C 76 -8 84 28 60 30Z" fill={fill} />
);
const GROUND: Record<SkyId, ReactNode> = {
  dusk: <>{dots(26)}<path d="M0 500 C 90 450 170 500 240 470 C 300 446 360 470 400 460 V560 H0Z" fill="#c49ae0" opacity={0.6} /><path d="M0 530 C 110 500 220 540 400 506 V560 H0Z" fill="#a9dcc6" /></>,
  sakura: <>{puff(70, 130, 0.7, 'rgba(255,255,255,.35)')}{puff(320, 220, 0.9, 'rgba(255,255,255,.3)')}<path d="M0 505 C 120 465 260 520 400 478 V560 H0Z" fill="#ff9fbd" opacity={0.7} /><path d="M0 532 C 140 506 260 546 400 520 V560 H0Z" fill="#ffd6e4" />{[40, 110, 190, 270, 350].map((x, i) => <circle key={x} cx={x} cy={90 + i * 62} r={5} fill="#fff" opacity={0.6} />)}</>,
  candy: <>{puff(90, 160, 0.8, '#ffe6f2')}{puff(310, 280, 0.9, '#fff0f8')}<path d="M0 520 Q 33 480 66 520 T 132 520 T 198 520 T 264 520 T 330 520 T 400 520 V560 H0Z" fill="#fff6fb" />{[60, 200, 340].map((x) => <g key={x}><path d={`M${x} 522 V470`} stroke="#fff" strokeWidth={6} /><circle cx={x} cy={456} r={20} fill="#ff9fbd" /><path d={`M${x - 11} 456 a11 11 0 0 1 22 0 a6 6 0 0 1 -12 0`} fill="none" stroke="#fff" strokeWidth={4} /></g>)}</>,
  clouds: <>{puff(80, 120, 0.8, 'rgba(255,255,255,.55)')}{puff(320, 240, 1, 'rgba(255,255,255,.5)')}{[20, 120, 230, 340, 410].map((x, i) => puff(x, 535 + (i % 2) * 10, 1.1, '#fff'))}</>,
  aurora: <>{dots(40, '#fff')}<path d="M0 150 C 80 70 160 210 240 120 C 310 50 360 130 400 90 V210 C 340 240 290 170 230 230 C 150 300 80 190 0 260Z" fill="#8ff0c8" opacity={0.4} /><path d="M0 220 C 100 150 180 270 270 190 C 330 140 370 200 400 180 V270 C 330 300 270 250 200 300 C 120 350 60 280 0 320Z" fill="#c79bff" opacity={0.38} /><path d="M0 560 V500 L70 440 L130 500 L210 430 L290 505 L350 455 L400 495 V560Z" fill="#dfe9ff" /><path d="M0 560 V528 C 120 505 260 545 400 520 V560Z" fill="#fff" /></>,
  galaxy: <>{dots(60, '#fff')}<ellipse cx={90} cy={150} rx={62} ry={14} fill="none" stroke="#ffd6a8" strokeWidth={5} transform="rotate(-18 90 150)" opacity={0.85} /><circle cx={90} cy={150} r={34} fill="#ff9fbd" /><circle cx={320} cy={290} r={20} fill="#9ee3e6" /><path d="M0 530 C 120 490 280 540 400 500 V560 H0Z" fill="#7a52b8" /></>,
  storm: <>{puff(60, 90, 1.1, 'rgba(60,58,100,.4)')}{puff(330, 130, 1.2, 'rgba(60,58,100,.35)')}{puff(200, 250, 1, 'rgba(255,255,255,.12)')}<path d="M0 520 C 120 484 270 536 400 496 V560 H0Z" fill="#8d86b8" /></>,
};
export function Sky({ id }: { id: SkyId }) {
  return (
    <div className="sc-sky" style={{ background: BG[id] }} aria-hidden="true">
      <svg viewBox="0 0 400 560" preserveAspectRatio="xMidYMax slice">{GROUND[id]}</svg>
    </div>
  );
}

/** the grumpy cloud: mood 0 is happy again */
export function StormCloudBoss({ mood, size = 150 }: { mood: number; size?: number }) {
  const S = { stroke: '#6b4a5a', strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const happy = mood <= 0;
  const soft = mood <= 2;
  return (
    <svg width={size} height={size * 0.66} viewBox="-90 -60 180 120" aria-hidden="true">
      <path d="M-58 42 C -92 40 -90 -4 -58 -6 C -58 -44 -14 -56 4 -30 C 24 -56 68 -38 62 -4 C 92 -4 92 40 60 42Z" fill={happy ? '#ffe0ec' : soft ? '#c9c3e6' : '#9d98c4'} {...S} />
      {happy ? (
        <path d="M-30 4 Q -22 -8 -14 4 M14 4 Q 22 -8 30 4" fill="none" {...S} />
      ) : (
        <>
          <circle cx={-22} cy={4} r={5.5} fill="#6b4a5a" /><circle cx={22} cy={4} r={5.5} fill="#6b4a5a" />
          <circle cx={-20} cy={2} r={1.8} fill="#fff" /><circle cx={24} cy={2} r={1.8} fill="#fff" />
          {!soft && <path d="M-34 -10 L-14 -4 M34 -10 L14 -4" {...S} />}
        </>
      )}
      <path d={happy ? 'M-10 12 Q 0 28 10 12Z' : soft ? 'M-8 20 H8' : 'M-10 22 Q 0 10 10 22'} fill={happy ? '#ff8fb1' : 'none'} {...S} />
      <ellipse cx={-38} cy={16} rx={8} ry={5} fill="#ff9fbd" opacity={happy ? 0.9 : 0.5} /><ellipse cx={38} cy={16} rx={8} ry={5} fill="#ff9fbd" opacity={happy ? 0.9 : 0.5} />
    </svg>
  );
}
