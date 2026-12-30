import type { Progress } from '../services/progress';
import { FOODS, FOOD_COMBOS } from './foods';
import { SCENES } from '../games/stars/scenes';
import { ALL_EXPRESSIONS } from '../components/Yumori';
import { FIRST_SONGS, PARADE_SONGS, SONGS } from '../games/rhythm/songs';
import { SEEK_LOCATIONS } from '../games/seek/seekData';
import { PACKS, codePacks } from './specials';

export interface BadgeDef {
  id: string;
  art: string;
  color: string;
  check: (p: Progress) => boolean;
  /** optional [current, goal] shown as a progress bar while locked */
  progress?: (p: Progress) => [number, number];
}

/** stars granted when any badge unlocks */
export const BADGE_STARS = 2;

const pr = (cur: number, goal: number): [number, number] => [Math.min(cur, goal), goal];
const GAME_IDS = ['memory', 'stars', 'feed', 'garden', 'puzzle', 'catcher', 'dress', 'cafe', 'room', 'stack', 'seek', 'rhythm'];

/** dyed pieces in a saved outfit */
const tintsIn = (items: Record<string, string | null>) => Object.entries(items).filter(([k, v]) => v && k.startsWith('tint:')).length;

/** friends' letters the player wrote back to */
const answered = (p: Progress) => Object.values(p.messages.mail?.read ?? {}).filter((v) => v > 0).length;

const secretsIn = (p: Progress) => Object.values(p.puzzle.secrets ?? {}).reduce((a, l) => a + l.length, 0);

