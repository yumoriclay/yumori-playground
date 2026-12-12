import type { GardenItem, WeatherId } from '../../services/progress';
import { CATEGORIES } from './items';

/** One thing Yumori would love to see: a number of one item, or of any item in a category. */
export interface WishNeed {
  kind: 'type' | 'cat';
  key: string;
  n: number;
}

const POOL: WishNeed[] = [
  { kind: 'cat', key: 'flowers', n: 5 },
  { kind: 'cat', key: 'flowers', n: 8 },
  { kind: 'cat', key: 'friends', n: 2 },
  { kind: 'cat', key: 'mushrooms', n: 3 },
  { kind: 'cat', key: 'plants', n: 2 },
  { kind: 'cat', key: 'sky', n: 2 },
  { kind: 'type', key: 'pond', n: 1 },
  { kind: 'type', key: 'treeSakura', n: 2 },
  { kind: 'type', key: 'sunflower', n: 3 },
  { kind: 'type', key: 'tulip', n: 4 },
  { kind: 'type', key: 'bench', n: 1 },
  { kind: 'type', key: 'stoneLantern', n: 2 },
  { kind: 'type', key: 'mushroomHouse', n: 1 },
  { kind: 'type', key: 'butterfly', n: 3 },
  { kind: 'type', key: 'yumoriMini', n: 1 },
  { kind: 'type', key: 'fence', n: 3 },
  { kind: 'type', key: 'rainbow', n: 1 },
];

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hashDay = (day: string) => [...day].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

/** Today's garden wish: three different needs, the same for everyone on the same day. */
export function wishForDay(day: string): WishNeed[] {
  const rand = seeded(hashDay(day) + 4242);
  const picked: WishNeed[] = [];
  const pool = POOL.slice();
  while (picked.length < 3 && pool.length) {
    const need = pool.splice(Math.floor(rand() * pool.length), 1)[0];
    // never ask twice for the same thing (e.g. both "5 flowers" and "8 flowers")
    if (picked.some((p) => p.key === need.key)) continue;
    picked.push(need);
  }
  return picked;
}

export const needIcon = (w: WishNeed) => (w.kind === 'type' ? w.key : CATEGORIES.find((c) => c.id === w.key)!.items[0]);

export function countFor(w: WishNeed, items: GardenItem[]) {
  if (w.kind === 'type') return items.filter((i) => i.type === w.key).length;
  const set = CATEGORIES.find((c) => c.id === w.key)!.items;
  return items.filter((i) => set.includes(i.type)).length;
}

export const wishMet = (wish: WishNeed[], items: GardenItem[]) => wish.every((w) => countFor(w, items) >= w.n);

export const WEATHERS: WeatherId[] = ['clear', 'petals', 'snow', 'fireflies'];
export const WEATHER_ICON: Record<WeatherId, string> = { clear: '☀', petals: '❀', snow: '❄', fireflies: '✦' };
export const FLOWER_TYPES = new Set(CATEGORIES.find((c) => c.id === 'flowers')!.items.concat(['treeSakura', 'bush']));
