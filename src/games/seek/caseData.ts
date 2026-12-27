/**
 * Detective cases: hiding spots you can open, push, lift or shake, and clues
 * that always point to exactly one of them. Pure rules, no drawing in here.
 */
import type { SeekLocation } from './seekData';

export type Act = 'open' | 'slide' | 'lift' | 'shake';
export type Kind = 'house' | 'cabinet' | 'drawer' | 'chest' | 'gift' | 'bush' | 'curtain' | 'stone' | 'cushion' | 'cloud' | 'pot' | 'basket' | 'cloche' | 'umbrella' | 'tree' | 'jar';
export type Hue = 'pink' | 'purple' | 'green' | 'yellow' | 'blue' | 'brown' | 'white';
export type Mat = 'wood' | 'leaf' | 'cloth' | 'cloud';

export const ACT: Record<Kind, Act> = {
  house: 'open', cabinet: 'open', drawer: 'open', chest: 'open', gift: 'open',
  bush: 'slide', curtain: 'slide', stone: 'slide', cushion: 'slide', cloud: 'slide',
  pot: 'lift', basket: 'lift', cloche: 'lift', umbrella: 'lift',
  tree: 'shake', jar: 'shake',
};
const MAT: Partial<Record<Kind, Mat>> = { cabinet: 'wood', drawer: 'wood', chest: 'wood', bush: 'leaf', tree: 'leaf', curtain: 'cloth', cushion: 'cloth', umbrella: 'cloth', cloud: 'cloud' };
/** things a player could fairly argue about never count as ruled out */
const MAT_MAYBE: Partial<Record<Kind, Mat[]>> = { house: ['wood'], tree: ['wood'], basket: ['wood', 'leaf'] };

const PLACES: Record<SeekLocation['id'], [Kind, Hue][]> = {
  village: [['house', 'pink'], ['house', 'purple'], ['chest', 'brown'], ['bush', 'green'], ['bush', 'pink'], ['tree', 'green'], ['tree', 'yellow'], ['stone', 'white'], ['basket', 'brown'], ['pot', 'blue'], ['curtain', 'purple']],
  garden: [['bush', 'green'], ['bush', 'yellow'], ['tree', 'pink'], ['tree', 'green'], ['stone', 'white'], ['pot', 'brown'], ['pot', 'blue'], ['basket', 'pink'], ['chest', 'purple'], ['umbrella', 'yellow'], ['house', 'blue']],
  bakery: [['cabinet', 'blue'], ['cabinet', 'yellow'], ['drawer', 'brown'], ['drawer', 'pink'], ['cloche', 'blue'], ['cloche', 'pink'], ['basket', 'brown'], ['jar', 'yellow'], ['jar', 'purple'], ['curtain', 'green'], ['gift', 'pink']],
  sky: [['cloud', 'white'], ['cloud', 'pink'], ['cloud', 'purple'], ['gift', 'blue'], ['gift', 'yellow'], ['chest', 'pink'], ['jar', 'blue'], ['jar', 'yellow'], ['umbrella', 'pink'], ['curtain', 'purple'], ['basket', 'brown']],
  cozy: [['cabinet', 'green'], ['drawer', 'pink'], ['drawer', 'brown'], ['chest', 'purple'], ['cushion', 'yellow'], ['cushion', 'blue'], ['curtain', 'pink'], ['gift', 'green'], ['basket', 'brown'], ['umbrella', 'yellow'], ['jar', 'purple']],
};
const SLOTS: [number, number][] = [[62, 92], [180, 84], [298, 94], [60, 208], [178, 200], [300, 210], [116, 316], [244, 318], [58, 424], [180, 428], [302, 424]];
/** too big to fit inside a box */
const BIG = ['cloud', 'cushion', 'toyBox', 'plantPot', 'stones', 'starJar', 'paperLantern', 'mushroomHouse', 'treeRound', 'treeSakura', 'pond', 'fence', 'bench', 'rainbow', 'bush', 'swing', 'stoneLantern'];
const WITNESS = ['snail', 'bunny', 'frog', 'bee', 'duck', 'fox', 'kitty', 'bear'];

export interface Spot { id: number; kind: Kind; hue: Hue; x: number; y: number; row: number }
export interface Mark { art: string; x: number; y: number }
export type Clue =
  | { t: 'act'; act: Act } | { t: 'mat'; mat: Mat } | { t: 'hue'; hue: Hue } | { t: 'side'; left: boolean }
  | { t: 'row'; top: boolean } | { t: 'near'; mark: Mark } | { t: 'not'; spot: Spot };
export interface Witnessed { clue: Clue; who: string; item: string; at: number }
export interface Case { level: number; spots: Spot[]; marks: Mark[]; clues: Witnessed[]; answer: number; liar: boolean }

