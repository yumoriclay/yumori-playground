import type { NeedId } from './petData';

/** The rooms of Yumori's house, left to right. Pure data. */
export type RoomId = 'living' | 'kitchen' | 'bath' | 'bed' | 'play' | 'garden' | 'clinic';
/** `x` is where Yumori likes to stand, so it does not hide what can be tapped */
export const ROOMS: { id: RoomId; art: string; x: number; need?: NeedId }[] = [
  { id: 'living', art: 'sofa', x: 0.5, need: 'love' },
  { id: 'kitchen', art: 'strawberry', x: 0.5, need: 'hunger' },
  { id: 'bath', art: 'bubble', x: 0.7, need: 'clean' },
  { id: 'bed', art: 'moon', x: 0.74, need: 'energy' },
  { id: 'play', art: 'ball', x: 0.7, need: 'happy' },
  { id: 'garden', art: 'tulip', x: 0.66 },
  // added last, so rooms saved by number stay the same
  { id: 'clinic', art: 'medkit', x: 0.66 },
];
export const roomIndex = (id: RoomId) => ROOMS.findIndex((r) => r.id === id);
export const roomFor = (n: NeedId): RoomId => ROOMS.find((r) => r.need === n)!.id;

/** things Yumori can sit, lie, bounce or swing on. `x` is 0..1 inside the room; heights in stage percent / units */
export type SpotId = 'sofa' | 'tub' | 'bed' | 'tramp' | 'swing' | 'exam';
export const SPOTS: Record<SpotId, { room: RoomId; x: number; half: number }> = {
  sofa: { room: 'living', x: 0.3, half: 0.2 },
  tub: { room: 'bath', x: 0.5, half: 0.24 },
  bed: { room: 'bed', x: 0.34, half: 0.24 },
  tramp: { room: 'play', x: 0.4, half: 0.22 },
  swing: { room: 'garden', x: 0.64, half: 0.18 },
  exam: { room: 'clinic', x: 0.46, half: 0.24 },
};
/** the floor line for feet, as a part of the stage height */
export const FEET = 0.05;
/** height of each seat above the feet line: [part of stage height, units] */
export const SEAT: Record<SpotId, [number, number]> = {
  sofa: [0.15, 8.5], tub: [0.04, 3.5], bed: [0.07, 9], tramp: [0.04, 12.5], swing: [0.17, 0], exam: [0.02, 16.5],
};

export type ToolId = 'brush' | 'soap' | 'shampoo' | 'shower' | 'towel' | 'dryer' | 'napkin' | 'can' | 'blanket'
  | 'thermo' | 'stetho' | 'torch' | 'cotton' | 'pad' | 'syrup' | 'plaster';
export const BATH_TOOLS: ToolId[] = ['brush', 'soap', 'shampoo', 'shower', 'towel', 'dryer'];

/** foam in the mascot's own drawing coordinates (200 × 220) */
export interface Suds { id: number; x: number; y: number; r: number; cap: boolean }
export interface BathState { suds: Suds[]; body: number; hair: number; wet: number; brush: number }
export const cleanBath = (): BathState => ({ suds: [], body: 0, hair: 0, wet: 0, brush: 0 });

/** which hint to show: always the next sensible step */
export function bathTip(b: BathState, teeth: number): string {
  if (b.brush > 0 && b.brush < 100) return 'brushing';
  if (b.suds.length) {
    if (b.body < 100) return 'soapMore';
    if (b.hair < 100) return 'shampoo';
    return 'rinse';
  }
  if (b.wet > 0) return b.body >= 100 || b.hair >= 100 ? 'dry' : 'wetOnly';
  if (teeth < 60) return 'teeth';
  return 'start';
}

/** bedtime: every cosy detail makes the sleep better (0..5) */
export interface Bedtime { pajama: boolean; story: boolean; blanket: boolean; dark: boolean; teeth: boolean }
export const comfort = (b: Bedtime) => [b.pajama, b.story, b.blanket, b.dark, b.teeth].filter(Boolean).length;

/** flower pots: minutes to wait after watering before the next drink helps */
export const GROW_WAIT = [0, 1, 10, 0];
export interface Pot { stage: number; at: number }
export const potReady = (p: Pot, now = Date.now()) => p.stage < 3 && now - p.at >= (GROW_WAIT[p.stage] ?? 0) * 60000;

export const SWEET_TEETH = 14;
export const STORIES = 4;

/** ids of the home clothes drawn in wear.tsx (kept here so the save does not need the drawings) */
export const SLEEPWEAR = ['moonPj', 'berryPj', 'bunnySuit'];
export const WEAR_IDS = [...SLEEPWEAR, 'bathrobe', 'sweater', 'raincoat', 'yukata', 'doctor'];
