import type { Progress } from '../../services/progress';
import type { InstrumentId } from '../../services/songVoices';
import { hasExtra } from '../../data/specials';
import type { SkyId } from '../catcher/skyData';
import type { SongId } from './songs';

/** The band, note shapes, stages and marchers of Little Rhythm Parade. */

export type RhythmSlot = 'pad0' | 'pad1' | 'pad2' | 'note' | 'stage' | 'march';
export interface RhythmItem {
  slot: RhythmSlot;
  id: string;
  cost: number;
  /** earned by clearing this song */
  song?: SongId;
  special?: string;
}

export const RHYTHM_ITEMS: RhythmItem[] = [
  { slot: 'pad0', id: 'drum', cost: 0 },
  { slot: 'pad0', id: 'taiko', cost: 0, song: 'festival' },
  { slot: 'pad0', id: 'tambourine', cost: 0, song: 'disco' },
  { slot: 'pad1', id: 'handbell', cost: 0 },
  { slot: 'pad1', id: 'windChime', cost: 0, song: 'snowfall' },
  { slot: 'pad1', id: 'triangle', cost: 3 },
  { slot: 'pad2', id: 'xylophone', cost: 0 },
  { slot: 'pad2', id: 'piano', cost: 0, song: 'cafe' },
  { slot: 'pad2', id: 'ukulele', cost: 4 },
  { slot: 'pad2', id: 'flute', cost: 4 },
  { slot: 'pad2', id: 'pixelBox', cost: 0, song: 'pixel' },
  { slot: 'note', id: 'band', cost: 0 },
  { slot: 'note', id: 'candy', cost: 0 },
  { slot: 'note', id: 'star', cost: 2 },
  { slot: 'note', id: 'heart', cost: 3 },
  { slot: 'note', id: 'strawberry', cost: 3 },
  { slot: 'note', id: 'flower', cost: 3 },
  { slot: 'note', id: 'cookie', cost: 4 },
  { slot: 'note', id: 'crown', cost: 0, special: 'royal' },
  { slot: 'note', id: 'bunny', cost: 0, special: 'bunny' },
  { slot: 'note', id: 'teacup', cost: 0, special: 'artisan' },
  { slot: 'note', id: 'moon', cost: 0, special: 'starlight' },
  { slot: 'stage', id: 'song', cost: 0 },
  { slot: 'stage', id: 'sakura', cost: 4 },
  { slot: 'stage', id: 'clouds', cost: 4 },
  { slot: 'stage', id: 'candy', cost: 5 },
  { slot: 'stage', id: 'galaxy', cost: 6 },
  { slot: 'march', id: 'friends', cost: 0 },
  { slot: 'march', id: 'sweets', cost: 3 },
  { slot: 'march', id: 'garden', cost: 3 },
  { slot: 'march', id: 'stars', cost: 4 },
];

export const MARCHERS: Record<string, string[]> = {
  friends: ['bunny', 'frog', 'duck', 'bear', 'kitty', 'bee'],
  sweets: ['strawberry', 'cookie', 'candy', 'pudding', 'lemonCandy', 'cupcake'],
  garden: ['tulip', 'butterfly', 'mushroom', 'mushroomLav', 'flower', 'bee'],
  stars: ['star', 'moon', 'starRainbow', 'sparkle', 'starHeart', 'cloud'],
};

export const itemKey = (i: RhythmItem) => `${i.slot}:${i.id}`;
export const itemsOf = (slot: RhythmSlot) => RHYTHM_ITEMS.filter((i) => i.slot === slot);
export function ownsRhythmItem(p: Progress, i: RhythmItem) {
  if (i.special) return hasExtra(p, itemKey(i)) || !!p.extras.packs[i.special];
  if (i.song) return p.rhythm.cleared.includes(i.song);
  return i.cost === 0 || (p.rhythm.owned ?? []).includes(itemKey(i));
}

export type RhythmLook = Record<RhythmSlot, string>;
const DEFAULTS: RhythmLook = { pad0: 'drum', pad1: 'handbell', pad2: 'xylophone', note: 'band', stage: 'song', march: 'friends' };
export const lookOf = (p: Progress): RhythmLook => ({ ...DEFAULTS, ...p.rhythm.look });
export const bandOf = (look: RhythmLook) => [look.pad0, look.pad1, look.pad2] as [InstrumentId, InstrumentId, InstrumentId];
export const stageSky = (look: RhythmLook) => (look.stage === 'song' ? null : (look.stage as SkyId));

/** the note a pad plays when it is tried out in the menu */
export const TRY_NOTES = [[0, 0, 0], [79, 84, 76], [72, 76, 79]];
