import type { Progress } from '../services/progress';

/**
 * Exclusive reward packs.
 *
 * - kind 'code':  unlocked by a secret code printed inside YUMORI CLAY packaging
 * - kind 'event': earned during a seasonal event (see data/events.ts)
 *
 * Each pack unlocks a few items across the games. Item keys are
 * `<kind>:<id>`: dress items and dyes (Dress Up), cake designs and toppers (Sweet Tower Stack), baskets
 * and trails (Starry Catcher), card backs (Memory Match) and room themes (My Little Room). Unlocked items are kept
 * forever in progress.extras.items.
 */
export interface SpecialPack {
  id: string;
  kind: 'code' | 'event';
  /** ArtIcon shown on cards */
  art: string;
  color: string;
  /** one-time star gift when the pack is first unlocked */
  stars: number;
  items: string[];
}

export const PACKS: SpecialPack[] = [
  // ---- secret packaging codes ----
  { id: 'royal', kind: 'code', art: 'crown', color: '#fff0a8', stars: 10, items: ['dress:royalTiara', 'dye:gold', 'cake:honey', 'topper:crown', 'stamp:crown', 'back:royal', 'basket:royal', 'trail:crowns', 'note:crown', 'theme:royal'] },
  { id: 'bunny', kind: 'code', art: 'bunny', color: '#ffe0ec', stars: 10, items: ['dress:bunnyEars', 'dye:mochi', 'cake:mochi', 'topper:bunny', 'stamp:bunny', 'back:mochi', 'basket:mochi', 'trail:bunnies', 'note:bunny', 'theme:mochi'] },
  { id: 'artisan', kind: 'code', art: 'teacup', color: '#ffd9c8', stars: 10, items: ['dress:clayApron', 'dye:clay', 'cake:caramel', 'topper:teacup', 'stamp:teacup', 'back:clay', 'basket:clay', 'trail:teacups', 'note:teacup', 'theme:studio'] },
  { id: 'starlight', kind: 'code', art: 'moon', color: '#e0d2ff', stars: 10, items: ['dress:starCape', 'dye:galaxy', 'cake:galaxy', 'topper:moon', 'stamp:moon', 'back:moonlight', 'basket:starry', 'trail:moons', 'note:moon', 'theme:starry'] },
  // ---- seasonal events ----
  { id: 'winter', kind: 'event', art: 'snowflake', color: '#e2f3ff', stars: 10, items: ['dress:snowHat', 'dress:cozyScarf', 'cake:peppermint', 'back:snow', 'theme:snowy'] },
  { id: 'ramadan', kind: 'event', art: 'lanternGlow', color: '#d6f3ec', stars: 10, items: ['dress:lanternHand', 'cake:kurma', 'basket:ketupat', 'theme:ramadan'] },
  { id: 'hanami', kind: 'event', art: 'treeSakura', color: '#ffe6ef', stars: 10, items: ['dress:sakuraBranch', 'cake:sakura', 'basket:petal'] },
  { id: 'merdeka', kind: 'event', art: 'flagRedWhite', color: '#ffe0e0', stars: 10, items: ['dress:flagHand', 'cake:merahPutih', 'basket:merdeka'] },
];

export const packById = (id: string) => PACKS.find((p) => p.id === id);

/** which pack an item key belongs to */
export const packOfItem = (key: string) => PACKS.find((p) => p.items.includes(key));

export const hasExtra = (p: Progress, key: string) => p.extras.items.includes(key);

/** add a pack's items to the save (idempotent) */
export function grantPack(p: Progress, packId: string): Progress {
  const pack = packById(packId);
  if (!pack) return p;
  const items = [...p.extras.items];
  pack.items.forEach((k) => {
    if (!items.includes(k)) items.push(k);
  });
  return { ...p, extras: { ...p.extras, items, packs: p.extras.packs[packId] ? p.extras.packs : { ...p.extras.packs, [packId]: Date.now() } } };
}

export const codePacks = () => PACKS.filter((p) => p.kind === 'code');
export const ownedCodePacks = (p: Progress) => codePacks().filter((k) => p.extras.packs[k.id]).length;
