/**
 * Yumori's Little Café — recipes and ingredients.
 * Every recipe is a short list of cooking steps; each step type is its own
 * little mechanic (see cook/). Data only: no React here.
 */

export type DishKind = 'bake' | 'drink' | 'japanese' | 'dessert';
export const DISH_KINDS: DishKind[] = ['bake', 'drink', 'japanese', 'dessert'];

/** what the cooking stage draws */
export type Vessel = 'bowl' | 'mold' | 'fishMold' | 'oven' | 'griddle' | 'pot' | 'cup' | 'glass' | 'plate' | 'board' | 'riceBowl';

/** ingredient look: an existing illustration, or a simple generated shape */
export interface IngredientDef {
  art?: string;
  shape?: 'sack' | 'jar' | 'bottle' | 'fruit' | 'berry' | 'leaf' | 'egg' | 'block' | 'bean' | 'sheet' | 'drop' | 'flower';
  color: string;
  color2?: string;
  /** colour this ingredient gives a liquid / batter */
  tint?: string;
}

export const ING: Record<string, IngredientDef> = {
  flour: { shape: 'sack', color: '#fff6e6', color2: '#f3d9a8', tint: '#fff3dc' },
  sugar: { shape: 'sack', color: '#ffffff', color2: '#ffd2e1', tint: '#fffaf2' },
  egg: { shape: 'egg', color: '#fff8ec', color2: '#ffd36b', tint: '#ffe9a6' },
  butter: { shape: 'block', color: '#ffe9a0', color2: '#f7d36c', tint: '#ffefb5' },
  milk: { art: 'milk', color: '#ffffff', tint: '#fbf8ff' },
  cream: { art: 'cream', color: '#ffffff', tint: '#fffdf8' },
  strawberry: { art: 'strawberry', color: '#ff7f9e', tint: '#ffb3c8' },
  blueberry: { shape: 'berry', color: '#8a9cf0', color2: '#6e7fd8', tint: '#c3c9f7' },
  chocolate: { shape: 'block', color: '#a8715a', color2: '#8a5642', tint: '#c49077' },
  matcha: { art: 'matcha', color: '#a6d98c', tint: '#bfe6a8' },
  tea: { shape: 'leaf', color: '#b5d99c', color2: '#86b96a', tint: '#e8c68a' },
  yuzu: { shape: 'fruit', color: '#ffe066', color2: '#ffcf3a', tint: '#fff0a6' },
  sakura: { shape: 'flower', color: '#ffc2d6', color2: '#ff9fbd', tint: '#ffd3e2' },
  melon: { shape: 'fruit', color: '#a8ecb0', color2: '#7fd88f', tint: '#a9f0b4' },
  honey: { art: 'honey', color: '#ffcf5a', tint: '#ffe08a' },
  rice: { shape: 'sack', color: '#ffffff', color2: '#d9e8f7', tint: '#ffffff' },
  nori: { shape: 'sheet', color: '#4f6b52', color2: '#3b543e' },
  salmon: { shape: 'block', color: '#ffb08f', color2: '#ff9370' },
  ketchup: { shape: 'bottle', color: '#ff6f6f', color2: '#e95656', tint: '#ff8b80' },
  mushroom: { art: 'mushroom', color: '#ffc2d6' },
  redBean: { shape: 'bean', color: '#a5586a', color2: '#7f3f50', tint: '#b8697a' },
  custard: { shape: 'jar', color: '#ffe9a6', color2: '#ffd36b', tint: '#ffe6a0' },
  caramel: { shape: 'drop', color: '#d99a52', color2: '#b97733', tint: '#e6b37a' },
  ice: { art: 'ice', color: '#d9f1ff' },
  soda: { shape: 'bottle', color: '#c9ecff', color2: '#8fd3f7', tint: '#d6f2ff' },
  water: { shape: 'drop', color: '#cdeeff', color2: '#9fd8f7', tint: '#f3e3c4' },
  cheese: { shape: 'block', color: '#fff0a8', color2: '#ffdc6a', tint: '#fff6cf' },
  bread: { art: 'bread', color: '#f3c98b' },
  peach: { art: 'peach', color: '#ffc9a8', tint: '#ffd8c0' },
  cocoa: { art: 'cocoa', color: '#b07a60', tint: '#c99a80' },
  cherry: { shape: 'berry', color: '#ff5f7f', color2: '#e04866' },
  mochiFlour: { shape: 'sack', color: '#ffeef4', color2: '#ffc2d6', tint: '#fff3f7' },
  vanilla: { shape: 'bottle', color: '#fff1c9', color2: '#e8c98a', tint: '#fff6dc' },
  banana: { shape: 'fruit', color: '#ffe680', color2: '#f5cf45', tint: '#fff2b0' },
  coffee: { shape: 'bean', color: '#8a5a44', color2: '#6b4130', tint: '#b98a6a' },
  tapioca: { shape: 'bean', color: '#5a4446', color2: '#3f2f31' },
  sprinkles: { shape: 'jar', color: '#ffd1e3', color2: '#9fd8f7' },
  mint: { shape: 'leaf', color: '#9fe3c0', color2: '#6cc79a' },
};

