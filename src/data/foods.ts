import type { Expression } from '../components/Yumori';

export interface Food {
  id: string;
  expression: Expression;
  /** sound flavour */
  sound: 'crunch' | 'slurp' | 'munch' | 'sour';
}

/** secret pairs: feed these two treats one after the other */
export const FOOD_COMBOS: { id: string; a: string; b: string; art: string }[] = [
  { id: 'strawberryMilk', a: 'strawberry', b: 'milk', art: 'drinkStrawberry' },
  { id: 'cookiesMilk', a: 'cookie', b: 'milk', art: 'cookie' },
  { id: 'honeyTea', a: 'honey', b: 'teacup', art: 'drinkHoney' },
  { id: 'teaParty', a: 'dango', b: 'teacup', art: 'matcha' },
  { id: 'peachPudding', a: 'peach', b: 'pudding', art: 'pudding' },
  { id: 'honeyLemon', a: 'lemonCandy', b: 'honey', art: 'lemonCandy' },
];
export const comboOf = (prev: string | null, cur: string) =>
  prev ? FOOD_COMBOS.find((c) => (c.a === prev && c.b === cur) || (c.b === prev && c.a === cur)) : undefined;

/** wishes Yumori asks for are worth a star, up to this many a day */
export const WISHES_PER_DAY = 5;

export const FOODS: Food[] = [
  { id: 'strawberry', expression: 'love', sound: 'munch' },
  { id: 'cookie', expression: 'yum', sound: 'crunch' },
  { id: 'milk', expression: 'happy', sound: 'slurp' },
  { id: 'mushroom', expression: 'sparkle', sound: 'munch' },
  { id: 'cupcake', expression: 'giggle', sound: 'munch' },
  { id: 'dango', expression: 'happy', sound: 'munch' },
  { id: 'pudding', expression: 'surprised', sound: 'slurp' },
  { id: 'lemonCandy', expression: 'sour', sound: 'sour' },
  { id: 'onigiri', expression: 'wink', sound: 'munch' },
  { id: 'honey', expression: 'blush', sound: 'slurp' },
  { id: 'peach', expression: 'love', sound: 'munch' },
  { id: 'teacup', expression: 'cozy', sound: 'slurp' },
];
