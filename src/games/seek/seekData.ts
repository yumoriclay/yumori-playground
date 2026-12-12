/** Where Is Yumori? — the five places and what can be found there. */

export interface SeekLocation {
  id: 'village' | 'garden' | 'bakery' | 'sky' | 'cozy';
  sky: [string, string];
  ground: [string, string];
  /** things scattered around (also used as "find this" targets) */
  pool: string[];
}

export const SEEK_LOCATIONS: SeekLocation[] = [
  { id: 'village', sky: ['#fdeaff', '#fff6e6'], ground: ['#d8f5e7', '#bfefd8'], pool: ['mushroom', 'mushroomLav', 'mushroomHouse', 'flower', 'bunny', 'snail', 'fence', 'signpost', 'stones', 'clover', 'bush', 'paperLantern', 'bench', 'butterfly', 'treeRound'] },
  { id: 'garden', sky: ['#cfe8ff', '#fff6e6'], ground: ['#c4f0dc', '#a9e6c3'], pool: ['tulip', 'sunflower', 'daisy', 'bluebell', 'bee', 'butterfly', 'frog', 'pond', 'treeSakura', 'clover', 'stoneLantern', 'swing', 'windChime', 'plantPot', 'snail'] },
  { id: 'bakery', sky: ['#fff3e0', '#ffe8d6'], ground: ['#f6d39c', '#e9b26b'], pool: ['cupcake', 'cookie', 'cake', 'pudding', 'dango', 'teacup', 'milk', 'strawberry', 'honey', 'pancake', 'bread', 'drinkStrawberry', 'parfait', 'honeyToast', 'onigiri'] },
  { id: 'sky', sky: ['#4f4390', '#b8a6e8'], ground: ['#8a9ad0', '#7fb3c8'], pool: ['star', 'moon', 'cloud', 'rainbow', 'sparkle', 'starMoon', 'starHeart', 'balloon', 'butterfly', 'starJar', 'paperLantern', 'musicNote', 'windChime', 'starRainbow', 'bee'] },
  { id: 'cozy', sky: ['#ffe8dc', '#ffd9c8'], ground: ['#f3c98b', '#e9b26b'], pool: ['teddy', 'lamp', 'clock', 'cushion', 'teacup', 'plantPot', 'cactus', 'toyBox', 'drum', 'frame', 'mirror', 'balloon', 'handbell', 'xylophone', 'bunny'] },
];

/** difficulty grows each time a place is cleared */
export function seekConfig(cleared: number) {
  const level = Math.min(cleared, 6);
  return { level, targets: 3 + Math.min(3, Math.floor(level / 2) + (level > 0 ? 1 : 0)), distractors: 14 + level * 4 };
}

export function seekRating(seconds: number, targets: number, misses: number, hints: number) {
  const par = targets * 8 + 12;
  if (seconds <= par && misses <= 2 && hints === 0) return 3;
  if (seconds <= par * 2 && hints <= 1) return 2;
  return 1;
}

export const SEEK_HINTS = 2;