export type Step =
  /** add the ingredients in the right order (decoys are offered too) */
  | { t: 'pick'; items: string[]; vessel: Vessel }
  /** stir in circles at a gentle pace */
  | { t: 'mix'; turns: number; vessel: Vessel; label?: 'mix' | 'whisk' | 'swirl' | 'mash' | 'fry' }
  /** hold to pour up to the line */
  | { t: 'pour'; what: string; target: number; vessel: Vessel }
  /** take it out when it is golden */
  | { t: 'heat'; vessel: 'oven' | 'griddle' | 'pot'; speed?: number }
  /** tap quickly a few times (ice cubes, scoops of rice, chopping) */
  | { t: 'tap'; what: string; count: number; vessel: Vessel; label: 'ice' | 'scoop' | 'chop' }
  /** squish in time with the pulse (shaping rice, dough) */
  | { t: 'shape'; presses: number; vessel: Vessel }
  /** swipe across to wrap / fold / sandwich */
  | { t: 'wrap'; vessel: Vessel; label: 'nori' | 'fold' | 'sandwich' | 'wrap' }
  /** decorate: tap the glowing spots */
  | { t: 'top'; items: string[]; spots: number; vessel: Vessel };

export type Unlock = { level: number } | { guest: string; visits: number };

export interface CafeRecipe {
  id: string;
  art: string;
  kind: DishKind;
  /** coins for a perfect plate (before tips) */
  price: number;
  /** 1..3 */
  difficulty: number;
  unlock: Unlock;
  steps: Step[];
  /** made by hand on a full station instead of the step list */
  bench?: 'cake' | 'drink' | 'dessert' | 'japanese';
  /** dessert station: what it is built on */
  base?: 'pancake' | 'parfait' | 'pudding';
  /** flavours the guest expects to find in it */
  wants?: string[];
  /** also unlocked early by discovering this special in the test kitchen */
  discover?: string;
}

