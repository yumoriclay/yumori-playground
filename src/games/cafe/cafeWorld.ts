/** Yumori's Little Café — guests, shop items, upgrades, story and achievements. */
import { RECIPES, type DishKind } from './cafeRecipes';

export interface Guest {
  id: string;
  art: string;
  /** café level when this guest starts visiting */
  level: number;
  favFood: string;
  favDrink: string;
  likes: DishKind;
  /** flavours that delight this guest */
  loves: string[];
  /** flavours this guest would rather not have */
  dislikes: string[];
  /** patience multiplier */
  patience: number;
  /** rare guests only come now and then */
  rare?: boolean;
  /** story scenes play on these visit numbers */
  story: number[];
}

export const GUESTS: Guest[] = [
  { id: 'bunny', art: 'bunny', level: 1, favFood: 'strawberryShortcake', favDrink: 'strawberryMilk', likes: 'bake', patience: 1, loves: ['strawberry', 'sakura'], dislikes: ['coffee'], story: [1, 3, 6] },
  { id: 'bear', art: 'bear', level: 1, favFood: 'honeyToast', favDrink: 'honeyMilk', likes: 'bake', patience: 1.2, loves: ['honey', 'banana'], dislikes: ['yuzu'], story: [1, 4, 8] },
  { id: 'kitty', art: 'kitty', level: 1, favFood: 'onigiri', favDrink: 'matchaLatte', likes: 'japanese', patience: 0.9, loves: ['matcha', 'salmon'], dislikes: ['soda'], story: [1, 4, 8] },
  { id: 'fox', art: 'fox', level: 1, favFood: 'taiyaki', favDrink: 'yuzuTea', likes: 'japanese', patience: 0.95, loves: ['yuzu', 'redBean'], dislikes: ['chocolate'], story: [1, 3, 6] },
  { id: 'frog', art: 'frog', level: 2, favFood: 'fruitParfait', favDrink: 'melonSoda', likes: 'drink', patience: 1, loves: ['melon', 'mint'], dislikes: ['cocoa'], story: [1] },
  { id: 'bee', art: 'bee', level: 3, favFood: 'fluffyPancakes', favDrink: 'yuzuTea', likes: 'bake', patience: 0.8, loves: ['honey', 'peach'], dislikes: ['mint'], story: [1] },
  { id: 'duck', art: 'duck', level: 4, favFood: 'custardPudding', favDrink: 'sakuraSoda', likes: 'dessert', patience: 1, loves: ['caramel', 'sakura'], dislikes: ['matcha'], story: [1] },
  { id: 'snail', art: 'snail', level: 5, favFood: 'japaneseCheesecake', favDrink: 'hotCocoa', likes: 'dessert', patience: 1.7, loves: ['chocolate', 'cocoa'], dislikes: ['soda'], rare: true, story: [1] },
  { id: 'cousin', art: 'yumoriMini', level: 7, favFood: 'strawberryDaifuku', favDrink: 'sakuraSoda', likes: 'japanese', patience: 1.2, loves: ['sakura', 'strawberry'], dislikes: ['coffee'], rare: true, story: [1] },
];
export const guestById = (id: string) => GUESTS.find((g) => g.id === id);

/** decoration categories; each shows one chosen item in the café */
export type ShopCat =
  | 'wallpaper' | 'floor' | 'tables' | 'chairs' | 'counter' | 'lighting' | 'plants' | 'flowers'
  | 'windows' | 'shelves' | 'decorations' | 'outdoor' | 'seasonal';
export const SHOP_CATS: ShopCat[] = ['wallpaper', 'floor', 'tables', 'chairs', 'counter', 'lighting', 'plants', 'flowers', 'windows', 'shelves', 'decorations', 'outdoor', 'seasonal'];

export interface ShopItem {
  id: string;
  cat: ShopCat;
  price: number;
  level: number;
  /** illustration for shop tiles (item art) or a swatch colour */
  art?: string;
  swatch?: string[];
  /** seasonal items: only sold while this event is on */
  event?: string;
  /** needs this upgrade first */
  needs?: string;
}

