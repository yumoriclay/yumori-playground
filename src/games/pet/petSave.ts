import { loadJSON, mergeDefaults, saveJSON } from '../../services/storage';
import type { Progress } from '../../services/progress';
import { ROOMS, SLEEPWEAR, WEAR_IDS, type Pot } from './house';
import { fixDaily, newDaily, type DailySave } from './daily';
import { fixLooks, type HouseLooks } from './decor';
import { fixTricks, newTricks, type TrickSave } from './tricks/trickData';
import { fixFarm, newFarm, type FarmSave } from './farm';
import { fixClinic, newClinic, type ClinicSave } from './clinic';
import { FAVORITES, type ActivityId, type NeedId, type PetCounters, type SlotId, xpAtLevel } from './petData';

/**
 * Yumori's Home keeps its own save (localStorage key `pet`), separate from the
 * playground progress. Versioned; unknown/invalid data falls back to defaults.
 */
export const PET_VERSION = 1;

export interface PetSave {
  version: number;
  /** 0..100, higher is better (hunger = how full the tummy is) */
  needs: Record<NeedId, number>;
  /** last time the needs were brought up to date */
  updatedAt: number;
  asleep: boolean;
  xp: number;
  /** care points — Yumori's Home currency */
  care: number;
  careEarned: number;
  foods: string[];
  favorites: string[];
  /** owned walls, floors and decorations */
  owned: string[];
  room: { wall: string; floor: string; slots: Partial<Record<SlotId, string | null>> };
  memories: Record<string, number>;
  achievements: Record<string, number>;
  activities: Partial<Record<ActivityId, { plays: number; best: number }>>;
  counters: PetCounters;
  lastVisit: number;
  visits: number;
  /** the house (added later; older saves get the defaults) */
  house: HouseSave;
}

export interface HouseSave {
  room: number;
  seen: number[];
  lamp: boolean;
  dark: boolean;
  pajama: boolean;
  blanket: boolean;
  story: boolean;
  /** how clean the teeth are, 0..100 */
  teeth: number;
  /** crumbs on the cheeks, 0..3 */
  mess: number;
  pots: Pot[];
  /** home clothes (see wear.tsx) and pieces from Dress Up; `pajama` follows `wear` */
  wear: string | null;
  dayWear: string | null;
  sleepWear: string;
  outfit: Record<string, string | null>;
  clinic: ClinicSave;
  farm: FarmSave;
  /** presents, requests and stickers */
  daily: DailySave;
  /** decorations per room (the bedroom keeps its own in `room`) */
  looks: HouseLooks;
  tricks: TrickSave;
}

const ZERO: PetCounters = {
  pats: 0, pinches: 0, tickles: 0, hands: 0, strokes: 0, carries: 0, taps: 0, feeds: 0, drinks: 0,
  baths: 0, naps: 0, sneezes: 0, faints: 0, activities: 0, wishes: 0,
  brushes: 0, stories: 0, blooms: 0, highJumps: 0, kicks: 0, checkups: 0, cures: 0, puddles: 0, harvests: 0, palCare: 0, swings: 0, photos: 0, requests: 0, stickers: 0, gifts: 0, tricks: 0, shows: 0,
};

export const defaultPet = (): PetSave => ({
  version: PET_VERSION,
  needs: { hunger: 70, happy: 75, energy: 80, clean: 85, love: 60 },
  updatedAt: Date.now(),
  asleep: false,
  xp: 0,
  care: 10,
  careEarned: 10,
  foods: [],
  favorites: [],
  owned: ['wall:peach', 'floor:wood', 'decor:rugRound', 'decor:frame'],
  room: { wall: 'peach', floor: 'wood', slots: { rug: 'rugRound', wall: 'frame' } },
  memories: {},
  achievements: {},
  activities: {},
  counters: { ...ZERO },
  lastVisit: 0,
  visits: 0,
  house: { room: 0, seen: [0], lamp: true, dark: false, pajama: false, blanket: false, story: false, teeth: 80, mess: 0, wear: null, dayWear: null, sleepWear: 'moonPj', outfit: {}, tricks: newTricks(), clinic: newClinic(), farm: newFarm(), daily: newDaily(), looks: {}, pots: [{ stage: 0, at: 0 }, { stage: 1, at: 0 }, { stage: 2, at: 0 }] },
});

const clamp = (v: number) => Math.max(0, Math.min(100, Number.isFinite(v) ? v : 50));

/** gentle decay per hour away; needs never drop below FLOOR so Yumori is never miserable */
const DECAY: Record<NeedId, number> = { hunger: 5, happy: 3, energy: 3, clean: 2, love: 2 };
const FLOOR = 22;