export const BADGES: BadgeDef[] = [
  // --- original 13 (ids and conditions unchanged) ---
  { id: 'firstStar', art: 'sparkle', color: '#fff0a8', check: (p) => p.totalStarsEarned >= 1 },
  { id: 'dreamStar', art: 'star', color: '#fff0a8', check: (p) => SCENES.every((s) => p.stars.scenes[s.id]?.done), progress: (p) => pr(SCENES.filter((s) => p.stars.scenes[s.id]?.done).length, SCENES.length) },
  { id: 'sweetBloom', art: 'flower', color: '#ffd6e4', check: (p) => p.memory.wins >= 1 },
  { id: 'memoryMaster', art: 'cupcake', color: '#e7dcff', check: (p) => !!p.memory.best.hard },
  { id: 'mushroomFriend', art: 'mushroom', color: '#ffd6e4', check: (p) => p.feed.fed >= 10, progress: (p) => pr(p.feed.fed, 10) },
  { id: 'treatTaster', art: 'strawberry', color: '#ffe3d6', check: (p) => FOODS.every((f) => p.feed.foodsTried.includes(f.id)), progress: (p) => pr(p.feed.foodsTried.length, FOODS.length) },
  { id: 'sleepyYumori', art: 'moon', color: '#e7dcff', check: (p) => p.feed.naps >= 1 },
  { id: 'littleGarden', art: 'tulip', color: '#d8f5e7', check: (p) => p.garden.saves >= 1 },
  { id: 'bloomArtist', art: 'treeSakura', color: '#ffd6e4', check: (p) => p.garden.maxItems >= 15, progress: (p) => pr(p.garden.maxItems, 15) },
  { id: 'kindWords', art: 'heart', color: '#ffd6e4', check: (p) => p.messages.seen.length >= 10, progress: (p) => pr(p.messages.seen.length, 10) },
  { id: 'postFriend', art: 'butterfly', color: '#ffe3d6', check: (p) => (p.messages.cards ?? 0) >= 3, progress: (p) => pr(p.messages.cards ?? 0, 3) },
  { id: 'penPal', art: 'snail', color: '#e7dcff', check: (p) => answered(p) >= 6, progress: (p) => pr(answered(p), 6) },
  { id: 'calmCloud', art: 'cloud', color: '#d6f3f4', check: (p) => (p.messages.breaths ?? 0) >= 3, progress: (p) => pr(p.messages.breaths ?? 0, 3) },
  { id: 'thankful', art: 'starJar', color: '#fff0b0', check: (p) => (p.messages.notes ?? 0) >= 7, progress: (p) => pr(p.messages.notes ?? 0, 7) },
  { id: 'timeLetter', art: 'sunflower', color: '#ffe6b8', check: (p) => (p.messages.opened ?? 0) >= 1, progress: (p) => pr(p.messages.opened ?? 0, 1) },
  { id: 'stampBook', art: 'letter', color: '#ffe0ec', check: (p) => (p.messages.stamps ?? []).length >= 16, progress: (p) => pr((p.messages.stamps ?? []).length, 16) },
  { id: 'explorer', art: 'signpost', color: '#d6f3f4', check: (p) => ['memory', 'stars', 'feed', 'garden'].every((g) => p.played.includes(g)), progress: (p) => pr(['memory', 'stars', 'feed', 'garden'].filter((g) => p.played.includes(g)).length, 4) },
  { id: 'starCollector', art: 'rainbow', color: '#fff0a8', check: (p) => p.totalStarsEarned >= 50, progress: (p) => pr(p.totalStarsEarned, 50) },
  { id: 'faceFriend', art: 'yumoriMini', color: '#ffe3d6', check: (p) => ALL_EXPRESSIONS.every((e) => p.feed.expressions.includes(e)), progress: (p) => pr(p.feed.expressions.length, ALL_EXPRESSIONS.length) },

  // --- Living World expansion ---
  { id: 'firstPlay', art: 'balloon', color: '#ffd6e4', check: (p) => p.played.length >= 1 },
  { id: 'grandTour', art: 'mapScroll', color: '#d6f3f4', check: (p) => GAME_IDS.every((g) => p.played.includes(g)), progress: (p) => pr(GAME_IDS.filter((g) => p.played.includes(g)).length, GAME_IDS.length) },
  { id: 'dailyVisitor', art: 'sun', color: '#fff0a8', check: (p) => p.daily.visitDays >= 3, progress: (p) => pr(p.daily.visitDays, 3) },
  { id: 'puzzleMaster', art: 'puzzlePiece', color: '#ffe3d6', check: (p) => p.puzzle.hardDone >= 1 },
  { id: 'starCatcher', art: 'basket', color: '#e7dcff', check: (p) => p.catcher.best >= 100, progress: (p) => pr(p.catcher.best, 100) },
  { id: 'littleChef', art: 'chefHat', color: '#fff0d6', check: (p) => p.cafe.served >= 20, progress: (p) => pr(p.cafe.served, 20) },
  { id: 'fashionStar', art: 'ribbon', color: '#ffd6e4', check: (p) => p.dress.saved.some((o) => Object.entries(o.items).filter(([k, v]) => v && !k.startsWith('tint:')).length >= 3) },
  { id: 'roomDesigner', art: 'sofa', color: '#ffe8dc', check: (p) => p.room.maxItems >= 12, progress: (p) => pr(p.room.maxItems, 12) },
  { id: 'creativeSoul', art: 'palette', color: '#e7dcff', check: (p) => p.garden.saves + p.room.saves + p.dress.saved.length >= 5, progress: (p) => pr(p.garden.saves + p.room.saves + p.dress.saved.length, 5) },
  { id: 'perfectTiming', art: 'cake', color: '#ffe0ec', check: (p) => p.stack.bestStreak >= 5, progress: (p) => pr(p.stack.bestStreak, 5) },
  { id: 'sweetTower', art: 'cupcake', color: '#fff0d6', check: (p) => p.stack.best >= 20, progress: (p) => pr(p.stack.best, 20) },
  { id: 'sharpEyes', art: 'magnifier', color: '#d8f5e7', check: (p) => p.seek.yumoriFound >= 10, progress: (p) => pr(p.seek.yumoriFound, 10) },
  { id: 'worldExplorer', art: 'mapScroll', color: '#d6f3f4', check: (p) => SEEK_LOCATIONS.every((l) => (p.seek.cleared[l.id] ?? 0) >= 1), progress: (p) => pr(SEEK_LOCATIONS.filter((l) => (p.seek.cleared[l.id] ?? 0) >= 1).length, SEEK_LOCATIONS.length) },
  { id: 'littleDetective', art: 'key', color: '#ffe9c7', check: (p) => SEEK_LOCATIONS.every((l) => (p.seek.cases?.[l.id] ?? 0) >= 1), progress: (p) => pr(SEEK_LOCATIONS.filter((l) => (p.seek.cases?.[l.id] ?? 0) >= 1).length, SEEK_LOCATIONS.length) },
  { id: 'sharpMind', art: 'magnifier', color: '#e7dcff', check: (p) => (p.seek.sharp ?? 0) >= 5, progress: (p) => pr(p.seek.sharp ?? 0, 5) },
  { id: 'rhythmMaster', art: 'musicNote', color: '#e7dcff', check: (p) => FIRST_SONGS.every((s) => p.rhythm.cleared.includes(s)), progress: (p) => pr(FIRST_SONGS.filter((s) => p.rhythm.cleared.includes(s)).length, FIRST_SONGS.length) },
  { id: 'fullCombo', art: 'drum', color: '#fff0a8', check: (p) => p.rhythm.fullCombos >= 1 },

  // --- secret codes & seasonal events ---
  { id: 'clayFriend', art: 'secretCard', color: '#ffe0ec', check: (p) => codePacks().some((k) => !!p.extras.packs[k.id]) },
  { id: 'clayCollector', art: 'key', color: '#fff0a8', check: (p) => codePacks().every((k) => !!p.extras.packs[k.id]), progress: (p) => pr(codePacks().filter((k) => !!p.extras.packs[k.id]).length, codePacks().length) },
  { id: 'seasonFriend', art: 'snowflake', color: '#e2f3ff', check: (p) => PACKS.some((k) => k.kind === 'event' && !!p.extras.packs[k.id]) },

  // --- deeper Memory & Find the Stars ---
  { id: 'cardCollector', art: 'parfait', color: '#ffe8d2', check: (p) => p.memory.wins >= 10, progress: (p) => pr(p.memory.wins, 10) },
  { id: 'goldenPair', art: 'starHeart', color: '#fff0a8', check: (p) => (p.memory.golden ?? 0) >= 5, progress: (p) => pr(p.memory.golden ?? 0, 5) },
  { id: 'cardExplorer', art: 'mapScroll', color: '#d8f5e7', check: (p) => !!p.memory.adv?.[5], progress: (p) => pr(Object.keys(p.memory.adv ?? {}).length, 5) },
  { id: 'cardHero', art: 'crown', color: '#fff0a8', check: (p) => !!p.memory.adv?.[20], progress: (p) => pr(Object.keys(p.memory.adv ?? {}).length, 20) },
  { id: 'yumoriRival', art: 'yumoriMini', color: '#ffe0ec', check: (p) => (p.memory.duel?.wins?.focused ?? 0) >= 1 },
  { id: 'playPals', art: 'bunny', color: '#e4f8ef', check: (p) => (p.memory.duel?.two ?? 0) >= 3, progress: (p) => pr(p.memory.duel?.two ?? 0, 3) },
  { id: 'cardDesigner', art: 'secretCard', color: '#e7dcff', check: (p) => (p.memory.backs ?? []).length >= 4, progress: (p) => pr((p.memory.backs ?? []).length, 4) },
  { id: 'skyPainter', art: 'starMoon', color: '#fff0a8', check: (p) => (p.stars.sky ?? []).length >= 3, progress: (p) => pr((p.stars.sky ?? []).length, 3) },
  { id: 'skyBook', art: 'secretCard', color: '#e1dcff', check: (p) => (p.stars.sky ?? []).length >= 10, progress: (p) => pr((p.stars.sky ?? []).length, 10) },
  { id: 'nightOwl', art: 'starMoon', color: '#e1dcff', check: (p) => Object.keys(p.stars.twilight ?? {}).length >= 5, progress: (p) => pr(Object.keys(p.stars.twilight ?? {}).length, 5) },
  { id: 'pictureExplorer', art: 'magnifier', color: '#fff0a8', check: (p) => secretsIn(p) >= 9, progress: (p) => pr(secretsIn(p), 9) },
  { id: 'livingGallery', art: 'frame', color: '#ffe0ec', check: (p) => secretsIn(p) >= 27, progress: (p) => pr(secretsIn(p), 27) },
  { id: 'puzzleTwister', art: 'puzzlePiece', color: '#e7dcff', check: (p) => (p.puzzle.spinDone ?? 0) >= 3, progress: (p) => pr(p.puzzle.spinDone ?? 0, 3) },
  { id: 'grandParade', art: 'balloon', color: '#ffe3d6', check: (p) => PARADE_SONGS.every((s) => p.rhythm.cleared.includes(s)), progress: (p) => pr(PARADE_SONGS.filter((s) => p.rhythm.cleared.includes(s)).length, PARADE_SONGS.length) },
  { id: 'encore', art: 'pixelBox', color: '#ffe3d6', check: (p) => SONGS.every((s) => p.rhythm.cleared.includes(s.id)), progress: (p) => pr(SONGS.filter((s) => p.rhythm.cleared.includes(s.id)).length, SONGS.length) },
  { id: 'paradeLeader', art: 'drum', color: '#fff0a8', check: (p) => (p.rhythm.parades ?? 0) >= 1 },
  { id: 'secretChef', art: 'drinkStrawberry', color: '#ffe0ec', check: (p) => FOOD_COMBOS.every((c) => (p.feed.combos ?? []).includes(c.id)), progress: (p) => pr((p.feed.combos ?? []).length, FOOD_COMBOS.length) },
  { id: 'gardenWisher', art: 'treeSakura', color: '#ffe0ec', check: (p) => (p.garden.wishes ?? 0) >= 3, progress: (p) => pr(p.garden.wishes ?? 0, 3) },
  { id: 'gardenHost', art: 'hedgehog', color: '#ffeeda', check: (p) => Object.keys(p.garden.guests ?? {}).length >= 6, progress: (p) => pr(Object.keys(p.garden.guests ?? {}).length, 6) },
  { id: 'animalWhisperer', art: 'starDeer', color: '#e7dcff', check: (p) => Object.keys(p.garden.guests ?? {}).length >= 12, progress: (p) => pr(Object.keys(p.garden.guests ?? {}).length, 12) },
  { id: 'greenThumb', art: 'pond', color: '#d8f5e7', check: (p) => (p.garden.watered ?? 0) >= 5, progress: (p) => pr(p.garden.watered ?? 0, 5) },
  { id: 'cloudBaker', art: 'cloud', color: '#d6ecff', check: (p) => (p.stack.tallest ?? p.stack.best) >= 25, progress: (p) => pr(p.stack.tallest ?? p.stack.best, 25) },
  { id: 'colorStylist', art: 'palette', color: '#e4d9ff', check: (p) => p.dress.saved.some((o) => tintsIn(o.items) >= 3), progress: (p) => pr(Math.max(0, ...p.dress.saved.map((o) => tintsIn(o.items))), 3) },
  { id: 'skyFriend', art: 'cloud', color: '#cfe8ff', check: (p) => (p.catcher.journey?.wins ?? 0) >= 1 },
  { id: 'laughMaker', art: 'rainbow', color: '#ffe0ec', check: (p) => Object.keys(p.catcher.giants ?? {}).length >= 2, progress: (p) => pr(Object.keys(p.catcher.giants ?? {}).length, 2) },
  { id: 'cloudFamily', art: 'cloud', color: '#e7dcff', check: (p) => Object.keys(p.catcher.giants ?? {}).length >= 4, progress: (p) => pr(Object.keys(p.catcher.giants ?? {}).length, 4) },
  { id: 'wordCatcher', art: 'starRainbow', color: '#fff0a8', check: (p) => (p.catcher.journey?.words ?? 0) >= 1 },
  { id: 'cakeArtist', art: 'palette', color: '#ffe8d2', check: (p) => (p.stack.decoOwned ?? []).length >= 5, progress: (p) => pr((p.stack.decoOwned ?? []).length, 5) },
  { id: 'cakeOrders', art: 'chefHat', color: '#fff0d6', check: (p) => (p.stack.orders?.served ?? 0) >= 15, progress: (p) => pr(p.stack.orders?.served ?? 0, 15) },
  { id: 'berryPicker', art: 'strawberry', color: '#ffe0ec', check: (p) => (p.stack.berries ?? 0) >= 10, progress: (p) => pr(p.stack.berries ?? 0, 10) },
  { id: 'coverStar', art: 'sparkle', color: '#fff0a8', check: (p) => (p.dress.poses ?? 0) >= 10, progress: (p) => pr(p.dress.poses ?? 0, 10) },
  { id: 'runwayStar', art: 'ribbon', color: '#ffe0ec', check: (p) => (p.dress.showWins ?? 0) >= 3, progress: (p) => pr(p.dress.showWins ?? 0, 3) },
  { id: 'homebody', art: 'bed', color: '#e7dcff', check: (p) => (p.room.acts ?? []).length >= 10, progress: (p) => pr((p.room.acts ?? []).length, 10) },
  { id: 'roomMoments', art: 'frame', color: '#ffe0ec', check: (p) => (p.room.moments ?? []).length >= 4, progress: (p) => pr((p.room.moments ?? []).length, 4) },
  { id: 'homeMovie', art: 'fireplace', color: '#fff0c8', check: (p) => (p.room.moments ?? []).length >= 8, progress: (p) => pr((p.room.moments ?? []).length, 8) },
  { id: 'roomWisher', art: 'sofa', color: '#ffe8dc', check: (p) => (p.room.wishes ?? 0) >= 3, progress: (p) => pr(p.room.wishes ?? 0, 3) },
  { id: 'wishGranter', art: 'starHeart', color: '#fff0a8', check: (p) => (p.feed.wishes ?? 0) >= 10, progress: (p) => pr(p.feed.wishes ?? 0, 10) },
  { id: 'wishMaker', art: 'starRainbow', color: '#ffe0ec', check: (p) => (p.stars.shooting ?? 0) >= 3, progress: (p) => pr(p.stars.shooting ?? 0, 3) },
];
