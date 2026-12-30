import { newMail, type MailSave } from '../post/mail';
import { loadJSON, mergeDefaults, saveJSON } from './storage';
import type { Lang } from '../translations';

export type MemoryLevel = 'easy' | 'normal' | 'hard';
export type SkyId = 'day' | 'sunset' | 'night';
export type WeatherId = 'clear' | 'petals' | 'snow' | 'fireflies';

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
  weather?: WeatherId;
  items: GardenItem[];
  createdAt: number;
  updatedAt: number;
}

export interface GardenDraft {
  /** id of the saved garden being edited, null for a new one */
  editingId: string | null;
  name: string;
  sky: SkyId;
  weather?: WeatherId;
  items: GardenItem[];
  dirty: boolean;
}

export interface SavedRoom {
  id: string;
  name: string;
  theme: string;
  items: GardenItem[];
  /** lights switched off (cozy night mode) */
  night?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Outfit {
  id: string;
  /** slot -> item id, `tint:<slot>` -> dye id, bg -> backdrop id */
  items: Record<string, string | null>;
  createdAt: number;
}

export interface RhythmBest {
  score: number;
  acc: number;
  combo: number;
  rank: string;
}

export interface Progress {
  version: number;
  /** lifetime stars ever earned (drives badges & world level) */
  totalStarsEarned: number;
  /** stars spent in shops; balance = totalStarsEarned - starsSpent */
  starsSpent: number;
  /** one-time reward keys -> timestamp, makes rewards idempotent */
  claimed: Record<string, number>;
  /** unlocked world locations -> timestamp */
  locations: Record<string, number>;
  yumori: { hellos: number; dizzy: number; naps: number };
  badges: Record<string, number>;
  played: string[];
  memory: {
    /** Card Adventure: stage number -> best stars */
    adv?: Record<string, number>;
    /** wins against Yumori per mood, two-player games, and the last players */
    duel?: { wins?: { sleepy?: number; cheery?: number; focused?: number }; two?: number; names?: string[]; faces?: string[] };
    wins: number;
    best: Partial<Record<MemoryLevel, { moves: number; time: number; stars: number }>>;
    /** chosen card deck */
    deck: string;
    /** chosen card back and the ones bought */
    back?: string;
    backs?: string[];
    bestCombo: number;
    golden: number;
    dailyDone: number;
  };
  stars: {
    /** star pictures drawn, as scene:mode */
    sky?: string[];
    scenes: Record<string, { done: boolean; best: number }>;
    /** best finding time per scene, seconds */
    bestTime: Record<string, number>;
    /** twilight (flashlight) mode clears: scene -> best seconds */
    twilight: Record<string, number>;
    shooting: number;
  };
  feed: {
    fed: number; foodsTried: string[]; expressions: string[]; pets: number; naps: number; friendship: number;
    /** secret food pairs discovered */
    combos: string[];
    wishes: number;
    wishDay: string;
    wishToday: number;
  };
  garden: { saves: number; maxItems: number; gardens: SavedGarden[]; draft: GardenDraft | null; wishes?: number; watered?: number; /** animals who visited: on how many days, and the last one */ guests?: Record<string, { n: number; day: string }> };
  messages: { seen: number[]; favorites: number[]; /** greeting cards sent */ cards?: number; /** letters from friends */ mail?: MailSave; /** finished breathing minutes */ breaths?: number; /** stamps in the album */ stamps?: string[]; /** stars folded, jars filled, own letters opened */ notes?: number; jars?: number; opened?: number };
  daily: {
    lastGift: string | null;
    missionDate: string | null;
    missionProgress: Record<string, number>;
    missionClaimed: string[];
    bonusClaimed: boolean;
    gamesToday: string[];
    visitDays: number;
    lastVisit: string | null;
  };
  puzzle: { done: string[]; best: Record<string, number>; hardDone: number; completions: number; /** surprises found in the living pictures */ secrets?: Record<string, number[]>;
    /** finished with spinning pieces / without the preview picture */
    spinDone: number; blindDone: number };
  catcher: { best: number; plays: number; totalCaught: number; special: Record<string, number>; basket: string;
    /** basket trail, Classic sky, and whether Yumori wears the Dress Up favourite */
    look?: { trail?: string; sky?: string; outfit?: boolean }; owned?: string[];
    journey?: { best: number; wins: number; words: number; plays: number; friends: number };
    /** giant clouds that were made to laugh, with the best star rating */
    giants?: Record<string, { wins: number; best: number }> };
  dress: { owned: string[]; /** last dye used on each piece */ tints?: Record<string, string>; current: Record<string, string | null>; saved: Outfit[]; favorite: Outfit | null; tried: string[]; shows?: number; showBest?: number; showWins?: number; /** well-timed poses in the fashion show */ poses?: number };
  cafe: { served: number; perfect: number; cafeStars: number; customers: string[]; recipes: string[]; bestShift: number; shifts: number; happy: number };
  room: { owned: string[]; themes: string[]; rooms: SavedRoom[]; saves: number; maxItems: number; wishes?: number; acts?: string[]; /** little scenes seen while visiting */ moments?: string[]; draft: (Omit<SavedRoom, 'createdAt' | 'updatedAt' | 'id'> & { editingId: string | null; dirty: boolean }) | null };
  stack: { best: number; bestStreak: number; plays: number; /** cake orders: guests served in one go, and in total */ orders?: { best: number; served: number }; design: string; challenges: string[]; berries?: number; tallest?: number; look?: Partial<Record<'cream' | 'sprinkle' | 'topper' | 'plate' | 'scene', string>>; decoOwned?: string[] };
  seek: { cleared: Record<string, number>; found: string[]; yumoriFound: number; bestTime: Record<string, number>;
    /** detective cases solved per place, and how many without a wrong guess or hint */
    cases?: Record<string, number>; sharp?: number };
  rhythm: { best: Record<string, RhythmBest>; cleared: string[]; fullCombos: number; parades: number;
    /** instruments, note shape, stage and marchers the player chose */
    look?: Partial<Record<'pad0' | 'pad1' | 'pad2' | 'note' | 'stage' | 'march', string>>; owned?: string[] };
  /** exclusive items from packaging codes and seasonal events */
  extras: {
    /** unlocked item keys such as 'dress:bunnyEars', 'cake:mochi', 'basket:royal', 'theme:snowy' */
    items: string[];
    /** pack id -> time unlocked */
    packs: Record<string, number>;
    /** fingerprints of codes redeemed on this device -> time */
    codes: Record<string, number>;
    /** event instance id (e.g. winter-2026) -> stars collected during it */
    events: Record<string, number>;
  };
}

export type AudioCategory = 'music' | 'character' | 'sfx';

export interface Settings {
  lang: Lang;
  /** background music on/off (original toggle) */
  music: boolean;
  /** game sound effects on/off (original toggle) */
  sfx: boolean;
  character: boolean;
  volume: Record<AudioCategory, number>;
  installDismissed: number;
}

export const DEFAULT_VOLUME: Record<AudioCategory, number> = { music: 0.8, character: 0.8, sfx: 0.8 };

export const PROGRESS_VERSION = 2;

export const defaultProgress = (): Progress => ({
  version: PROGRESS_VERSION,
  totalStarsEarned: 0,
  starsSpent: 0,
  claimed: {},
  locations: {},
  yumori: { hellos: 0, dizzy: 0, naps: 0 },
  badges: {},
  played: [],
  memory: { wins: 0, best: {}, deck: 'sweet', bestCombo: 0, golden: 0, dailyDone: 0 },
  stars: { scenes: {}, bestTime: {}, twilight: {}, shooting: 0 },
  feed: { fed: 0, foodsTried: [], expressions: ['idle'], pets: 0, naps: 0, friendship: 0, combos: [], wishes: 0, wishDay: '', wishToday: 0 },
  garden: { saves: 0, maxItems: 0, gardens: [], draft: null, wishes: 0, watered: 0 },
  messages: { seen: [], favorites: [], cards: 0, mail: newMail(), breaths: 0, stamps: [], notes: 0, jars: 0, opened: 0 },
  daily: { lastGift: null, missionDate: null, missionProgress: {}, missionClaimed: [], bonusClaimed: false, gamesToday: [], visitDays: 0, lastVisit: null },
  puzzle: { done: [], best: {}, hardDone: 0, completions: 0, spinDone: 0, blindDone: 0 },
  catcher: { best: 0, plays: 0, totalCaught: 0, special: {}, basket: 'classic' },
  dress: { owned: [], current: {}, saved: [], favorite: null, tried: [] },
  cafe: { served: 0, perfect: 0, cafeStars: 0, customers: [], recipes: [], bestShift: 0, shifts: 0, happy: 0 },
  room: { owned: [], themes: ['peach'], rooms: [], saves: 0, maxItems: 0, draft: null },
  stack: { best: 0, bestStreak: 0, plays: 0, design: 'strawberry', challenges: [] },
  seek: { cleared: {}, found: [], yumoriFound: 0, bestTime: {} },
  rhythm: { best: {}, cleared: [], fullCombos: 0, parades: 0 },
  extras: { items: [], packs: {}, codes: {}, events: {} },
});

export const defaultSettings = (): Settings => ({
  lang: 'en' as Lang,
  music: true,
  sfx: true,
  character: true,
  volume: { ...DEFAULT_VOLUME },
  installDismissed: 0,
});

/**
 * Versioned, backward-compatible load. v1 saves (the first release) are
 * merged onto the v2 defaults: every old field keeps its value, new fields
 * appear empty. Nothing is ever deleted.
 */
export function migrateProgress(raw: unknown): Progress {
  const p = mergeDefaults(defaultProgress(), raw);
  if (!p.version || p.version < PROGRESS_VERSION) p.version = PROGRESS_VERSION;
  if (!Number.isFinite(p.starsSpent) || p.starsSpent < 0) p.starsSpent = 0;
  if (!Number.isFinite(p.totalStarsEarned) || p.totalStarsEarned < 0) p.totalStarsEarned = 0;
  return p;
}

/** spendable stars, never negative */
export const starBalance = (p: Progress) => Math.max(0, p.totalStarsEarned - p.starsSpent);

export const loadProgress = () => migrateProgress(loadJSON<unknown>('progress', null));
export const saveProgress = (p: Progress) => saveJSON('progress', p);
export const loadSettings = () => mergeDefaults(defaultSettings(), loadJSON<unknown>('settings', null));
export const saveSettings = (s: Settings) => saveJSON('settings', s);

export const todayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
