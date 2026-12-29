/**
 * Card Adventure: 20 stages where the rules slowly change. Pure rules, no
 * drawing, so every stage can be played through by a test.
 */
export type Rule = 'wind' | 'pairs' | 'shadow' | 'ice' | 'triple';
export interface Stage {
  n: number;
  rules: Rule[];
  /** how many sets have to be found */
  sets: number;
  cols: number;
  /** a gust after this many moves */
  gust?: number;
  frozen?: number;
  /** moves for three and for two stars */
  par: [number, number];
}
type Row = [Rule[], number, number, [number, number], { gust?: number; frozen?: number }?];
const ROWS: Row[] = [
  // Windy Meadow
  [['wind'], 6, 3, [12, 17], { gust: 4 }],
  [['pairs'], 6, 3, [12, 17]],
  [['wind'], 8, 4, [16, 23], { gust: 4 }],
  [['pairs'], 8, 4, [16, 23]],
  [['pairs', 'wind'], 8, 4, [16, 24], { gust: 3 }],
  // Shadow Sky
  [['shadow'], 6, 3, [12, 17]],
  [['shadow'], 8, 4, [16, 23]],
  [['shadow', 'wind'], 8, 4, [16, 24], { gust: 4 }],
  [['shadow'], 10, 4, [20, 29]],
  [['shadow', 'wind'], 10, 4, [20, 30], { gust: 3 }],
  // Snowy Peak
  [['ice'], 8, 4, [16, 23], { frozen: 3 }],
  [['ice'], 8, 4, [16, 23], { frozen: 5 }],
  [['ice', 'pairs'], 8, 4, [16, 24], { frozen: 5 }],
  [['ice', 'shadow'], 10, 4, [20, 30], { frozen: 6 }],
  [['ice', 'wind'], 10, 4, [20, 30], { frozen: 6, gust: 4 }],
  // Star Party
  [['triple'], 4, 3, [11, 16]],
  [['triple'], 5, 3, [14, 20]],
  [['triple', 'ice'], 5, 3, [14, 21], { frozen: 4 }],
  [['triple', 'wind'], 5, 3, [14, 21], { gust: 4 }],
  [['triple', 'ice', 'wind'], 6, 3, [18, 27], { frozen: 5, gust: 4 }],
];
export const STAGES: Stage[] = ROWS.map(([rules, sets, cols, par, o], i) => ({ n: i + 1, rules, sets, cols, par, ...o }));
export const CHAPTERS = ['meadow', 'shadow', 'snow', 'party'] as const;
export type Chapter = (typeof CHAPTERS)[number];
export const chapterOf = (n: number): Chapter => CHAPTERS[Math.floor((n - 1) / 5)];

/** things that belong together */
export const FRIENDS: [string, string][] = [
  ['bee', 'honey'], ['bunny', 'carrot'], ['cookie', 'milk'], ['butterfly', 'flower'], ['moon', 'star'], ['soap', 'bubble'],
  ['pillow', 'bed'], ['kitty', 'ball'], ['cloud', 'rainbow'], ['frog', 'pond'], ['chefHat', 'cake'], ['mushroom', 'mushroomHouse'], ['matcha', 'teacup'],
];
/** outlines that are easy to tell apart */
export const OUTLINES = ['yumoriMini', 'star', 'moon', 'cloud', 'butterfly', 'bunny', 'snail', 'cupcake', 'teacup', 'tulip', 'heart', 'crown', 'key', 'carrot', 'musicNote', 'balloon', 'treeRound', 'strawberry'];

export interface ACard { key: number; set: number; art: string; shadow?: boolean; ice?: boolean; matched?: boolean }

export function mix<T>(arr: T[], r: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const sizeOf = (s: Stage) => (s.rules.includes('triple') ? 3 : 2);
export const beside = (i: number, cols: number, len: number) => [i - cols, i + cols, i % cols ? i - 1 : -1, i % cols < cols - 1 ? i + 1 : -1].filter((x) => x >= 0 && x < len);
const playable = (cards: ACard[]) => {
  const stuck = new Set(cards.filter((c) => c.ice).map((c) => c.set));
  return cards.some((c) => !c.matched && !stuck.has(c.set));
};

/** After a match: neighbours thaw. Ice that could never break by itself melts in the sun. */
export function thaw(cards: ACard[], hit: number[], cols: number): { cards: ACard[]; melted: number[]; sun: boolean } {
  let next = cards;
  const melted: number[] = [];
  const melt = (ids: number[]) => { const on = ids.filter((i) => next[i].ice); melted.push(...on); if (on.length) next = next.map((c, i) => (on.includes(i) ? { ...c, ice: false } : c)); return on.length; };
  hit.forEach((h) => melt(beside(h, cols, cards.length)));
  let sun = melt(next.flatMap((c, i) => (c.ice && beside(i, cols, next.length).every((b) => next[b].matched) ? [i] : []))) > 0;
  while (next.some((c) => c.ice) && !playable(next)) { sun = true; melt([next.findIndex((c) => c.ice)]); }
  return { cards: next, melted, sun };
}
/** can everything be found without help from the sun? */
export function solvable(cards: ACard[], cols: number): boolean {
  let c = cards;
  for (;;) {
    const left = [...new Set(c.filter((x) => !x.matched).map((x) => x.set))];
    if (!left.length) return true;
    const s = left.find((k) => !c.some((x) => x.set === k && x.ice));
    if (s === undefined) return false;
    const hit = c.flatMap((x, i) => (x.set === s ? [i] : []));
    c = c.map((x) => (x.set === s ? { ...x, matched: true } : x));
    hit.forEach((h) => beside(h, cols, c.length).forEach((b) => { if (c[b].ice) c = c.map((x, i) => (i === b ? { ...x, ice: false } : x)); }));
  }
}

export function makeStage(s: Stage, arts: string[], r: () => number = Math.random): ACard[] {
  const size = sizeOf(s);
  const sets: Omit<ACard, 'key'>[][] = s.rules.includes('pairs')
    ? mix(FRIENDS, r).slice(0, s.sets).map((p, set) => p.map((art) => ({ set, art })))
    : mix(s.rules.includes('shadow') ? OUTLINES : arts, r).slice(0, s.sets).map((art, set) => Array.from({ length: size }, (_, k) => ({ set, art, shadow: s.rules.includes('shadow') && k === 1 })));
  for (;;) {
    let cards: ACard[] = mix(sets.flat(), r).map((c, key) => ({ ...c, key }));
    if (!s.frozen) return cards;
    const cold = new Set(mix(cards.map((_, i) => i), r).slice(0, s.frozen));
    cards = cards.map((c, i) => (cold.has(i) ? { ...c, ice: true } : c));
    if (solvable(cards, s.cols)) return cards;
  }
}
/** two hidden cards for the wind to swap, or null when there is nothing left to mix up */
export function pickGust(cards: ACard[], r: () => number = Math.random): [number, number] | null {
  const free = cards.flatMap((c, i) => (!c.matched && !c.ice ? [i] : []));
  if (free.length < 4) return null;
  const a = mix(free, r);
  const b = a.slice(1).find((i) => cards[i].set !== cards[a[0]].set);
  return b === undefined ? null : [a[0], b];
}
export const swap = (cards: ACard[], [a, b]: [number, number]) => { const c = cards.slice(); [c[a], c[b]] = [c[b], c[a]]; return c; };
export const advStars = (s: Stage, moves: number) => (moves <= s.par[0] ? 3 : moves <= s.par[1] ? 2 : 1);
