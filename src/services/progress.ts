import { loadJSON, mergeDefaults, saveJSON } from './storage';
import type { Lang } from '../translations';

export type MemoryLevel = 'easy' | 'normal' | 'hard';
export type SkyId = 'day' | 'sunset' | 'night';

export interface GardenItem {
  uid: string;
  type: string;
  x: number;
  y: number;
  s: number;
  flip: boolean;
}

export interface SavedGarden {
  id: string;
  name: string;
  sky: SkyId;
  items: GardenItem[];
  createdAt: number;
  updatedAt: number;
}

export interface GardenDraft {
  /** id of the saved garden being edited, null for a new one */
  editingId: string | null;
  name: string;
  sky: SkyId;
  items: GardenItem[];
  dirty: boolean;
}

export interface Progress {
  version: 1;
  totalStarsEarned: number;
  badges: Record<string, number>;
  played: string[];
  memory: { wins: number; best: Partial<Record<MemoryLevel, { moves: number; time: number; stars: number }>> };
  stars: { scenes: Record<string, { done: boolean; best: number }> };
  feed: { fed: number; foodsTried: string[]; expressions: string[]; pets: number; naps: number; friendship: number };
  garden: { saves: number; maxItems: number; gardens: SavedGarden[]; draft: GardenDraft | null };
  messages: { seen: number[]; favorites: number[] };
  daily: { lastGift: string | null };
}

export interface Settings {
  lang: Lang;
  music: boolean;
  sfx: boolean;
  installDismissed: number;
}

export const defaultProgress = (): Progress => ({
  version: 1,
  totalStarsEarned: 0,
  badges: {},
  played: [],
  memory: { wins: 0, best: {} },
  stars: { scenes: {} },
  feed: { fed: 0, foodsTried: [], expressions: ['idle'], pets: 0, naps: 0, friendship: 0 },
  garden: { saves: 0, maxItems: 0, gardens: [], draft: null },
  messages: { seen: [], favorites: [] },
  daily: { lastGift: null },
});

export const defaultSettings = (): Settings => ({ lang: 'en' as Lang, music: true, sfx: true, installDismissed: 0 });

export const loadProgress = () => mergeDefaults(defaultProgress(), loadJSON<unknown>('progress', null));
export const saveProgress = (p: Progress) => saveJSON('progress', p);
export const loadSettings = () => mergeDefaults(defaultSettings(), loadJSON<unknown>('settings', null));
export const saveSettings = (s: Settings) => saveJSON('settings', s);

export const todayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
