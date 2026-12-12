/** Yumori's Little Café — ingredients, recipes, customers and decorations. */

export const INGREDIENTS = ['milk', 'matcha', 'cocoa', 'honey', 'strawberry', 'cream', 'ice', 'peach', 'pancake', 'sponge', 'bread', 'cookie'] as const;
export type Ingredient = (typeof INGREDIENTS)[number];

/** which sound each ingredient makes when added */
export const INGREDIENT_SOUND: Record<Ingredient, 'pour' | 'sizzle' | 'pickup' | 'bubble'> = {
  milk: 'pour', matcha: 'pour', cocoa: 'pour', honey: 'pour', strawberry: 'pickup', cream: 'bubble', ice: 'pickup',
  peach: 'pickup', pancake: 'sizzle', sponge: 'pickup', bread: 'sizzle', cookie: 'pickup',
};

export interface Recipe {
  id: string;
  art: string;
  steps: Ingredient[];
  /** customers served before this recipe appears */
  need: number;
}

export const RECIPES: Recipe[] = [
  { id: 'warmMilk', art: 'drinkHoney', steps: ['milk', 'honey'], need: 0 },
  { id: 'strawberryMilk', art: 'drinkStrawberry', steps: ['milk', 'strawberry', 'ice'], need: 0 },
  { id: 'honeyToast', art: 'honeyToast', steps: ['bread', 'honey', 'cream'], need: 0 },
  { id: 'matchaLatte', art: 'drinkMatcha', steps: ['matcha', 'milk', 'cream'], need: 4 },
  { id: 'pancakes', art: 'pancakeStack', steps: ['pancake', 'honey', 'strawberry'], need: 8 },
  { id: 'cocoa', art: 'drinkCocoa', steps: ['cocoa', 'milk', 'cream'], need: 12 },
  { id: 'peachSoda', art: 'drinkPeach', steps: ['peach', 'ice', 'honey'], need: 18 },
  { id: 'shortcake', art: 'cake', steps: ['sponge', 'cream', 'strawberry', 'cream'], need: 25 },
  { id: 'parfait', art: 'parfait', steps: ['cream', 'strawberry', 'cookie', 'cream'], need: 32 },
];

export const CUSTOMERS: { id: string; art: string; need: number }[] = [
  { id: 'bunny', art: 'bunny', need: 0 },
  { id: 'frog', art: 'frog', need: 0 },
  { id: 'kitty', art: 'kitty', need: 3 },
  { id: 'bee', art: 'bee', need: 6 },
  { id: 'duck', art: 'duck', need: 10 },
  { id: 'bear', art: 'bear', need: 15 },
  { id: 'snail', art: 'snail', need: 22 },
  { id: 'yumoriFriend', art: 'yumoriMini', need: 30 },
];

export const DECOR: { id: string; art: string; need: number }[] = [
  { id: 'vase', art: 'tulip', need: 8 },
  { id: 'lanterns', art: 'paperLantern', need: 20 },
  { id: 'plant', art: 'plantPot', need: 36 },
  { id: 'clock', art: 'clock', need: 55 },
  { id: 'lights', art: 'fairyLights', need: 80 },
];

/** today's special: one unlocked recipe per day (same all day, changes at midnight) */
export function todaysSpecial(served: number, d = new Date()): Recipe {
  const open = RECIPES.filter((r) => served >= r.need);
  const seed = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
  return open[(seed * 7 + 3) % open.length];
}

/** perfect orders in a row that earn a tip */
export const TIP_STREAK = 3;

export type CafeLevel = 'easy' | 'normal' | 'hard';
export const PATIENCE: Record<CafeLevel, number> = { easy: 32, normal: 23, hard: 16 };
export const SHIFT_SIZE = 6;

/** rate one served order: 0..3 hearts */
export function rateOrder(made: Ingredient[], want: Ingredient[], patienceLeft: number) {
  const exact = made.length === want.length && made.every((x, i) => x === want[i]);
  if (exact) return { hearts: patienceLeft > 0.5 ? 3 : 2, exact: true };
  const sameSet = made.length === want.length && [...made].sort().join() === [...want].sort().join();
  if (sameSet) return { hearts: 1, exact: false };
  return { hearts: 0, exact: false };
}
