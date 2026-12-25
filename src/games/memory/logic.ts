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
  golden?: boolean;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** card decks: unlocked by winning Memory games */
export const DECKS: { id: string; art: string; need: number; back: [string, string]; cards: string[] }[] = [
  { id: 'sweet', art: 'cupcake', need: 0, back: ['#c9b3ff', '#ffb8d2'], cards: CARD_ART },
  { id: 'garden', art: 'tulip', need: 3, back: ['#9fdcb8', '#d6f3a8'], cards: ['yumoriMini', 'flower', 'tulip', 'sunflower', 'daisy', 'bluebell', 'clover', 'butterfly', 'bee', 'snail', 'mushroomLav', 'treeSakura'] },
  { id: 'night', art: 'starMoon', need: 6, back: ['#6f78c9', '#b39ce8'], cards: ['yumoriMini', 'moon', 'star', 'cloud', 'starMoon', 'starHeart', 'starRainbow', 'sparkle', 'rainbow', 'paperLantern', 'windChime', 'musicNote'] },
  { id: 'cafe', art: 'parfait', need: 10, back: ['#f2b98b', '#ffd9a8'], cards: ['yumoriMini', 'cookie', 'dango', 'pudding', 'onigiri', 'honey', 'peach', 'pancakeStack', 'honeyToast', 'parfait', 'drinkStrawberry', 'drinkMatcha'] },
  { id: 'patisserie', art: 'macaron', need: 14, back: ['#ff9fc4', '#ffe0b8'], cards: ['yumoriMini', 'cupcakeSwirl', 'donutPink', 'macaron', 'strawberryTart', 'eclair', 'croissant', 'rollCake', 'tiramisu', 'lemonTart', 'montBlanc', 'madeleine'] },
  { id: 'friends', art: 'bunny', need: 18, back: ['#8fd0ee', '#c4efc9'], cards: ['yumoriMini', 'bunny', 'fox', 'kitty', 'bear', 'duck', 'frog', 'snail', 'bee', 'butterfly', 'teddy', 'heart'] },
];
export const deckById = (id: string) => DECKS.find((d) => d.id === id) ?? DECKS[0];

/** small seeded random, so the daily challenge is the same for everyone all day */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const dateSeed = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

function shuffleWith<T>(arr: T[], rnd: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** today's challenge: a deck and layout fixed for the whole day */
export function dailyDeckId(d = new Date()) {
  return DECKS[dateSeed(d) % DECKS.length].id;
}

export function makeDeck(pairs: number, deckId = 'sweet', rnd: () => number = Math.random): Card[] {
  const arts = shuffleWith(deckById(deckId).cards, rnd).slice(0, pairs);
  // Yumori always joins the party
  if (!arts.includes('yumoriMini')) arts[0] = 'yumoriMini';
  // one golden pair per game: a little surprise worth a bonus star
  const golden = arts.filter((a) => a !== 'yumoriMini')[Math.floor(rnd() * (pairs - 1))];
  return shuffleWith([...arts, ...arts], rnd).map((art, key) => ({ key, art, matched: false, golden: art === golden }));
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
