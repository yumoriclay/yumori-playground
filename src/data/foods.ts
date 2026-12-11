import type { Expression } from '../components/Yumori';

export interface Food {
  id: string;
  expression: Expression;
  /** sound flavour */
  sound: 'crunch' | 'slurp' | 'munch' | 'sour';
}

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
