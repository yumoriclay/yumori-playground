/**
 * Yumori's Little Café — recipes and ingredients.
 * How each one is cooked lives in kitchen/menu.ts. Data only: no React here.
 */

export type DishKind = 'bake' | 'drink' | 'japanese' | 'dessert';
export const DISH_KINDS: DishKind[] = ['bake', 'drink', 'japanese', 'dessert'];

/** ingredient look: an existing illustration, or a simple generated shape */
export interface IngredientDef {
  art?: string;
  shape?: 'sack' | 'jar' | 'bottle' | 'fruit' | 'berry' | 'leaf' | 'egg' | 'block' | 'bean' | 'sheet' | 'drop' | 'flower' | 'banana' | 'slice' | 'nut';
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
  banana: { shape: 'banana', color: '#ffe680', color2: '#f5cf45', tint: '#fff2b0' },
  coffee: { shape: 'bean', color: '#8a5a44', color2: '#6b4130', tint: '#b98a6a' },
  tapioca: { shape: 'bean', color: '#5a4446', color2: '#3f2f31' },
  sprinkles: { shape: 'jar', color: '#ffd1e3', color2: '#9fd8f7' },
  almond: { shape: 'sack', color: '#fff3e0', color2: '#e9c79a', tint: '#f8e6cc' },
  lemon: { shape: 'slice', color: '#fff07a', color2: '#f5d93a', tint: '#fff6b8' },
  cinnamon: { shape: 'jar', color: '#c98a5a', color2: '#a86a40', tint: '#d9a77c' },
  brownSugar: { shape: 'jar', color: '#b9774a', color2: '#96582f', tint: '#c98f63' },
  chestnut: { shape: 'nut', color: '#b5764f', color2: '#8f5636', tint: '#c9976f' },
  peaFlower: { shape: 'flower', color: '#8a9cf0', color2: '#5f74dc', tint: '#7f93ee' },
  biscuit: { shape: 'block', color: '#f3d19b', color2: '#e0b06a', tint: '#f3dcb5' },
  yeast: { shape: 'jar', color: '#f5e6cf', color2: '#d9bd92', tint: '#f3e6d0' },
  mint: { shape: 'leaf', color: '#9fe3c0', color2: '#6cc79a' },
};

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
  ings: string[];
  /** its own page in the recipe book */
  page?: 'patisserie' | 'coffee';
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
  { id: 'strawberryMilk', art: 'drinkStrawberry', kind: 'drink', price: 8, difficulty: 1, unlock: { level: 1 }, bench: 'drink', wants: ['strawberry', 'milk'], ings: ['strawberry', 'milk', 'ice'] },
  { id: 'onigiri', art: 'onigiri', kind: 'japanese', price: 9, difficulty: 1, unlock: { level: 1 }, bench: 'japanese', wants: ['salmon'], ings: ['rice', 'salmon', 'nori'] },
  { id: 'honeyToast', art: 'honeyToast', kind: 'bake', price: 9, difficulty: 1, unlock: { level: 1 }, ings: ['bread', 'butter', 'honey', 'strawberry'] },
  { id: 'fluffyPancakes', art: 'pancakeStack', kind: 'bake', price: 14, difficulty: 2, unlock: { level: 1 }, bench: 'dessert', base: 'pancake', wants: ['honey'], ings: ['flour', 'egg', 'milk', 'honey'] },
  { id: 'honeyMilk', art: 'drinkHoney', kind: 'drink', price: 7, difficulty: 1, unlock: { level: 1 }, bench: 'drink', wants: ['honey', 'milk'], ings: ['milk', 'honey'] },
  // — level 2 —
  { id: 'matchaLatte', art: 'drinkMatcha', kind: 'drink', price: 11, difficulty: 1, unlock: { level: 2 }, bench: 'drink', wants: ['matcha', 'milk'], ings: ['matcha', 'milk', 'cream'] },
  { id: 'strawberryShortcake', art: 'cake', kind: 'bake', price: 18, difficulty: 2, unlock: { level: 2 }, bench: 'cake', wants: ['strawberry'], ings: ['flour', 'egg', 'sugar', 'cream', 'strawberry'] },
  { id: 'custardPudding', art: 'pudding', kind: 'dessert', price: 11, difficulty: 1, unlock: { level: 2 }, bench: 'dessert', base: 'pudding', wants: ['caramel'], ings: ['egg', 'milk', 'sugar', 'caramel'] },
  { id: 'chocolateCookies', art: 'cookie', kind: 'bake', price: 10, difficulty: 1, unlock: { level: 2 }, ings: ['flour', 'butter', 'sugar', 'chocolate'] },
  { id: 'hotCocoa', art: 'drinkCocoa', kind: 'drink', price: 10, difficulty: 1, unlock: { guest: 'bear', visits: 4 }, bench: 'drink', wants: ['cocoa'], ings: ['cocoa', 'milk', 'sugar', 'cream'] },
  // — level 3 —
  { id: 'sakuraSoda', art: 'sakuraSoda', kind: 'drink', price: 11, difficulty: 1, unlock: { level: 3 }, bench: 'drink', wants: ['sakura', 'soda'], ings: ['sakura', 'soda', 'ice'] },
  { id: 'yuzuTea', art: 'yuzuTea', kind: 'drink', price: 9, difficulty: 1, unlock: { level: 3 }, bench: 'drink', wants: ['yuzu', 'tea'], ings: ['yuzu', 'tea', 'honey'] },
  { id: 'blueberryMuffin', art: 'muffin', kind: 'bake', price: 12, difficulty: 2, unlock: { level: 3 }, ings: ['flour', 'egg', 'sugar', 'blueberry'] },
  { id: 'fruitParfait', art: 'parfait', kind: 'dessert', price: 16, difficulty: 2, unlock: { level: 3 }, bench: 'dessert', base: 'parfait', wants: ['strawberry'], ings: ['cream', 'strawberry', 'blueberry', 'peach'] },
  { id: 'melonSoda', art: 'melonSoda', kind: 'drink', price: 12, difficulty: 2, unlock: { level: 3 }, bench: 'drink', wants: ['melon', 'soda'], ings: ['melon', 'soda', 'cream', 'cherry'] },
  { id: 'peachSoda', art: 'drinkPeach', kind: 'drink', price: 10, difficulty: 1, unlock: { guest: 'kitty', visits: 4 }, bench: 'drink', wants: ['peach', 'soda'], ings: ['peach', 'soda', 'honey'] },
  // — level 4 —
  { id: 'strawberryDaifuku', art: 'daifuku', kind: 'japanese', price: 12, difficulty: 2, unlock: { level: 4 }, discover: 'sakuraCloudCake', ings: ['mochiFlour', 'sugar', 'water', 'redBean', 'strawberry'] },
  { id: 'mushroomSoup', art: 'mushroomSoup', kind: 'japanese', price: 13, difficulty: 2, unlock: { level: 4 }, ings: ['mushroom', 'butter', 'milk', 'cream'] },
  { id: 'creamPuff', art: 'creamPuff', kind: 'dessert', price: 13, difficulty: 2, unlock: { level: 4 }, discover: 'chocoCloud', ings: ['flour', 'butter', 'egg', 'custard'] },
  // — level 5 —
  { id: 'omurice', art: 'omurice', kind: 'japanese', price: 16, difficulty: 3, unlock: { level: 5 }, ings: ['rice', 'ketchup', 'egg'] },
  { id: 'taiyaki', art: 'taiyaki', kind: 'japanese', price: 11, difficulty: 2, unlock: { level: 5 }, discover: 'matchaBeanCake', ings: ['flour', 'egg', 'sugar', 'redBean'] },
  { id: 'dorayaki', art: 'dorayaki', kind: 'japanese', price: 14, difficulty: 2, unlock: { level: 5 }, discover: 'honeyBerryStack', ings: ['flour', 'egg', 'honey', 'redBean'] },
  // — level 6 —
  { id: 'japaneseCheesecake', art: 'cheesecake', kind: 'bake', price: 22, difficulty: 3, unlock: { level: 6 }, discover: 'honeyYuzuCake', ings: ['cheese', 'egg', 'sugar', 'milk'] },
  // — the patisserie counter and the coffee bar —
  { id: 'caffeLatte', art: 'caffeLatte', kind: 'drink', price: 12, difficulty: 1, unlock: { level: 1 }, page: 'coffee', ings: ['coffee', 'milk'] },
  { id: 'cupcake', art: 'cupcakeSwirl', kind: 'dessert', price: 14, difficulty: 2, unlock: { level: 2 }, page: 'patisserie', ings: ['flour', 'butter', 'egg', 'cream', 'sprinkles'] },
  { id: 'brownSugarBoba', art: 'bobaMilk', kind: 'drink', price: 13, difficulty: 2, unlock: { level: 2 }, page: 'coffee', ings: ['tapioca', 'brownSugar', 'milk', 'ice'] },
  { id: 'glazedDonut', art: 'donutPink', kind: 'bake', price: 13, difficulty: 2, unlock: { level: 2 }, page: 'patisserie', ings: ['flour', 'yeast', 'milk', 'sugar', 'sprinkles'] },
  { id: 'madeleine', art: 'madeleine', kind: 'bake', price: 13, difficulty: 2, unlock: { level: 3 }, page: 'patisserie', ings: ['flour', 'butter', 'egg', 'lemon', 'sugar'] },
  { id: 'strawberrySmoothie', art: 'smoothie', kind: 'drink', price: 12, difficulty: 1, unlock: { level: 3 }, page: 'coffee', ings: ['strawberry', 'banana', 'milk'] },
  { id: 'cappuccino', art: 'cappuccino', kind: 'drink', price: 13, difficulty: 2, unlock: { level: 3 }, page: 'coffee', ings: ['coffee', 'milk', 'cocoa'] },
  { id: 'strawberryTart', art: 'strawberryTart', kind: 'dessert', price: 19, difficulty: 2, unlock: { level: 3 }, page: 'patisserie', ings: ['flour', 'butter', 'sugar', 'custard', 'strawberry', 'blueberry'] },
  { id: 'dalgona', art: 'dalgona', kind: 'drink', price: 13, difficulty: 1, unlock: { level: 4 }, page: 'coffee', ings: ['coffee', 'sugar', 'water', 'milk', 'ice'] },
  { id: 'eclair', art: 'eclair', kind: 'dessert', price: 18, difficulty: 2, unlock: { level: 4 }, page: 'patisserie', ings: ['flour', 'butter', 'water', 'egg', 'chocolate', 'custard'] },
  { id: 'cinnamonRoll', art: 'cinnamonRoll', kind: 'bake', price: 17, difficulty: 2, unlock: { level: 4 }, page: 'patisserie', ings: ['flour', 'yeast', 'butter', 'cinnamon', 'brownSugar'] },
  { id: 'caramelMacchiato', art: 'macchiato', kind: 'drink', price: 15, difficulty: 2, unlock: { level: 4 }, page: 'coffee', ings: ['caramel', 'coffee', 'milk', 'ice'] },
  { id: 'rollCake', art: 'rollCake', kind: 'dessert', price: 20, difficulty: 2, unlock: { level: 5 }, page: 'patisserie', ings: ['flour', 'egg', 'sugar', 'cream', 'strawberry'] },
  { id: 'tiramisu', art: 'tiramisu', kind: 'dessert', price: 21, difficulty: 2, unlock: { level: 5 }, page: 'patisserie', ings: ['biscuit', 'coffee', 'cheese', 'cream', 'cocoa'] },
  { id: 'macaron', art: 'macaron', kind: 'dessert', price: 22, difficulty: 3, unlock: { level: 5 }, page: 'patisserie', ings: ['almond', 'sugar', 'egg', 'strawberry', 'cream'] },
  { id: 'peaLemonade', art: 'peaLemonade', kind: 'drink', price: 14, difficulty: 1, unlock: { level: 5 }, page: 'coffee', ings: ['peaFlower', 'lemon', 'honey', 'ice'] },
  { id: 'basqueCheesecake', art: 'basque', kind: 'dessert', price: 22, difficulty: 2, unlock: { level: 6 }, page: 'patisserie', ings: ['cheese', 'sugar', 'egg', 'cream'] },
  { id: 'cremeBrulee', art: 'brulee', kind: 'dessert', price: 21, difficulty: 3, unlock: { level: 6 }, page: 'patisserie', ings: ['cream', 'egg', 'vanilla', 'sugar'] },
  { id: 'croissant', art: 'croissant', kind: 'bake', price: 20, difficulty: 3, unlock: { level: 6 }, page: 'patisserie', ings: ['flour', 'yeast', 'milk', 'butter'] },
  { id: 'einspanner', art: 'einspanner', kind: 'drink', price: 16, difficulty: 2, unlock: { level: 6 }, page: 'coffee', ings: ['coffee', 'water', 'cream', 'cocoa'] },
  { id: 'milleCrepe', art: 'milleCrepe', kind: 'dessert', price: 24, difficulty: 3, unlock: { level: 7 }, page: 'patisserie', ings: ['flour', 'egg', 'milk', 'cream', 'strawberry'] },
  { id: 'lemonTart', art: 'lemonTart', kind: 'dessert', price: 24, difficulty: 3, unlock: { level: 7 }, page: 'patisserie', ings: ['flour', 'butter', 'lemon', 'egg', 'sugar'] },
  { id: 'lavaCake', art: 'lavaCake', kind: 'dessert', price: 23, difficulty: 2, unlock: { level: 7 }, page: 'patisserie', ings: ['chocolate', 'butter', 'egg', 'flour', 'strawberry'] },
  { id: 'montBlanc', art: 'montBlanc', kind: 'dessert', price: 26, difficulty: 3, unlock: { level: 8 }, page: 'patisserie', ings: ['chestnut', 'cream', 'butter', 'sugar'] },
];

export const recipeById = (id: string) => RECIPES.find((r) => r.id === id);

/** cost of ingredients for one plate (a quarter of the price, rounded) */
export const costOf = (r: CafeRecipe) => Math.max(1, Math.round(r.price * 0.2));

/** 0..1 quality → 1..3 stars */
export const starsFor = (q: number) => (q >= 0.85 ? 3 : q >= 0.6 ? 2 : 1);

/** times a recipe needs a 3-star plate to reach mastery level 1, 2, 3 */
export const MASTERY = [1, 3, 6];
export const masteryOf = (perfect: number) => MASTERY.filter((m) => perfect >= m).length;