export const SHOP: ShopItem[] = [
  { id: 'wpCream', cat: 'wallpaper', price: 0, level: 1, swatch: ['#fff3e0', '#ffe8d6'] },
  { id: 'wpPink', cat: 'wallpaper', price: 40, level: 1, swatch: ['#ffe3ec', '#ffd0e0'] },
  { id: 'wpMint', cat: 'wallpaper', price: 60, level: 2, swatch: ['#e3f8ee', '#c9efdc'] },
  { id: 'wpLavender', cat: 'wallpaper', price: 90, level: 3, swatch: ['#efe6ff', '#ddd0fa'] },
  { id: 'wpSakura', cat: 'wallpaper', price: 150, level: 5, swatch: ['#ffeaf2', '#ffc2d6'] },
  { id: 'wpStarry', cat: 'wallpaper', price: 200, level: 7, swatch: ['#d9d6ff', '#a9a4ea'] },

  { id: 'flWood', cat: 'floor', price: 0, level: 1, swatch: ['#f3c98b', '#e9b26b'] },
  { id: 'flChecker', cat: 'floor', price: 50, level: 1, swatch: ['#fff7ee', '#ffc2d6'] },
  { id: 'flTerracotta', cat: 'floor', price: 80, level: 2, swatch: ['#f7b79a', '#e9987a'] },
  { id: 'flTile', cat: 'floor', price: 120, level: 4, swatch: ['#dff4ff', '#c4e6f7'] },

  { id: 'tbWood', cat: 'tables', price: 0, level: 1, swatch: ['#e3a96a', '#c98b4f'] },
  { id: 'tbPink', cat: 'tables', price: 60, level: 1, swatch: ['#ffc2d6', '#ff9fbd'] },
  { id: 'tbMarble', cat: 'tables', price: 100, level: 3, swatch: ['#ffffff', '#e8e2f0'] },
  { id: 'tbMushroom', cat: 'tables', price: 160, level: 5, swatch: ['#ff8fb1', '#fff3e0'] },

  { id: 'chWood', cat: 'chairs', price: 0, level: 1, swatch: ['#d99a5e', '#b97a42'] },
  { id: 'chPink', cat: 'chairs', price: 40, level: 1, swatch: ['#ffb3c8', '#ff8fb1'] },
  { id: 'chMint', cat: 'chairs', price: 70, level: 3, swatch: ['#a8ecc8', '#7fd8a8'] },
  { id: 'chMushroom', cat: 'chairs', price: 120, level: 5, swatch: ['#ff8fb1', '#fff3e0'] },

  { id: 'ctWood', cat: 'counter', price: 0, level: 1, swatch: ['#f6d39c', '#e9b26b'] },
  { id: 'ctPastel', cat: 'counter', price: 80, level: 2, swatch: ['#ffd9e6', '#f7b6cc'] },
  { id: 'ctMarble', cat: 'counter', price: 150, level: 4, swatch: ['#ffffff', '#ddd6ea'] },

  { id: 'lgLantern', cat: 'lighting', price: 50, level: 1, art: 'paperLantern' },
  { id: 'lgLamp', cat: 'lighting', price: 70, level: 2, art: 'lamp' },
  { id: 'lgFairy', cat: 'lighting', price: 90, level: 3, art: 'fairyLights' },

  { id: 'plPot', cat: 'plants', price: 40, level: 1, art: 'plantPot' },
  { id: 'plCactus', cat: 'plants', price: 30, level: 1, art: 'cactus' },
  { id: 'plBush', cat: 'plants', price: 60, level: 2, art: 'bush' },
  { id: 'plSakura', cat: 'plants', price: 140, level: 5, art: 'treeSakura' },

  { id: 'fwTulip', cat: 'flowers', price: 25, level: 1, art: 'tulip' },
  { id: 'fwDaisy', cat: 'flowers', price: 30, level: 1, art: 'daisy' },
  { id: 'fwSunflower', cat: 'flowers', price: 35, level: 2, art: 'sunflower' },
  { id: 'fwBluebell', cat: 'flowers', price: 40, level: 3, art: 'bluebell' },

  { id: 'wnPlain', cat: 'windows', price: 0, level: 1, art: 'window' },
  { id: 'wnRound', cat: 'windows', price: 60, level: 2, swatch: ['#cdeeff', '#ffffff'] },
  { id: 'wnFlower', cat: 'windows', price: 90, level: 3, swatch: ['#cdeeff', '#ffc2d6'] },

  { id: 'shSmall', cat: 'shelves', price: 50, level: 1, art: 'shelf' },
  { id: 'shBooks', cat: 'shelves', price: 80, level: 3, art: 'bookshelf' },

  { id: 'dcClock', cat: 'decorations', price: 45, level: 1, art: 'clock' },
  { id: 'dcFrame', cat: 'decorations', price: 30, level: 1, art: 'frame' },
  { id: 'dcGarland', cat: 'decorations', price: 50, level: 2, art: 'garland' },
  { id: 'dcTeddy', cat: 'decorations', price: 60, level: 2, art: 'teddy' },
  { id: 'dcStarJar', cat: 'decorations', price: 70, level: 3, art: 'starJar' },
  { id: 'dcPlush', cat: 'decorations', price: 100, level: 4, art: 'yumoriMini' },

  { id: 'odPink', cat: 'outdoor', price: 0, level: 1, swatch: ['#ffb3c8', '#ffffff'] },
  { id: 'odMint', cat: 'outdoor', price: 60, level: 2, swatch: ['#a8ecc8', '#ffffff'] },
  { id: 'odLantern', cat: 'outdoor', price: 70, level: 3, art: 'stoneLantern' },
  { id: 'odTerrace', cat: 'outdoor', price: 0, level: 6, art: 'bench', needs: 'terrace' },

  { id: 'ssSnow', cat: 'seasonal', price: 30, level: 1, art: 'snowflake', event: 'winter' },
  { id: 'ssRamadan', cat: 'seasonal', price: 30, level: 1, art: 'lanternGlow', event: 'ramadan' },
  { id: 'ssHanami', cat: 'seasonal', price: 30, level: 1, art: 'treeSakura', event: 'hanami' },
  { id: 'ssMerdeka', cat: 'seasonal', price: 30, level: 1, art: 'flagRedWhite', event: 'merdeka' },
];
export const shopItem = (id: string) => SHOP.find((s) => s.id === id);
export const STARTER_ITEMS = SHOP.filter((s) => s.price === 0 && !s.needs).map((s) => s.id);

