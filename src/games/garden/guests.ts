/** Who comes to visit a garden, when, and how they move. */
import type { GardenItem, SkyId } from '../../services/progress';
import { CATEGORIES } from './items';

export type Move = 'fly' | 'hop' | 'walk' | 'glide' | 'swim';
export type React1 = 'jump' | 'roll' | 'shrink' | 'spin' | 'loop' | 'splash' | 'tilt';
export interface Guest {
  id: string;
  move: Move;
  speed: number;
  scale: number;
  /** item types it walks to */
  likes: string[];
  /** sits on top of what it likes */
  perch?: boolean;
  react: React1;
  /** the decoration it brings when you are good friends */
  gift: string;
  can: (g: Look) => boolean;
}
export interface Look { n: (...types: string[]) => number; sky: SkyId; wet: boolean }

const F = CATEGORIES.find((c) => c.id === 'flowers')!.items;
const T = ['treeRound', 'treeSakura', 'pine'];
const M = CATEGORIES.find((c) => c.id === 'mushrooms')!.items;
export const FRIEND_AT = 3;

export const GUESTS: Guest[] = [
  { id: 'butterfly', move: 'fly', speed: 42, scale: 0.42, likes: F, perch: true, react: 'loop', gift: 'ribbon', can: (g) => g.sky !== 'night' && !g.wet && g.n(...F) >= 3 },
  { id: 'bee', move: 'fly', speed: 60, scale: 0.36, likes: F, perch: true, react: 'spin', gift: 'honey', can: (g) => g.sky === 'day' && !g.wet && g.n(...F) >= 5 },
  { id: 'bunny', move: 'hop', speed: 46, scale: 0.56, likes: ['clover', 'bush', 'daisy'], react: 'jump', gift: 'carrot', can: (g) => g.sky !== 'night' && g.n('bush') >= 1 && g.n('clover') >= 1 },
  { id: 'hedgehog', move: 'walk', speed: 24, scale: 0.52, likes: M, react: 'roll', gift: 'basket', can: (g) => g.sky !== 'day' && g.n(...M) >= 2 },
  { id: 'snail', move: 'glide', speed: 9, scale: 0.44, likes: ['bush', ...T, ...F], react: 'shrink', gift: 'seashell', can: (g) => g.wet && g.n('bush', ...T) >= 1 },
  { id: 'frog', move: 'hop', speed: 52, scale: 0.48, likes: ['pond'], react: 'splash', gift: 'handbell', can: (g) => g.wet && g.n('pond') >= 1 },
  { id: 'duck', move: 'swim', speed: 18, scale: 0.5, likes: ['pond'], perch: true, react: 'splash', gift: 'ball', can: (g) => g.sky !== 'night' && g.n('pond') >= 1 },
  { id: 'bird', move: 'fly', speed: 90, scale: 0.42, likes: ['treeRound', 'treeSakura', 'fence', 'signpost'], perch: true, react: 'loop', gift: 'letter', can: (g) => g.sky === 'day' && !g.wet && g.n('treeRound', 'treeSakura') >= 2 },
  { id: 'owl', move: 'fly', speed: 70, scale: 0.52, likes: ['pine'], perch: true, react: 'tilt', gift: 'lamp', can: (g) => g.sky === 'night' && g.n('pine') >= 1 },
  { id: 'fox', move: 'walk', speed: 44, scale: 0.58, likes: T, react: 'jump', gift: 'apple', can: (g) => g.sky === 'sunset' && g.n(...T) >= 3 },
  { id: 'kitty', move: 'walk', speed: 34, scale: 0.55, likes: ['bench', 'stoneLantern', 'paperLantern'], react: 'tilt', gift: 'cushion', can: (g) => g.sky !== 'day' && !g.wet && g.n('bench') >= 1 },
  { id: 'starDeer', move: 'walk', speed: 30, scale: 0.72, likes: [...F, 'pond'], react: 'jump', gift: 'starMoon', can: (g) => g.sky === 'night' && g.n('star') >= 2 && g.n('moon') >= 1 && g.n(...F) >= 5 },
];
export const guestById = (id: string) => GUESTS.find((g) => g.id === id)!;
export const whoCanCome = (items: GardenItem[], sky: SkyId, wet: boolean) => {
  const look: Look = { sky, wet, n: (...types) => items.filter((i) => types.includes(i.type)).length };
  return GUESTS.filter((g) => g.can(look)).map((g) => g.id);
};
export interface GuestLog { n: number; day: string }
/** gift decoration -> the guest who brings it */
export const GIFTS: Record<string, string> = Object.fromEntries(GUESTS.map((g) => [g.gift, g.id]));
