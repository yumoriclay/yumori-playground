import { loadJSON, saveJSON } from '../../services/storage';
import type { Progress } from '../../services/progress';
import { RECIPES } from './cafeRecipes';
import type { DessertLook, DishKind, DrinkLook, RiceLook } from './lab/looks';
import { noParty, readParty, type PartySave } from './party/partyData';
import { GUESTS, STARTER_ITEMS, type CafeCounters, type Pace, type ShopCat } from './cafeWorld';

/**
 * Yumori's Little Café keeps its own save (localStorage key `cafe`), separate
 * from the playground progress. Versioned; bad data falls back to defaults.
 */
export const CAFE_VERSION = 1;

export interface RecipeStats { cooked: number; perfect: number; best: number }
export interface GuestStats {
  visits: number;
  happy: number;
  last: number;
  knowsFav: boolean;
  /** tastes the player has found out: '+strawberry' loved, '-coffee' disliked */
  tastes?: string[];
}

export interface DayResult {
  day: number;
  date: number;
  served: number;
  guests: number;
  sales: number;
  tips: number;
  costs: number;
  stars: number;
  maxStars: number;
  rep: number;
  best?: string;
}

export interface OrderLog {
  day: number;
  guest: string;
  recipe: string;
  stars: number;
  coins: number;
  tip: number;
  left?: boolean;
}

/** a dish the player made in the hands-on kitchen and chose to keep */
export interface Creation {
  id: string;
  kind: DishKind;
  /** a named special, if it was one */
  special?: string;
  /** flavour ingredients, in the order they were added (name is built from these) */
  flavors: string[];
  ings: string[];
  quality: number;
  at: number;
  /** the recipe it was cooked for, if it was an order */
  recipe?: string;
  /** cake */
  sponge?: string;
  /** flavours stirred into the batter */
  batter?: string[];
  cream?: string;
  /** 0..1 */
  creamCover?: number;
  swirls?: number;
  side?: number;
  pipes?: { s: number; k: number }[];
  toppings?: { id: string; x: number; y: number; v?: number; a?: number; s?: number; u?: number }[];
  /** marked as a favourite in the recipe book */
  fav?: boolean;
  /** other stations */
  drink?: DrinkLook;
  dessert?: DessertLook;
  rice?: RiceLook;
}

export interface CafeSave {
  version: number;
  coins: number;
  coinsEarned: number;
  /** 0..100 */
  rep: number;
  xp: number;
  day: number;
  pace: Pace;
  recipes: Record<string, RecipeStats>;
  /** recipes unlocked by guests' stories */
  gifts: string[];
  guests: Record<string, GuestStats>;
  owned: string[];
  placed: Partial<Record<ShopCat, string | null>>;
  upgrades: string[];
  story: Record<string, number>;
  achievements: Record<string, number>;
  counters: CafeCounters;
  history: DayResult[];
  log: OrderLog[];
  totals: { sales: number; tips: number; costs: number };
  /** combination key → first time it was made */
  discoveries: Record<string, number>;
  /** saved creations, newest first (max 30) */
  creations: Creation[];
  /** party orders: letters, and an album of the cakes */
  party: PartySave;
}

export const ZERO: CafeCounters = { orders: 0, perfect: 0, tips: 0, left: 0, days: 0, perfectDays: 0, autoCooks: 0, bought: 0 };

export const defaultCafe = (): CafeSave => ({
  version: CAFE_VERSION,
  coins: 30,
  coinsEarned: 30,
  rep: 20,
  xp: 0,
  day: 1,
  pace: 'relaxed',
  recipes: {},
  gifts: [],
  guests: {},
  owned: [...STARTER_ITEMS],
  placed: { wallpaper: 'wpCream', floor: 'flWood', tables: 'tbWood', chairs: 'chWood', counter: 'ctWood', windows: 'wnPlain', outdoor: 'odPink' },
  upgrades: [],
  story: {},
  achievements: {},
  counters: { ...ZERO },
  history: [],
  log: [],
  totals: { sales: 0, tips: 0, costs: 0 },
  discoveries: {},
  creations: [],
  party: noParty(),
});

/** recipe ids of the old café → new ones */
const OLD_RECIPES: Record<string, string> = {
  warmMilk: 'honeyMilk', strawberryMilk: 'strawberryMilk', honeyToast: 'honeyToast', matchaLatte: 'matchaLatte',
  pancakes: 'fluffyPancakes', cocoa: 'hotCocoa', peachSoda: 'peachSoda', shortcake: 'strawberryShortcake', parfait: 'fruitParfait',
};

