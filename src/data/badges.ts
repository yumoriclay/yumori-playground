import type { Progress } from '../services/progress';
import { FOODS } from './foods';
import { SCENES } from '../games/stars/scenes';
import { ALL_EXPRESSIONS } from '../components/Yumori';

export interface BadgeDef {
  id: string;
  art: string;
  color: string;
  check: (p: Progress) => boolean;
}

export const BADGES: BadgeDef[] = [
  { id: 'firstStar', art: 'sparkle', color: '#fff0a8', check: (p) => p.totalStarsEarned >= 1 },
  { id: 'dreamStar', art: 'star', color: '#fff0a8', check: (p) => SCENES.every((s) => p.stars.scenes[s.id]?.done) },
  { id: 'sweetBloom', art: 'flower', color: '#ffd6e4', check: (p) => p.memory.wins >= 1 },
  { id: 'memoryMaster', art: 'cupcake', color: '#e7dcff', check: (p) => !!p.memory.best.hard },
  { id: 'mushroomFriend', art: 'mushroom', color: '#ffd6e4', check: (p) => p.feed.fed >= 10 },
  { id: 'treatTaster', art: 'strawberry', color: '#ffe3d6', check: (p) => FOODS.every((f) => p.feed.foodsTried.includes(f.id)) },
  { id: 'sleepyYumori', art: 'moon', color: '#e7dcff', check: (p) => p.feed.naps >= 1 },
  { id: 'littleGarden', art: 'tulip', color: '#d8f5e7', check: (p) => p.garden.saves >= 1 },
  { id: 'bloomArtist', art: 'treeSakura', color: '#ffd6e4', check: (p) => p.garden.maxItems >= 15 },
  { id: 'kindWords', art: 'heart', color: '#ffd6e4', check: (p) => p.messages.seen.length >= 10 },
  { id: 'explorer', art: 'signpost', color: '#d6f3f4', check: (p) => ['memory', 'stars', 'feed', 'garden'].every((g) => p.played.includes(g)) },
  { id: 'starCollector', art: 'rainbow', color: '#fff0a8', check: (p) => p.totalStarsEarned >= 50 },
  { id: 'faceFriend', art: 'yumoriMini', color: '#ffe3d6', check: (p) => ALL_EXPRESSIONS.every((e) => p.feed.expressions.includes(e)) },
];
