import type { GardenItem, SkyId } from '../../services/progress';

export const GW = 360;
export const GH = 480;
export const MAX_ITEMS = 60;

export const CATEGORIES: { id: string; items: string[] }[] = [
  { id: 'flowers', items: ['tulip', 'sunflower', 'daisy', 'bluebell', 'flower', 'clover'] },
  { id: 'plants', items: ['treeRound', 'treeSakura', 'pine', 'bush'] },
  { id: 'mushrooms', items: ['mushroom', 'mushroomLav', 'mushroomHouse'] },
  { id: 'friends', items: ['butterfly', 'bee', 'bunny', 'snail', 'frog', 'yumoriMini'] },
  { id: 'sky', items: ['cloud', 'star', 'moon', 'rainbow', 'sparkle'] },
  { id: 'decor', items: ['fence', 'bench', 'pond', 'stoneLantern', 'paperLantern', 'torii', 'stones', 'signpost', 'windChime', 'swing'] },
  { id: 'gifts', items: ['ribbon', 'honey', 'carrot', 'basket', 'seashell', 'handbell', 'ball', 'letter', 'lamp', 'apple', 'cushion', 'starMoon'] },
];

/** natural starting size for each item inside the 360×480 garden */
const BASE: Record<string, number> = {
  tulip: 0.7, sunflower: 0.8, daisy: 0.65, bluebell: 0.7, flower: 0.55, clover: 0.5,
  treeRound: 1.3, treeSakura: 1.35, pine: 1.2, bush: 0.9,
  mushroom: 0.7, mushroomLav: 0.65, mushroomHouse: 1.2,
  butterfly: 0.5, bee: 0.45, bunny: 0.65, snail: 0.55, frog: 0.55, yumoriMini: 0.8,
  cloud: 0.9, star: 0.5, moon: 0.8, rainbow: 1.4, sparkle: 0.4,
  fence: 0.9, bench: 0.8, pond: 1.2, stoneLantern: 0.8, paperLantern: 0.6, torii: 1.2, stones: 0.8, signpost: 0.8, windChime: 0.6, swing: 1,
  ribbon: 0.5, honey: 0.55, carrot: 0.5, basket: 0.65, seashell: 0.5, handbell: 0.55, ball: 0.5, letter: 0.5, lamp: 0.8, apple: 0.45, cushion: 0.6, starMoon: 0.6,
};

export const baseScale = (type: string) => BASE[type] ?? 0.7;

/** where new items appear: sky things high up, everything else on the grass */
export function spawnPoint(type: string, count: number): { x: number; y: number } {
  const sky = CATEGORIES.find((c) => c.id === 'sky')!.items.includes(type) || type === 'butterfly' || type === 'bee' || type === 'paperLantern';
  // walk around the garden so new things don't pile up in one spot
  const slot = count % 6;
  const x = 45 + slot * 54 + (Math.random() - 0.5) * 40;
  const y = sky ? 60 + Math.random() * 150 : 290 + Math.random() * 160;
  return { x: Math.round(Math.min(330, Math.max(30, x))), y: Math.round(Math.min(455, Math.max(40, y))) };
}

export const clampPos = (x: number, y: number) => ({
  x: Math.round(Math.min(GW - 8, Math.max(8, x))),
  y: Math.round(Math.min(GH - 8, Math.max(8, y))),
});

export const SKIES: SkyId[] = ['day', 'sunset', 'night'];

export const SWAYS = new Set(['tulip', 'sunflower', 'daisy', 'bluebell', 'flower', 'clover', 'treeRound', 'treeSakura', 'pine', 'bush', 'paperLantern', 'windChime', 'swing']);
export const FLOATS = new Set(['butterfly', 'bee', 'cloud', 'star', 'sparkle', 'moon']);

export const sortForDraw = (items: GardenItem[]) => items;
