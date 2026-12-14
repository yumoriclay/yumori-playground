import { activeEvents } from '../../../data/events';
/**
 * Flavour engine for Yumori's kitchen.
 * Every ingredient carries a few flavour tags. Tags that like each other raise
 * the harmony of a dish, tags that clash lower it. Named "special" combos are
 * found by tags and ingredients, so new ingredients join in without rewriting
 * any cooking code. Data only: no React here.
 */

export type Flavor =
  | 'berry' | 'choco' | 'matcha' | 'floral' | 'citrus' | 'honey' | 'caramel' | 'vanilla'
  | 'bean' | 'fruity' | 'dairy' | 'coffee' | 'fizzy' | 'savory' | 'fresh' | 'chewy';

/** flavour tags of each ingredient (base ingredients like flour have none) */
export const FLAVORS: Record<string, Flavor[]> = {
  strawberry: ['berry', 'fruity'],
  blueberry: ['berry', 'fruity'],
  cherry: ['berry', 'fruity'],
  chocolate: ['choco'],
  cocoa: ['choco'],
  matcha: ['matcha'],
  tea: ['matcha'],
  sakura: ['floral'],
  yuzu: ['citrus', 'fresh'],
  honey: ['honey'],
  caramel: ['caramel'],
  vanilla: ['vanilla'],
  custard: ['vanilla', 'dairy'],
  redBean: ['bean'],
  banana: ['fruity'],
  peach: ['fruity', 'floral'],
  melon: ['fruity', 'fresh'],
  milk: ['dairy'],
  cream: ['dairy'],
  cheese: ['dairy'],
  coffee: ['coffee'],
  soda: ['fizzy', 'fresh'],
  mint: ['fresh'],
  tapioca: ['chewy'],
  salmon: ['savory'],
  ketchup: ['savory'],
  mushroom: ['savory'],
  nori: ['savory'],
  egg: ['savory'],
};

/** pairs that taste lovely together (order does not matter) */
const GOOD: [Flavor, Flavor][] = [
  ['berry', 'choco'], ['berry', 'matcha'], ['berry', 'vanilla'], ['berry', 'dairy'], ['berry', 'floral'], ['berry', 'honey'],
  ['choco', 'fruity'], ['choco', 'caramel'], ['choco', 'vanilla'], ['choco', 'dairy'], ['choco', 'coffee'], ['choco', 'fresh'],
  ['matcha', 'bean'], ['matcha', 'vanilla'], ['matcha', 'dairy'], ['matcha', 'honey'], ['matcha', 'chewy'],
  ['floral', 'citrus'], ['floral', 'fizzy'], ['floral', 'fruity'], ['floral', 'dairy'],
  ['citrus', 'honey'], ['citrus', 'fizzy'], ['citrus', 'fresh'],
  ['honey', 'dairy'], ['honey', 'fruity'], ['honey', 'vanilla'],
  ['caramel', 'fruity'], ['caramel', 'vanilla'], ['caramel', 'coffee'], ['caramel', 'dairy'],
  ['bean', 'dairy'], ['bean', 'chewy'], ['fruity', 'dairy'], ['fruity', 'fizzy'],
  ['coffee', 'dairy'], ['coffee', 'vanilla'], ['dairy', 'chewy'], ['fresh', 'fizzy'],
];

/** pairs that fight a little */
const CLASH: [Flavor, Flavor][] = [
  ['savory', 'berry'], ['savory', 'choco'], ['savory', 'caramel'], ['savory', 'floral'], ['savory', 'vanilla'],
  ['savory', 'honey'], ['savory', 'fizzy'], ['savory', 'chewy'], ['savory', 'matcha'],
  ['citrus', 'dairy'], ['coffee', 'citrus'], ['coffee', 'floral'], ['bean', 'citrus'], ['fizzy', 'dairy'],
];

const key = (a: Flavor, b: Flavor) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const GOOD_SET = new Set(GOOD.map(([a, b]) => key(a, b)));
const CLASH_SET = new Set(CLASH.map(([a, b]) => key(a, b)));

export const tagsOf = (ings: string[]) => [...new Set(ings.flatMap((i) => FLAVORS[i] ?? []))];

/** the ingredients that give a dish its taste (in the order they were added) */
export const flavorIngs = (ings: string[]) => [...new Set(ings.filter((i) => FLAVORS[i] && !['milk', 'cream'].includes(i)))];

export interface Harmony {
  /** 0..1 how well the flavours go together */
  score: number;
  good: [Flavor, Flavor][];
  clash: [Flavor, Flavor][];
  tags: Flavor[];
}

export function harmony(ings: string[]): Harmony {
  const tags = tagsOf(ings);
  const good: [Flavor, Flavor][] = [];
  const clash: [Flavor, Flavor][] = [];
  for (let i = 0; i < tags.length; i++) {
    for (let j = i + 1; j < tags.length; j++) {
      const k = key(tags[i], tags[j]);
      if (GOOD_SET.has(k)) good.push([tags[i], tags[j]]);
      else if (CLASH_SET.has(k)) clash.push([tags[i], tags[j]]);
    }
  }
  // one clear flavour is already nice; good pairs make it lovely; too many tags get muddled
  let score = tags.length <= 1 ? 0.8 : 0.68;
  score += Math.min(3, good.length) * 0.1;
  score -= clash.length * 0.2;
  if (tags.length > 5) score -= (tags.length - 5) * 0.08;
  return { score: Math.max(0.15, Math.min(1, score)), good, clash, tags };
}