/** first time: carry over what the player already did in the old café */
export function cafeFromOld(p: Progress): CafeSave {
  const s = defaultCafe();
  const c = p.cafe;
  if (!c || !c.served) return s;
  s.xp = Math.min(c.served * 8, 1400);
  s.coins = 30 + c.cafeStars * 2;
  s.coinsEarned = s.coins;
  s.rep = Math.min(70, 20 + Math.round(c.perfect / 2));
  s.day = 1 + (c.shifts || 0);
  s.counters = { ...ZERO, orders: c.served, perfect: c.perfect, days: c.shifts || 0 };
  c.recipes.forEach((id) => {
    const n = OLD_RECIPES[id];
    if (n) s.recipes[n] = { cooked: 1, perfect: 1, best: 1 };
  });
  // guests the player already met
  const map: Record<string, string> = { yumoriFriend: 'cousin' };
  c.customers.forEach((id) => {
    const g = map[id] ?? id;
    if (GUESTS.some((x) => x.id === g)) s.guests[g] = { visits: 1, happy: 1, last: 0, knowsFav: false };
  });
  // returning players skip the welcome scene's tutorial feel but still see it
  return s;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

export function loadCafe(p: Progress): CafeSave {
  const raw = loadJSON<unknown>('cafe', null);
  if (!isObj(raw)) {
    const s = cafeFromOld(p);
    saveJSON('cafe', s);
    return s;
  }
  const d = defaultCafe();
  const s: CafeSave = {
    ...d,
    ...(raw as Partial<CafeSave>),
    version: CAFE_VERSION,
    coins: Math.max(0, num(raw.coins, d.coins)),
    coinsEarned: Math.max(0, num(raw.coinsEarned, d.coinsEarned)),
    rep: Math.max(0, Math.min(100, num(raw.rep, d.rep))),
    xp: Math.max(0, num(raw.xp, 0)),
    day: Math.max(1, num(raw.day, 1)),
    pace: raw.pace === 'normal' || raw.pace === 'busy' ? raw.pace : 'relaxed',
    recipes: isObj(raw.recipes) ? (raw.recipes as CafeSave['recipes']) : {},
    gifts: Array.isArray(raw.gifts) ? (raw.gifts as string[]) : [],
    guests: isObj(raw.guests) ? (raw.guests as CafeSave['guests']) : {},
    owned: Array.isArray(raw.owned) ? [...new Set([...STARTER_ITEMS, ...(raw.owned as string[])])] : d.owned,
    placed: isObj(raw.placed) ? { ...d.placed, ...(raw.placed as CafeSave['placed']) } : d.placed,
    upgrades: Array.isArray(raw.upgrades) ? (raw.upgrades as string[]) : [],
    story: isObj(raw.story) ? (raw.story as CafeSave['story']) : {},
    achievements: isObj(raw.achievements) ? (raw.achievements as CafeSave['achievements']) : {},
    counters: { ...ZERO, ...(isObj(raw.counters) ? (raw.counters as Partial<CafeCounters>) : {}) },
    history: Array.isArray(raw.history) ? (raw.history as DayResult[]).slice(-14) : [],
    log: Array.isArray(raw.log) ? (raw.log as OrderLog[]).slice(-30) : [],
    totals: { ...d.totals, ...(isObj(raw.totals) ? (raw.totals as CafeSave['totals']) : {}) },
    discoveries: isObj(raw.discoveries) ? (raw.discoveries as CafeSave['discoveries']) : {},
    creations: Array.isArray(raw.creations) ? (raw.creations as Creation[]).filter((c) => isObj(c) && typeof c.kind === 'string' && (c.kind !== 'cake' || Array.isArray(c.toppings))).slice(0, 30) : [],
    party: readParty(raw.party),
  };
  return s;
}

export const saveCafe = (s: CafeSave) => saveJSON('cafe', s);

/** recipes the player can cook right now */
export function unlockedRecipes(s: CafeSave, level: number) {
  return RECIPES.filter((r) => ('level' in r.unlock ? level >= r.unlock.level : s.gifts.includes(r.id)) || s.recipes[r.id] || (r.discover && s.discoveries[`special:${r.discover}`]));
}
