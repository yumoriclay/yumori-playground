import type { MemoryLevel } from '../../services/progress';

export const LEVELS: Record<MemoryLevel, { pairs: number; cols: number; art: string }> = {
  easy: { pairs: 6, cols: 3, art: 'strawberry' },
  normal: { pairs: 8, cols: 4, art: 'cupcake' },
  hard: { pairs: 12, cols: 4, art: 'rainbow' },
};

export const CARD_ART = [
  'yumoriMini', 'mushroom', 'strawberry', 'flower', 'cookie', 'star',
  'cloud', 'butterfly', 'milk', 'cupcake', 'moon', 'rainbow',
];

export interface Card {
  key: number;
  art: string;
  matched: boolean;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function makeDeck(pairs: number): Card[] {
  const arts = shuffle(CARD_ART).slice(0, pairs);
  // Yumori always joins the party
  if (!arts.includes('yumoriMini')) arts[0] = 'yumoriMini';
  return shuffle([...arts, ...arts]).map((art, key) => ({ key, art, matched: false }));
}

/** 3 stars for a sharp memory, never less than 1 — every finish is celebrated. */
export function rating(pairs: number, moves: number) {
  if (moves <= Math.ceil(pairs * 1.6)) return 3;
  if (moves <= Math.ceil(pairs * 2.4)) return 2;
  return 1;
}

export function isBetter(a: { moves: number; time: number }, b?: { moves: number; time: number }) {
  if (!b) return true;
  return a.moves < b.moves || (a.moves === b.moves && a.time < b.time);
}