/** named discoveries: found when a dish of this kind holds all the listed ingredients */
export interface Special {
  id: string;
  kind: 'cake' | 'drink' | 'dessert' | 'pancake' | 'japanese';
  needs: string[];
  /** extra coin multiplier for a discovered special */
  bonus: number;
  /** seasonal: can only be discovered while this event is on */
  event?: string;
}

export const SPECIALS: Special[] = [
  { id: 'berryChocoCake', kind: 'cake', needs: ['strawberry', 'chocolate'], bonus: 1.25 },
  { id: 'chocoBananaCake', kind: 'cake', needs: ['cocoa', 'banana'], bonus: 1.25 },
  { id: 'matchaBeanCake', kind: 'cake', needs: ['matcha', 'redBean'], bonus: 1.3 },
  { id: 'sakuraCloudCake', kind: 'cake', needs: ['sakura', 'strawberry'], bonus: 1.25 },
  { id: 'honeyYuzuCake', kind: 'cake', needs: ['yuzu', 'honey'], bonus: 1.25 },
  { id: 'forestCake', kind: 'cake', needs: ['cocoa', 'cherry'], bonus: 1.3 },
  { id: 'matchaBerryCake', kind: 'cake', needs: ['matcha', 'strawberry'], bonus: 1.25 },
  { id: 'caramelBananaCake', kind: 'cake', needs: ['caramel', 'banana'], bonus: 1.25 },
  { id: 'berryMatchaLatte', kind: 'drink', needs: ['matcha', 'strawberry', 'milk'], bonus: 1.3 },
  { id: 'chocoCloud', kind: 'drink', needs: ['chocolate', 'milk', 'cream'], bonus: 1.25 },
  { id: 'sakuraFizz', kind: 'drink', needs: ['sakura', 'soda', 'ice'], bonus: 1.25 },
  { id: 'berryBoba', kind: 'drink', needs: ['strawberry', 'milk', 'tapioca'], bonus: 1.3 },
  { id: 'matchaFloat', kind: 'drink', needs: ['matcha', 'vanilla', 'cream'], bonus: 1.3 },
  { id: 'caramelCoffee', kind: 'drink', needs: ['coffee', 'caramel', 'milk'], bonus: 1.25 },
  { id: 'yuzuHoneySoda', kind: 'drink', needs: ['yuzu', 'honey', 'soda'], bonus: 1.25 },
  { id: 'honeyBerryStack', kind: 'pancake', needs: ['honey', 'strawberry'], bonus: 1.2 },
  { id: 'matchaChocoStack', kind: 'pancake', needs: ['matcha', 'chocolate'], bonus: 1.25 },
  { id: 'bananaCaramelStack', kind: 'pancake', needs: ['banana', 'caramel'], bonus: 1.25 },
  { id: 'rainbowParfait', kind: 'dessert', needs: ['strawberry', 'blueberry', 'banana'], bonus: 1.25 },
  { id: 'matchaBeanParfait', kind: 'dessert', needs: ['matcha', 'redBean', 'cream'], bonus: 1.3 },
  { id: 'chocoCherrySundae', kind: 'dessert', needs: ['chocolate', 'cherry', 'cream'], bonus: 1.25 },
  { id: 'snowflakeCocoa', kind: 'drink', needs: ['cocoa', 'cream', 'mint'], bonus: 1.35, event: 'winter' },
  { id: 'iftarHoneyMilk', kind: 'drink', needs: ['honey', 'milk', 'vanilla'], bonus: 1.35, event: 'ramadan' },
  { id: 'hanamiParfait', kind: 'dessert', needs: ['sakura', 'strawberry', 'cream'], bonus: 1.35, event: 'hanami' },
  { id: 'redWhiteCake', kind: 'cake', needs: ['strawberry', 'vanilla'], bonus: 1.35, event: 'merdeka' },
  { id: 'teriyakiOnigiri', kind: 'japanese', needs: ['salmon', 'mushroom'], bonus: 1.2 },
  { id: 'creamySalmonOnigiri', kind: 'japanese', needs: ['salmon', 'cheese'], bonus: 1.2 },
  { id: 'sunnyForestOnigiri', kind: 'japanese', needs: ['egg', 'mushroom'], bonus: 1.2 },
];

export function findSpecial(kind: Special['kind'], ings: string[], now = new Date()): Special | undefined {
  const have = new Set(ings);
  const on = new Set(activeEvents(now).map((e) => e.def.id));
  // the special that uses the most of what was added wins; a seasonal one wins a tie
  return SPECIALS.filter((s) => s.kind === kind && (!s.event || on.has(s.event)) && s.needs.every((n) => have.has(n)))
    .sort((a, b) => b.needs.length - a.needs.length || (b.event ? 1 : 0) - (a.event ? 1 : 0))[0];
}

/** a stable id for any combination, so even unnamed experiments are remembered */
export const comboKey = (kind: string, ings: string[]) => `${kind}:${[...new Set(flavorIngs(ings))].sort().join('+') || 'plain'}`;

/** the most noticeable flavour of a dish (for guests' tastes) */
export function mainFlavor(ings: string[]): Flavor | null {
  const count = new Map<Flavor, number>();
  for (const i of ings) for (const f of FLAVORS[i] ?? []) if (f !== 'dairy') count.set(f, (count.get(f) ?? 0) + 1);
  let best: Flavor | null = null;
  let n = 0;
  for (const [f, c] of count) if (c > n) { best = f; n = c; }
  return best;
}

/** 0..1 quality → label */
export type QualityLabel = 'perfect' | 'excellent' | 'good' | 'needsWork';
export const qualityLabel = (q: number): QualityLabel => (q >= 0.92 ? 'perfect' : q >= 0.8 ? 'excellent' : q >= 0.6 ? 'good' : 'needsWork');