/** 1 = fits, -1 = surely ruled out, 0 = could go either way */
export function fits(c: Clue, s: Spot): 1 | 0 | -1 {
  switch (c.t) {
    case 'act': return ACT[s.kind] === c.act ? 1 : -1;
    case 'mat': return MAT[s.kind] === c.mat ? 1 : MAT_MAYBE[s.kind]?.includes(c.mat) ? 0 : -1;
    case 'hue': return s.hue === c.hue ? 1 : -1;
    case 'side': return s.x > 150 && s.x < 210 ? 0 : s.x < 180 === c.left ? 1 : -1;
    case 'row': return s.row === (c.top ? 0 : 3) ? 1 : -1;
    case 'near': { const d = Math.hypot(s.x - c.mark.x, s.y - c.mark.y); return d < 130 ? 1 : d < 160 ? 0 : -1; }
    case 'not': return s.id === c.spot.id ? -1 : 1;
  }
}
/** With a mistaken witness, exactly one clue is wrong; otherwise all are right. */
export const possible = (clues: Clue[], s: Spot, liar: boolean) => {
  const no = clues.filter((c) => fits(c, s) === -1).length;
  const sure = clues.filter((c) => fits(c, s) === 1).length;
  return liar ? no <= 1 && sure < clues.length : no === 0;
};

const shuffle = <T,>(a: T[], r: () => number) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

function pickClues(spots: Spot[], marks: Mark[], a: Spot, liar: boolean, easy: boolean, r: () => number): Clue[] | null {
  const all: Clue[] = [
    ...(['open', 'slide', 'lift', 'shake'] as Act[]).map((act) => ({ t: 'act', act }) as Clue),
    ...(['wood', 'leaf', 'cloth', 'cloud'] as Mat[]).map((mat) => ({ t: 'mat', mat }) as Clue),
    ...[...new Set(spots.map((s) => s.hue))].map((hue) => ({ t: 'hue', hue }) as Clue),
    { t: 'side', left: true }, { t: 'side', left: false }, { t: 'row', top: true }, { t: 'row', top: false },
    ...marks.map((mark) => ({ t: 'near', mark }) as Clue),
    ...(easy ? [] : spots.filter((s) => s.id !== a.id).map((spot) => ({ t: 'not', spot }) as Clue)),
  ];
  const yes = all.filter((c) => fits(c, a) === 1);
  // a mistaken clue still has to describe somewhere that exists
  const no = all.filter((c) => c.t !== 'not' && fits(c, a) === -1 && spots.some((s) => fits(c, s) === 1));
  for (let k = 0; k < 160; k++) {
    const set = [...shuffle(yes, r).slice(0, 3), ...(liar ? shuffle(no, r).slice(0, 1) : [])];
    const types = new Set(set.slice(0, 3).map((c) => c.t));
    if (types.size < 3) continue;
    const left = spots.filter((s) => possible(set, s, liar));
    if (left.length !== 1 || left[0].id !== a.id) continue;
    // every clue should matter: two of them must not be enough on their own
    if (!liar && set.some((_, i) => spots.filter((s) => possible(set.filter((__, j) => j !== i), s, false)).length === 1) && k < 110) continue;
    return shuffle(set, r);
  }
  return null;
}

export function makeCase(loc: SeekLocation, solved: number, r: () => number = Math.random): Case {
  const level = Math.min(solved, 6);
  const liar = level >= 4;
  for (;;) {
    const slots = shuffle(SLOTS.map((s, i) => ({ s, i })), r);
    const n = Math.min(9, 7 + Math.floor(level / 2) + (level > 0 ? 1 : 0));
    const spots = shuffle(PLACES[loc.id], r).slice(0, n).map(([kind, hue], k): Spot => {
      const { s: [x, y], i } = slots[k];
      return { id: k, kind, hue, x: x + Math.round((r() - 0.5) * 8), y: y + Math.round((r() - 0.5) * 8), row: i < 3 ? 0 : i < 6 ? 1 : i < 8 ? 2 : 3 };
    });
    const pool = shuffle(loc.pool.filter((a) => !BIG.includes(a)), r);
    const marks = slots.slice(n).slice(0, 3).map(({ s: [x, y] }, k): Mark => ({ art: pool[k], x, y }));
    const small = pool.slice(3);
    const answer = Math.floor(r() * n);
    const clues = pickClues(spots, marks, spots[answer], liar, level === 0, r);
    if (!clues || small.length < clues.length) continue;
    const where = shuffle(spots, r);
    const who = shuffle(WITNESS.filter((w) => !small.includes(w)), r);
    return { level, spots, marks, answer, liar, clues: clues.map((clue, k) => ({ clue, who: who[k], item: small[k], at: where[k].id })) };
  }
}

export const CASE_HINTS = 2;
export const caseRating = (wrong: number, hints: number) => (wrong + hints === 0 ? 3 : wrong + hints <= 2 ? 2 : 1);
