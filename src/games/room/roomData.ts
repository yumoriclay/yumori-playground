/** My Little Room — furniture catalogue and room themes. */

export const RW = 360;
export const RH = 420;
export const FLOOR_Y = 250;
export const MAX_ROOM_ITEMS = 40;

export interface RoomCat {
  id: 'furniture' | 'rugs' | 'plants' | 'lights' | 'wall' | 'toys';
  items: { id: string; cost: number; s: number; wall?: boolean }[];
}

export const ROOM_CATS: RoomCat[] = [
  { id: 'furniture', items: [
    { id: 'bed', cost: 0, s: 1.2 }, { id: 'sofa', cost: 0, s: 1 }, { id: 'table', cost: 0, s: 0.8 }, { id: 'chair', cost: 0, s: 0.7 },
    { id: 'armchair', cost: 3, s: 0.85 }, { id: 'desk', cost: 4, s: 0.9 }, { id: 'bookshelf', cost: 5, s: 1.1 }, { id: 'toyBox', cost: 4, s: 0.7 }, { id: 'fireplace', cost: 8, s: 1.1 },
  ] },
  { id: 'rugs', items: [{ id: 'rugRound', cost: 0, s: 1.3 }, { id: 'cushion', cost: 0, s: 0.55 }, { id: 'rugRect', cost: 3, s: 1.2 }] },
  { id: 'plants', items: [{ id: 'plantPot', cost: 0, s: 0.75 }, { id: 'tulip', cost: 0, s: 0.6 }, { id: 'cactus', cost: 3, s: 0.65 }, { id: 'sunflower', cost: 2, s: 0.7 }] },
  { id: 'lights', items: [{ id: 'lamp', cost: 0, s: 0.65 }, { id: 'paperLantern', cost: 0, s: 0.6, wall: true }, { id: 'floorLamp', cost: 3, s: 1 }, { id: 'fairyLights', cost: 5, s: 1.1, wall: true }] },
  { id: 'wall', items: [
    { id: 'window', cost: 0, s: 1, wall: true }, { id: 'frame', cost: 0, s: 0.7, wall: true }, { id: 'shelf', cost: 2, s: 0.8, wall: true },
    { id: 'clock', cost: 3, s: 0.6, wall: true }, { id: 'garland', cost: 3, s: 1, wall: true }, { id: 'mirror', cost: 4, s: 0.75, wall: true },
  ] },
  { id: 'toys', items: [
    { id: 'teddy', cost: 0, s: 0.6 }, { id: 'yumoriMini', cost: 0, s: 0.6 }, { id: 'teacup', cost: 0, s: 0.45 }, { id: 'bunny', cost: 2, s: 0.55 },
    { id: 'balloon', cost: 2, s: 0.6 }, { id: 'cupcake', cost: 2, s: 0.45 }, { id: 'drum', cost: 3, s: 0.55 }, { id: 'starJar', cost: 4, s: 0.5 },
  ] },
];

export const ROOM_ITEMS = ROOM_CATS.flatMap((c) => c.items);
export const roomItem = (id: string) => ROOM_ITEMS.find((i) => i.id === id);

export const THEMES = [
  { id: 'peach', cost: 0, wall: '#ffe8dc', wall2: '#ffd9c8', floor: '#f3c98b', floor2: '#e9b26b' },
  { id: 'mint', cost: 0, wall: '#e3f8ee', wall2: '#cdf1df', floor: '#f6dcb4', floor2: '#ebc896' },
  { id: 'lavender', cost: 4, wall: '#efe6ff', wall2: '#e0d2ff', floor: '#e8d6c4', floor2: '#d9c0a8' },
  { id: 'sky', cost: 4, wall: '#e2f3ff', wall2: '#cfe8ff', floor: '#f3e2c4', floor2: '#e4cca4' },
  { id: 'sakura', cost: 6, wall: '#ffe6ef', wall2: '#ffd6e4', floor: '#f6d0c0', floor2: '#ecb8a4' },
  { id: 'night', cost: 6, wall: '#5b4f9a', wall2: '#4f4390', floor: '#8a7396', floor2: '#76617f' },
  // exclusive (secret codes & seasonal events)
  { id: 'royal', cost: 0, special: 'royal', wall: '#fff6dc', wall2: '#ffeeb8', floor: '#e9c98b', floor2: '#dcb46b' },
  { id: 'mochi', cost: 0, special: 'bunny', wall: '#fff6f9', wall2: '#ffe6ef', floor: '#f3dccd', floor2: '#e9c8b4' },
  { id: 'studio', cost: 0, special: 'artisan', wall: '#fbe6d8', wall2: '#f6d4be', floor: '#d99a72', floor2: '#c9845c' },
  { id: 'starry', cost: 0, special: 'starlight', wall: '#3f3a7a', wall2: '#352f6c', floor: '#6f6aa8', floor2: '#5e5996' },
  { id: 'snowy', cost: 0, special: 'winter', wall: '#eef7ff', wall2: '#dcefff', floor: '#cfe1f2', floor2: '#b9d1e8' },
  { id: 'ramadan', cost: 0, special: 'ramadan', wall: '#d6f3ec', wall2: '#bfe9df', floor: '#e9cf98', floor2: '#dcbb7a' },
] as { id: string; cost: number; special?: string; wall: string; wall2: string; floor: string; floor2: string }[];

/** creative milestones: one-time star gifts for big rooms */
export const ROOM_MILESTONES = [5, 12, 20];
