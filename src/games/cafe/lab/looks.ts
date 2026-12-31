import type { Placed } from './toppingArt';
/** What a finished dish from each station looks like (saved with creations). */

export interface DrinkLook {
  cup: 'S' | 'M' | 'L';
  /** the main drink (milk, tea…) */
  base: string;
  /** liquid layers from the bottom, each 0..1 of the cup */
  layers: { color: string; h: number }[];
  /** syrup at the bottom (before mixing) */
  syrup: { color: string; h: number } | null;
  mixed: 'stir' | 'shake' | null;
  ice: number;
  toppings: string[];
  hot: boolean;
}

export interface DessertLook {
  base: 'pancake' | 'parfait' | 'pudding';
  cream: { x: number; y: number; s?: number }[];
  creamColor: string;
  fruits: Placed[];
  /** w: how thick the sauce lies at each point */
  sauce: { color: string; pts: number[]; w?: number[] } | null;
  sprinkle: { kind: string; dots: number[] } | null;
}

export interface RiceLook {
  /** 0 a lump of rice … 1 a neat triangle */
  shape: number;
  filling: string | null;
  grilled: number;
  sauce: number;
  nori: boolean;
  sesame: number;
  /** how many scoops of rice, and where the seeds fell (x,y) */
  scoops?: number;
  seeds?: number[];
}

export type DishKind = 'cake' | 'drink' | 'dessert' | 'japanese';