/** kitchen equipment: bought with coins, makes the café a little easier or richer */
export interface Upgrade {
  id: string;
  price: number;
  level: number;
  art: string;
}
export const UPGRADES: Upgrade[] = [
  { id: 'oven', price: 120, level: 2, art: 'fireplace' },
  { id: 'mixer', price: 100, level: 2, art: 'bowl' },
  { id: 'seats', price: 150, level: 3, art: 'armchair' },
  { id: 'tipJar', price: 140, level: 4, art: 'starJar' },
  { id: 'menuBoard', price: 90, level: 3, art: 'mapScroll' },
  { id: 'terrace', price: 300, level: 6, art: 'bench' },
];

/** café story chapters (short scenes) */
export const CHAPTERS = ['opening', 'firstGuests', 'recipeCard', 'firstDecor', 'rareVisitor', 'terrace', 'seasonal', 'starCafe'] as const;
export type ChapterId = (typeof CHAPTERS)[number];

export interface CafeCounters {
  orders: number;
  perfect: number;
  tips: number;
  left: number;
  days: number;
  perfectDays: number;
  autoCooks: number;
  bought: number;
}

export interface CafeAchievement {
  id: string;
  art: string;
  goal: number;
  coins: number;
  value: (c: { counters: CafeCounters; recipes: number; guests: number; maxVisits: number; earned: number; owned: number; level: number; mastered: number; parties: number }) => number;
}

export const CAFE_ACHIEVEMENTS: CafeAchievement[] = [
  { id: 'firstOrder', art: 'teacup', goal: 1, coins: 10, value: (c) => c.counters.orders },
  { id: 'served25', art: 'chefHat', goal: 25, coins: 30, value: (c) => c.counters.orders },
  { id: 'served100', art: 'chefHat', goal: 100, coins: 80, value: (c) => c.counters.orders },
  { id: 'perfect10', art: 'star', goal: 10, coins: 30, value: (c) => c.counters.perfect },
  { id: 'perfectDay', art: 'starHeart', goal: 1, coins: 40, value: (c) => c.counters.perfectDays },
  { id: 'recipes10', art: 'memoryBook', goal: 10, coins: 40, value: (c) => c.recipes },
  { id: 'recipesAll', art: 'crown', goal: RECIPES.length, coins: 150, value: (c) => c.recipes },
  { id: 'signature', art: 'ribbon', goal: 1, coins: 40, value: (c) => c.mastered },
  { id: 'friends4', art: 'heart', goal: 4, coins: 30, value: (c) => c.guests },
  { id: 'regular', art: 'heart', goal: 10, coins: 50, value: (c) => c.maxVisits },
  { id: 'tips20', art: 'honey', goal: 20, coins: 40, value: (c) => c.counters.tips },
  { id: 'coins1000', art: 'starJar', goal: 1000, coins: 100, value: (c) => c.earned },
  { id: 'decor10', art: 'paperLantern', goal: 10, coins: 50, value: (c) => c.owned },
  { id: 'level5', art: 'sparkle', goal: 5, coins: 50, value: (c) => c.level },
  { id: 'party1', art: 'cupcake', goal: 1, coins: 20, value: (c) => c.parties },
  { id: 'party12', art: 'balloon', goal: 12, coins: 120, value: (c) => c.parties },
];

/** café levels: xp needed for the next level */
export const xpForNext = (l: number) => 40 + (l - 1) * 30;
export function levelFromXp(xp: number) {
  let level = 1;
  let left = Math.max(0, xp);
  while (left >= xpForNext(level) && level < 20) {
    left -= xpForNext(level);
    level++;
  }
  return { level, into: left, need: xpForNext(level) };
}
export function xpAtLevel(l: number) {
  let xp = 0;
  for (let i = 1; i < l; i++) xp += xpForNext(i);
  return xp;
}

/** how many guests come in one day */
export const guestsPerDay = (level: number, terrace: boolean) => Math.min(9, 5 + Math.floor(level / 2)) + (terrace ? 1 : 0);

export type Pace = 'relaxed' | 'normal' | 'busy';
/** patience seconds per cooking step, and the coin bonus */
export const PACE: Record<Pace, { perStep: number; base: number; coins: number }> = {
  relaxed: { perStep: 30, base: 40, coins: 1 },
  normal: { perStep: 16, base: 22, coins: 1.15 },
  busy: { perStep: 11, base: 14, coins: 1.35 },
};
