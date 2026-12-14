import type { Guest } from '../cafeWorld';
import { clamp, type BenchOutcome } from './benchKit';

/** how a guest feels about a hand-made dish, beyond its stars */
export type Mood = 'love' | 'dislike' | 'special' | 'wow' | 'notOrder' | 'funny' | 'plain';

export interface TasteVerdict {
  mood: Mood;
  /** the flavour the guest reacted to (love / dislike) */
  ing?: string;
  /** quality after the guest's own taste */
  quality: number;
  /** extra tip, on top of the normal one */
  tipBonus: number;
  /** extra reputation */
  repBonus: number;
  /** tastes the player now knows about: '+strawberry', '-coffee' */
  learned: string[];
}

/** staples that every dish of a kind has: guests don't react to these */
const STAPLES = ['flour', 'egg', 'sugar', 'butter', 'rice'];

/**
 * Judge a dish the way this guest would: the flavours they love or dislike,
 * a special they have never tasted, a pretty plate, or a surprise order.
 * Never random: the same dish always gets the same verdict.
 */
export function judgeTaste(guest: Guest, o: BenchOutcome, price: number): TasteVerdict {
  const ings = new Set([...o.creation.ings, ...o.creation.flavors].filter((i) => !STAPLES.includes(i)));
  const loved = guest.loves.filter((i) => ings.has(i));
  const disliked = guest.dislikes.filter((i) => ings.has(i));
  const learned = [...loved.map((i) => `+${i}`), ...disliked.map((i) => `-${i}`)];
  let q = o.quality;
  q += Math.min(0.15, loved.length * 0.08);
  q -= disliked.length * 0.15;
  // a flavour they dislike never makes a perfect plate, however well it was made
  q = clamp(disliked.length ? Math.min(q, 0.8) : q, 0.3, 1);
  const pretty = o.quality >= 0.92;
  let mood: Mood = 'plain';
  let ing: string | undefined;
  if (disliked.length) { mood = 'dislike'; ing = disliked[0]; }
  else if (o.newSpecial || (o.special && loved.length)) mood = 'special';
  else if (loved.length) { mood = 'love'; ing = loved[0]; }
  else if (!o.matchesOrder) mood = 'notOrder';
  else if (o.harmony.clash.length) mood = 'funny';
  else if (pretty) mood = 'wow';
  const tip = (n: number) => Math.max(1, Math.round(price * n));
  const tipBonus = mood === 'love' ? tip(0.2) * loved.length : mood === 'special' ? tip(0.3) : mood === 'wow' ? tip(0.1) : 0;
  const repBonus = mood === 'love' || mood === 'special' ? 1 : mood === 'dislike' ? -1 : 0;
  return { mood, ing, quality: q, tipBonus, repBonus, learned };
}