export const RECIPES: CafeRecipe[] = [
  // — café level 1: the opening menu —
  { id: 'strawberryMilk', art: 'drinkStrawberry', kind: 'drink', price: 8, difficulty: 1, unlock: { level: 1 }, bench: 'drink', wants: ['strawberry', 'milk'], steps: [
    { t: 'pick', items: ['strawberry'], vessel: 'cup' },
    { t: 'mix', turns: 2, vessel: 'cup', label: 'mash' },
    { t: 'pour', what: 'milk', target: 0.8, vessel: 'cup' },
    { t: 'tap', what: 'ice', count: 2, vessel: 'cup', label: 'ice' },
  ] },
  { id: 'onigiri', art: 'onigiri', kind: 'japanese', price: 9, difficulty: 1, unlock: { level: 1 }, bench: 'japanese', wants: ['salmon'], steps: [
    { t: 'tap', what: 'rice', count: 3, vessel: 'riceBowl', label: 'scoop' },
    { t: 'pick', items: ['salmon'], vessel: 'board' },
    { t: 'shape', presses: 3, vessel: 'board' },
    { t: 'wrap', vessel: 'board', label: 'nori' },
  ] },
  { id: 'honeyToast', art: 'honeyToast', kind: 'bake', price: 9, difficulty: 1, unlock: { level: 1 }, steps: [
    { t: 'pick', items: ['bread', 'butter'], vessel: 'griddle' },
    { t: 'heat', vessel: 'griddle' },
    { t: 'pour', what: 'honey', target: 0.55, vessel: 'plate' },
    { t: 'top', items: ['cream'], spots: 2, vessel: 'plate' },
  ] },
  { id: 'fluffyPancakes', art: 'pancakeStack', kind: 'bake', price: 14, difficulty: 2, unlock: { level: 1 }, bench: 'dessert', base: 'pancake', wants: ['honey'], steps: [
    { t: 'pick', items: ['flour', 'egg', 'milk'], vessel: 'bowl' },
    { t: 'mix', turns: 3, vessel: 'bowl', label: 'whisk' },
    { t: 'pour', what: 'batter', target: 0.5, vessel: 'griddle' },
    { t: 'heat', vessel: 'griddle' },
    { t: 'top', items: ['honey', 'strawberry'], spots: 3, vessel: 'plate' },
  ] },
  { id: 'honeyMilk', art: 'drinkHoney', kind: 'drink', price: 7, difficulty: 1, unlock: { level: 1 }, bench: 'drink', wants: ['honey', 'milk'], steps: [
    { t: 'pour', what: 'milk', target: 0.75, vessel: 'cup' },
    { t: 'pick', items: ['honey'], vessel: 'cup' },
    { t: 'mix', turns: 2, vessel: 'cup', label: 'mix' },
  ] },
  // — level 2 —
  { id: 'matchaLatte', art: 'drinkMatcha', kind: 'drink', price: 11, difficulty: 1, unlock: { level: 2 }, bench: 'drink', wants: ['matcha', 'milk'], steps: [
    { t: 'pick', items: ['matcha'], vessel: 'cup' },
    { t: 'mix', turns: 2, vessel: 'cup', label: 'whisk' },
    { t: 'pour', what: 'milk', target: 0.85, vessel: 'cup' },
    { t: 'top', items: ['cream'], spots: 1, vessel: 'cup' },
  ] },
  { id: 'strawberryShortcake', art: 'cake', kind: 'bake', price: 18, difficulty: 2, unlock: { level: 2 }, bench: 'cake', wants: ['strawberry'], steps: [
    { t: 'pick', items: ['flour', 'egg', 'sugar'], vessel: 'bowl' },
    { t: 'mix', turns: 3, vessel: 'bowl', label: 'mix' },
    { t: 'pour', what: 'batter', target: 0.7, vessel: 'mold' },
    { t: 'heat', vessel: 'oven' },
    { t: 'top', items: ['cream', 'strawberry'], spots: 5, vessel: 'plate' },
  ] },
  { id: 'custardPudding', art: 'pudding', kind: 'dessert', price: 11, difficulty: 1, unlock: { level: 2 }, bench: 'dessert', base: 'pudding', wants: ['caramel'], steps: [
    { t: 'pick', items: ['egg', 'milk', 'sugar'], vessel: 'bowl' },
    { t: 'mix', turns: 2, vessel: 'bowl', label: 'whisk' },
    { t: 'pour', what: 'custard', target: 0.8, vessel: 'glass' },
    { t: 'heat', vessel: 'pot', speed: 0.85 },
    { t: 'top', items: ['caramel'], spots: 1, vessel: 'plate' },
  ] },
  { id: 'chocolateCookies', art: 'cookie', kind: 'bake', price: 10, difficulty: 1, unlock: { level: 2 }, steps: [
    { t: 'pick', items: ['flour', 'butter', 'chocolate'], vessel: 'bowl' },
    { t: 'mix', turns: 3, vessel: 'bowl', label: 'mix' },
    { t: 'shape', presses: 3, vessel: 'board' },
    { t: 'heat', vessel: 'oven' },
  ] },
  { id: 'hotCocoa', art: 'drinkCocoa', kind: 'drink', price: 10, difficulty: 1, unlock: { guest: 'bear', visits: 4 }, bench: 'drink', wants: ['cocoa'], steps: [
    { t: 'pick', items: ['cocoa', 'sugar'], vessel: 'cup' },
    { t: 'pour', what: 'milk', target: 0.8, vessel: 'cup' },
    { t: 'mix', turns: 2, vessel: 'cup', label: 'mix' },
    { t: 'top', items: ['cream'], spots: 1, vessel: 'cup' },
  ] },
  // — level 3 —
  { id: 'sakuraSoda', art: 'sakuraSoda', kind: 'drink', price: 11, difficulty: 1, unlock: { level: 3 }, bench: 'drink', wants: ['sakura', 'soda'], steps: [
    { t: 'pick', items: ['sakura'], vessel: 'glass' },
    { t: 'tap', what: 'ice', count: 3, vessel: 'glass', label: 'ice' },
    { t: 'pour', what: 'soda', target: 0.85, vessel: 'glass' },
    { t: 'top', items: ['sakura'], spots: 1, vessel: 'glass' },
  ] },
  { id: 'yuzuTea', art: 'yuzuTea', kind: 'drink', price: 9, difficulty: 1, unlock: { level: 3 }, bench: 'drink', wants: ['yuzu', 'tea'], steps: [
    { t: 'pick', items: ['yuzu', 'honey'], vessel: 'cup' },
    { t: 'pour', what: 'water', target: 0.85, vessel: 'cup' },
    { t: 'mix', turns: 1, vessel: 'cup', label: 'mix' },
  ] },
  { id: 'blueberryMuffin', art: 'muffin', kind: 'bake', price: 12, difficulty: 2, unlock: { level: 3 }, steps: [
    { t: 'pick', items: ['flour', 'egg', 'blueberry'], vessel: 'bowl' },
    { t: 'mix', turns: 3, vessel: 'bowl', label: 'mix' },
    { t: 'pour', what: 'batter', target: 0.75, vessel: 'mold' },
    { t: 'heat', vessel: 'oven' },
    { t: 'top', items: ['sugar'], spots: 2, vessel: 'plate' },
  ] },
  { id: 'fruitParfait', art: 'parfait', kind: 'dessert', price: 16, difficulty: 2, unlock: { level: 3 }, bench: 'dessert', base: 'parfait', wants: ['strawberry'], steps: [
    { t: 'pick', items: ['cream', 'strawberry', 'cream', 'blueberry'], vessel: 'glass' },
    { t: 'mix', turns: 2, vessel: 'glass', label: 'swirl' },
    { t: 'top', items: ['strawberry', 'peach', 'cherry'], spots: 3, vessel: 'glass' },
  ] },
  { id: 'melonSoda', art: 'melonSoda', kind: 'drink', price: 12, difficulty: 2, unlock: { level: 3 }, bench: 'drink', wants: ['melon', 'soda'], steps: [
    { t: 'pick', items: ['melon'], vessel: 'glass' },
    { t: 'tap', what: 'ice', count: 3, vessel: 'glass', label: 'ice' },
    { t: 'pour', what: 'soda', target: 0.75, vessel: 'glass' },
    { t: 'top', items: ['cream', 'cherry'], spots: 2, vessel: 'glass' },
  ] },
  { id: 'peachSoda', art: 'drinkPeach', kind: 'drink', price: 10, difficulty: 1, unlock: { guest: 'kitty', visits: 4 }, bench: 'drink', wants: ['peach', 'soda'], steps: [
    { t: 'pick', items: ['peach', 'honey'], vessel: 'glass' },
    { t: 'tap', what: 'ice', count: 2, vessel: 'glass', label: 'ice' },
    { t: 'pour', what: 'soda', target: 0.85, vessel: 'glass' },
  ] },
  // — level 4 —
  { id: 'strawberryDaifuku', art: 'daifuku', kind: 'japanese', price: 12, difficulty: 2, unlock: { level: 4 }, discover: 'sakuraCloudCake', steps: [
    { t: 'pick', items: ['mochiFlour', 'water', 'sugar'], vessel: 'bowl' },
    { t: 'mix', turns: 3, vessel: 'bowl', label: 'mix' },
    { t: 'pick', items: ['redBean', 'strawberry'], vessel: 'board' },
    { t: 'wrap', vessel: 'board', label: 'wrap' },
    { t: 'shape', presses: 2, vessel: 'board' },
  ] },
  { id: 'mushroomSoup', art: 'mushroomSoup', kind: 'japanese', price: 13, difficulty: 2, unlock: { level: 4 }, steps: [
    { t: 'tap', what: 'mushroom', count: 5, vessel: 'board', label: 'chop' },
    { t: 'pick', items: ['butter', 'mushroom', 'milk'], vessel: 'pot' },
    { t: 'mix', turns: 3, vessel: 'pot', label: 'mix' },
    { t: 'heat', vessel: 'pot' },
  ] },
  { id: 'creamPuff', art: 'creamPuff', kind: 'dessert', price: 13, difficulty: 2, unlock: { level: 4 }, discover: 'chocoCloud', steps: [
    { t: 'pick', items: ['flour', 'butter', 'egg'], vessel: 'bowl' },
    { t: 'mix', turns: 3, vessel: 'bowl', label: 'mix' },
    { t: 'heat', vessel: 'oven' },
    { t: 'pour', what: 'custard', target: 0.8, vessel: 'plate' },
    { t: 'top', items: ['sugar'], spots: 2, vessel: 'plate' },
  ] },
  // — level 5 —
  { id: 'omurice', art: 'omurice', kind: 'japanese', price: 16, difficulty: 3, unlock: { level: 5 }, steps: [
    { t: 'pick', items: ['rice', 'ketchup'], vessel: 'griddle' },
    { t: 'mix', turns: 2, vessel: 'griddle', label: 'fry' },
    { t: 'pour', what: 'egg', target: 0.5, vessel: 'griddle' },
    { t: 'heat', vessel: 'griddle', speed: 1.15 },
    { t: 'wrap', vessel: 'plate', label: 'fold' },
    { t: 'top', items: ['ketchup'], spots: 1, vessel: 'plate' },
  ] },
  { id: 'taiyaki', art: 'taiyaki', kind: 'japanese', price: 11, difficulty: 2, unlock: { level: 5 }, discover: 'matchaBeanCake', steps: [
    { t: 'pick', items: ['flour', 'egg', 'sugar'], vessel: 'bowl' },
    { t: 'mix', turns: 2, vessel: 'bowl', label: 'whisk' },
    { t: 'pour', what: 'batter', target: 0.6, vessel: 'fishMold' },
    { t: 'pick', items: ['redBean'], vessel: 'fishMold' },
    { t: 'heat', vessel: 'griddle' },
  ] },
  { id: 'dorayaki', art: 'dorayaki', kind: 'japanese', price: 14, difficulty: 2, unlock: { level: 5 }, discover: 'honeyBerryStack', steps: [
    { t: 'pick', items: ['flour', 'egg', 'honey'], vessel: 'bowl' },
    { t: 'mix', turns: 2, vessel: 'bowl', label: 'whisk' },
    { t: 'pour', what: 'batter', target: 0.45, vessel: 'griddle' },
    { t: 'heat', vessel: 'griddle' },
    { t: 'pick', items: ['redBean'], vessel: 'plate' },
    { t: 'wrap', vessel: 'plate', label: 'sandwich' },
  ] },
  // — level 6 —
  { id: 'japaneseCheesecake', art: 'cheesecake', kind: 'bake', price: 22, difficulty: 3, unlock: { level: 6 }, discover: 'honeyYuzuCake', steps: [
    { t: 'pick', items: ['cheese', 'egg', 'sugar', 'milk'], vessel: 'bowl' },
    { t: 'mix', turns: 4, vessel: 'bowl', label: 'whisk' },
    { t: 'pour', what: 'batter', target: 0.8, vessel: 'mold' },
    { t: 'heat', vessel: 'oven', speed: 1.2 },
    { t: 'top', items: ['sugar'], spots: 1, vessel: 'plate' },
  ] },
];

export const recipeById = (id: string) => RECIPES.find((r) => r.id === id);

/** what a batter / mixture looks like when poured */
export const POUR_TINT: Record<string, string> = {
  batter: '#ffe7b0', milk: '#fdfbff', honey: '#ffd56a', soda: '#d6f2ff', water: '#f2dfb9', custard: '#ffe08f', egg: '#ffe27a',
};

/** ingredients that are offered as decoys in the pick step */
export const DECOYS = ['flour', 'sugar', 'egg', 'butter', 'milk', 'strawberry', 'honey', 'chocolate', 'blueberry', 'cream', 'matcha', 'yuzu', 'redBean', 'cheese', 'peach'];

/** cost of ingredients for one plate (a quarter of the price, rounded) */
export const costOf = (r: CafeRecipe) => Math.max(1, Math.round(r.price * 0.2));

/** 0..1 quality → 1..3 stars */
export const starsFor = (q: number) => (q >= 0.85 ? 3 : q >= 0.6 ? 2 : 1);

/** times a recipe needs a 3-star plate to reach mastery level 1, 2, 3 */
export const MASTERY = [1, 3, 6];
export const masteryOf = (perfect: number) => MASTERY.filter((m) => perfect >= m).length;
