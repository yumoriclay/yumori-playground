import type { Progress } from '../services/progress';
import { todayKey } from '../services/progress';

/* ------------------------------------------------------------------ */
/*  Locations of Yumori's Little World                                 */
/* ------------------------------------------------------------------ */

export type LocationId = 'village' | 'garden' | 'bakery' | 'sky' | 'cozy';

export interface LocationDef {
  id: LocationId;
  /** lifetime stars needed to wake this place up */
  need: number;
  art: string;
  keepsake: string;
  bg: string;
  accent: string;
}

export const LOCATIONS: LocationDef[] = [
  { id: 'village', need: 0, art: 'mushroomHouse', keepsake: 'mushroomLav', bg: 'linear-gradient(160deg,#ffe0ec,#ffd6e4 55%,#e7dcff)', accent: '#ff8fb1' },
  { id: 'garden', need: 0, art: 'treeSakura', keepsake: 'clover', bg: 'linear-gradient(160deg,#d8f5e7,#c4f0dc 55%,#d6f3f4)', accent: '#5fc49a' },
  { id: 'bakery', need: 12, art: 'cupcake', keepsake: 'cookie', bg: 'linear-gradient(160deg,#fff3c4,#ffe6b8 55%,#ffd6e4)', accent: '#e9a23b' },
  { id: 'sky', need: 30, art: 'moon', keepsake: 'starJar', bg: 'linear-gradient(160deg,#d9d0ff,#c2b6f5 55%,#cfeffa)', accent: '#8f7bd6' },
  { id: 'cozy', need: 55, art: 'lamp', keepsake: 'teddy', bg: 'linear-gradient(160deg,#ffe3d6,#ffd8c2 55%,#f3e2ff)', accent: '#e58a6f' },
];

export const locationUnlocked = (p: Progress, id: LocationId) => p.totalStarsEarned >= (LOCATIONS.find((l) => l.id === id)?.need ?? 0);

/* ------------------------------------------------------------------ */
/*  World level: grows with lifetime stars                             */
/* ------------------------------------------------------------------ */

const LEVEL_AT = [0, 5, 12, 20, 30, 42, 55, 70, 90, 115, 145, 180, 220, 270, 330, 400];

export function worldLevel(lifetime: number) {
  let lvl = 1;
  for (let i = 0; i < LEVEL_AT.length; i++) if (lifetime >= LEVEL_AT[i]) lvl = i + 1;
  if (lifetime >= LEVEL_AT[LEVEL_AT.length - 1]) lvl += Math.floor((lifetime - LEVEL_AT[LEVEL_AT.length - 1]) / 80);
  const from = LEVEL_AT[lvl - 1] ?? LEVEL_AT[LEVEL_AT.length - 1] + (lvl - LEVEL_AT.length) * 80;
  const to = LEVEL_AT[lvl] ?? from + 80;
  return { level: lvl, from, to, pct: Math.min(1, (lifetime - from) / Math.max(1, to - from)) };
}

/* ------------------------------------------------------------------ */
/*  Daily missions                                                     */
/* ------------------------------------------------------------------ */

export type MissionEvent =
  | 'play' | 'stars' | 'puzzle' | 'cafe' | 'hidden' | 'catch' | 'stack' | 'rhythm'
  | 'feed' | 'memory' | 'create' | 'dress' | 'hello' | 'findStar';

export interface MissionDef {
  id: string;
  event: MissionEvent;
  goal: number;
  reward: number;
  art: string;
}

export const MISSIONS: MissionDef[] = [
  { id: 'play1', event: 'play', goal: 1, reward: 2, art: 'signpost' },
  { id: 'play3', event: 'play', goal: 3, reward: 3, art: 'rainbow' },
  { id: 'stars5', event: 'stars', goal: 5, reward: 2, art: 'star' },
  { id: 'puzzle1', event: 'puzzle', goal: 1, reward: 2, art: 'puzzlePiece' },
  { id: 'cafe3', event: 'cafe', goal: 3, reward: 2, art: 'teacup' },
  { id: 'hidden5', event: 'hidden', goal: 5, reward: 2, art: 'magnifier' },
  { id: 'catch25', event: 'catch', goal: 25, reward: 2, art: 'basket' },
  { id: 'stack8', event: 'stack', goal: 8, reward: 2, art: 'cake' },
  { id: 'rhythm1', event: 'rhythm', goal: 1, reward: 2, art: 'musicNote' },
  { id: 'feed3', event: 'feed', goal: 3, reward: 1, art: 'strawberry' },
  { id: 'memory1', event: 'memory', goal: 1, reward: 2, art: 'flower' },
  { id: 'create1', event: 'create', goal: 1, reward: 2, art: 'tulip' },
  { id: 'dress3', event: 'dress', goal: 3, reward: 1, art: 'ribbon' },
  { id: 'hello5', event: 'hello', goal: 5, reward: 1, art: 'heart' },
  { id: 'findStar8', event: 'findStar', goal: 8, reward: 2, art: 'sparkle' },
];

export const MISSION_BONUS = 3;

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** three missions per day, the same for the whole day, always one "play" mission */
export function missionsFor(date: string): MissionDef[] {
  let seed = hash(date);
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const plays = MISSIONS.filter((m) => m.event === 'play');
  const rest = MISSIONS.filter((m) => m.event !== 'play');
  const pick: MissionDef[] = [plays[Math.floor(rnd() * plays.length)]];
  while (pick.length < 3) {
    const m = rest[Math.floor(rnd() * rest.length)];
    if (!pick.includes(m)) pick.push(m);
  }
  return pick;
}

/** roll the daily block over to today (idempotent; keeps progress within the same day) */
export function ensureDaily(p: Progress, date = todayKey()): Progress {
  const d = p.daily;
  if (d.missionDate === date && d.lastVisit === date) return p;
  const visitDays = d.lastVisit === date ? d.visitDays : d.visitDays + 1;
  if (d.missionDate === date) return { ...p, daily: { ...d, lastVisit: date, visitDays } };
  return {
    ...p,
    daily: { ...d, missionDate: date, missionProgress: {}, missionClaimed: [], bonusClaimed: false, gamesToday: [], lastVisit: date, visitDays },
  };
}

/** apply a gameplay event to today's mission counters */
export function applyEvent(p0: Progress, ev: MissionEvent, n = 1, game?: string): Progress {
  const p = ensureDaily(p0);
  const d = p.daily;
  if (ev === 'play') {
    const g = game ?? 'any';
    if (d.gamesToday.includes(g)) return p;
    const gamesToday = [...d.gamesToday, g];
    return { ...p, daily: { ...d, gamesToday, missionProgress: { ...d.missionProgress, play: gamesToday.length } } };
  }
  return { ...p, daily: { ...d, missionProgress: { ...d.missionProgress, [ev]: (d.missionProgress[ev] ?? 0) + n } } };
}

export const missionValue = (p: Progress, m: MissionDef) => Math.min(m.goal, p.daily.missionProgress[m.event] ?? 0);