/** bring the needs up to date for the time that passed (capped, gentle, never punishing) */
export function settleNeeds(s: PetSave, now = Date.now()): PetSave {
  const hours = Math.min(48, Math.max(0, (now - (s.updatedAt || now)) / 3600000));
  if (hours < 0.002) return s;
  const needs = { ...s.needs };
  (Object.keys(DECAY) as NeedId[]).forEach((k) => {
    if (k === 'energy' && s.asleep) needs.energy = clamp(needs.energy + hours * 40);
    else if (needs[k] > FLOOR) needs[k] = Math.max(FLOOR, clamp(needs[k] - DECAY[k] * hours));
  });
  // a long nap ends by itself
  const asleep = s.asleep && needs.energy < 100;
  return { ...s, needs, asleep, updatedAt: now };
}

/** first time: carry over what the player already shared with Yumori in the old Feed game */
export function petFromOldFeed(p: Progress): PetSave {
  const d = defaultPet();
  const f = p.feed;
  const friendship = f?.friendship ?? 0;
  if (!friendship && !f?.fed) return d;
  const oldLevel = Math.floor(friendship / 10) + 1;
  return {
    ...d,
    xp: xpAtLevel(Math.min(oldLevel, 12)) + (friendship % 10) * 3,
    care: d.care + Math.min(200, friendship * 2),
    careEarned: d.careEarned + Math.min(200, friendship * 2),
    foods: [...new Set(f.foodsTried ?? [])],
    favorites: (f.foodsTried ?? []).filter((x) => FAVORITES.includes(x)),
    memories: {
      firstHello: Date.now(),
      ...(f.fed ? { firstFeed: Date.now() } : {}),
      ...(f.naps ? { firstNap: Date.now() } : {}),
      ...(f.pets ? { firstPat: Date.now() } : {}),
      ...((f.combos ?? []).length ? { secretPair: Date.now() } : {}),
      ...((f.wishes ?? 0) > 0 ? { wishGranted: Date.now() } : {}),
    },
    counters: { ...ZERO, pats: f.pets ?? 0, feeds: f.fed ?? 0, naps: f.naps ?? 0, wishes: f.wishes ?? 0 },
  };
}

export function loadPet(progress: Progress): PetSave {
  const raw = loadJSON<unknown>('pet', null);
  if (raw === null || typeof raw !== 'object') return petFromOldFeed(progress);
  const s = mergeDefaults(defaultPet(), raw);
  const old = (raw as Partial<PetSave>).house;
  // the garden was built between the yard (5) and the clinic, which moved up one door
  const moved = !!old && typeof old === 'object' && !old.farm;
  (Object.keys(s.needs) as NeedId[]).forEach((k) => (s.needs[k] = clamp(s.needs[k])));
  if (!Number.isFinite(s.care) || s.care < 0) s.care = 0;
  if (!Number.isFinite(s.xp) || s.xp < 0) s.xp = 0;
  if (!Array.isArray(s.foods)) s.foods = [];
  if (!Array.isArray(s.favorites)) s.favorites = [];
  if (!Array.isArray(s.owned)) s.owned = defaultPet().owned;
  const h = s.house;
  h.room = Number.isInteger(h.room) ? Math.max(0, Math.min(ROOMS.length - 1, h.room)) : 0;
  if (moved && old.room === 6) h.room = ROOMS.length - 1;
  h.teeth = clamp(h.teeth);
  if (!Array.isArray(h.seen)) h.seen = [];
  if (moved) h.seen = h.seen.map((n) => (n === 6 ? 7 : n));
  if (!Array.isArray(h.pots) || h.pots.length !== 3 || h.pots.some((q) => !q || !Number.isFinite(q.stage) || !Number.isFinite(q.at))) h.pots = defaultPet().house.pots;
  // pajamas from before the wardrobe existed
  if (h.pajama && !h.wear) h.wear = 'moonPj';
  if (h.wear && !WEAR_IDS.includes(h.wear)) h.wear = null;
  if (!SLEEPWEAR.includes(h.sleepWear)) h.sleepWear = 'moonPj';
  if (h.dayWear && !WEAR_IDS.includes(h.dayWear)) h.dayWear = null;
  h.pajama = !!h.wear && SLEEPWEAR.includes(h.wear);
  if (!h.outfit || typeof h.outfit !== 'object') h.outfit = {};
  h.clinic = fixClinic(h.clinic);
  // plain copy: the starter plants must not be mixed into a saved garden
  h.farm = fixFarm(old?.farm ?? newFarm());
  h.looks = fixLooks(old?.looks);
  h.tricks = fixTricks(old?.tricks);
  h.daily = fixDaily(old?.daily, s.counters, Object.keys(h.farm.buddies).length > 0);
  s.version = PET_VERSION;
  return s;
}

export const savePet = (s: PetSave) => saveJSON('pet', s);
