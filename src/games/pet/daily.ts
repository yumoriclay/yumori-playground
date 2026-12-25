/**
 * Reasons to drop by: a present per visit day, three little requests, and the
 * sticker album. Pure rules. Nothing here expires or breaks a "streak": days
 * away simply do not count, and finished requests are kept until collected.
 */
import type { CropId } from './farm';
import type { RoomId } from './house';
import type { PetCounters } from './petData';

/** whole local days, so comparing two of them is safe */
export const dayNum = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000);

// ---------------- requests ----------------
export interface Request { id: string; ctr: keyof PetCounters; goal: number; room: RoomId; art: string; pal?: boolean }
/** one of each row is asked every day */
export const REQUESTS: Request[][] = [
  [
    { id: 'feed', ctr: 'feeds', goal: 2, room: 'kitchen', art: 'cupcake' },
    { id: 'drink', ctr: 'drinks', goal: 1, room: 'kitchen', art: 'milk' },
    { id: 'bath', ctr: 'baths', goal: 1, room: 'bath', art: 'bathTub' },
    { id: 'pat', ctr: 'pats', goal: 5, room: 'living', art: 'heart' },
    { id: 'stroke', ctr: 'strokes', goal: 3, room: 'living', art: 'yumoriMini' },
  ],
  [
    { id: 'swing', ctr: 'swings', goal: 1, room: 'garden', art: 'swing' },
    { id: 'ball', ctr: 'kicks', goal: 3, room: 'living', art: 'ball' },
    { id: 'jump', ctr: 'highJumps', goal: 1, room: 'play', art: 'star' },
    { id: 'game', ctr: 'activities', goal: 1, room: 'play', art: 'pixelBox' },
    { id: 'puddle', ctr: 'puddles', goal: 1, room: 'garden', art: 'duck' },
    { id: 'photo', ctr: 'photos', goal: 1, room: 'living', art: 'frame' },
  ],
  [
    { id: 'story', ctr: 'stories', goal: 1, room: 'bed', art: 'memoryBook' },
    { id: 'harvest', ctr: 'harvests', goal: 1, room: 'farm', art: 'carrot' },
    { id: 'hand', ctr: 'hands', goal: 1, room: 'living', art: 'cushion' },
    { id: 'tickle', ctr: 'tickles', goal: 2, room: 'living', art: 'bubble' },
    { id: 'pal', ctr: 'palCare', goal: 2, room: 'farm', art: 'bunny', pal: true },
  ],
];
const ALL = REQUESTS.flat();
export const requestById = (id: string) => ALL.find((r) => r.id === id) ?? null;
/** rows step at different speeds, so the trio keeps changing */
export const requestsFor = (day: number, hasPal: boolean) => REQUESTS.map((row, i) => {
  const pool = row.filter((r) => !r.pal || hasPal);
  return pool[(day * (i === 1 ? 5 : 1) + i * 2) % pool.length].id;
});

// ---------------- stickers ----------------
export const PAGES: { id: string; stickers: string[]; prize: string }[] = [
  { id: 'friends', stickers: ['bunny', 'snail', 'bear', 'fox', 'kitty', 'duck', 'frog', 'bee'], prize: 'bigBear' },
  { id: 'sweets', stickers: ['strawberry', 'cupcake', 'dango', 'pudding', 'macaron', 'croissant', 'donutPink', 'parfait'], prize: 'bigCupcake' },
  { id: 'garden', stickers: ['tulip', 'sunflower', 'daisy', 'bluebell', 'carrot', 'pumpkin', 'butterfly', 'mushroomHouse'], prize: 'flowerWreath' },
  { id: 'sky', stickers: ['star', 'moon', 'cloud', 'rainbow', 'sun', 'starHeart', 'starMoon', 'snowflake'], prize: 'rainbowArch' },
  { id: 'home', stickers: ['teddy', 'balloon', 'teacup', 'lamp', 'drum', 'starJar', 'yumoriMini', 'crown'], prize: 'yumoriDoll' },
];
export const STICKERS = PAGES.flatMap((p) => p.stickers);
/** 1 = in the album, 2 = shiny */
export type Album = Record<string, 1 | 2>;
export function drawStickers(album: Album, n: number, rnd = Math.random): { album: Album; got: string[] } {
  const next = { ...album };
  const got: string[] = [];
  for (let i = 0; i < n; i++) {
    // always something new: first the missing ones, then shiny versions
    const pool = STICKERS.filter((s) => !next[s]);
    const from = pool.length ? pool : STICKERS.filter((s) => next[s] === 1);
    if (!from.length) break;
    const id = from[Math.floor(rnd() * from.length)];
    next[id] = next[id] ? 2 : 1;
    got.push(id);
  }
  return { album: next, got };
}

// ---------------- the present ----------------
export interface Gift { care?: number; stickers?: number; crops?: Partial<Record<CropId, number>>; big?: boolean }
export const GIFTS: Gift[] = [
  { care: 10, stickers: 1 },
  { crops: { strawberry: 2, carrot: 2 }, care: 5 },
  { stickers: 2 },
  { care: 20 },
  { crops: { tomato: 2, corn: 2 }, stickers: 1 },
  { care: 15, stickers: 1 },
  { big: true, care: 25, stickers: 2 },
];
/** the seventh present holds one of these, until all are owned */
export const GIFT_DECOR = ['starFrame', 'gardenPond', 'littlePiano'];

export interface DailySave {
  day: number;
  ids: string[];
  /** counter values when the requests were made */
  base: number[];
  claimed: string[];
  /** presents opened so far, and the day of the last one */
  gifts: number;
  giftDay: number;
  /** rewards of finished requests nobody collected before the day changed */
  owed: number;
  album: Album;
  pages: string[];
}
export const newDaily = (): DailySave => ({ day: 0, ids: [], base: [], claimed: [], gifts: 0, giftDay: 0, owed: 0, album: {}, pages: [] });
export const progressOf = (d: DailySave, i: number, c: PetCounters) => {
  const r = requestById(d.ids[i]);
  return r ? Math.max(0, Math.min(r.goal, (c[r.ctr] ?? 0) - d.base[i])) : 0;
};
export const isDone = (d: DailySave, i: number, c: PetCounters) => progressOf(d, i, c) >= (requestById(d.ids[i])?.goal ?? Infinity);
/** a new day brings new requests; finished ones from before stay collectable */
export function rollDay(d: DailySave, c: PetCounters, hasPal: boolean, today = dayNum()): DailySave {
  // a clock that was set back never blocks the page or hands out extras
  if (d.day > today || d.giftDay > today) return { ...d, day: Math.min(d.day, today), giftDay: Math.min(d.giftDay, today) };
  if (d.day === today && d.ids.length === 3) return d;
  const left = d.ids.filter((id, i) => !d.claimed.includes(id) && isDone(d, i, c)).length;
  const ids = requestsFor(today, hasPal);
  return { ...d, day: today, ids, base: ids.map((id) => c[requestById(id)!.ctr] ?? 0), claimed: [], owed: d.owed + left };
}
const int = (v: unknown, max = 1e9) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
export function fixDaily(raw: DailySave | undefined, c: PetCounters, hasPal: boolean): DailySave {
  const d = newDaily();
  if (raw && typeof raw === 'object') {
    Object.assign(d, { day: int(raw.day), gifts: int(raw.gifts), giftDay: int(raw.giftDay), owed: int(raw.owed, 99) });
    if (Array.isArray(raw.ids) && raw.ids.length === 3 && raw.ids.every((x) => requestById(x)) && Array.isArray(raw.base)) {
      d.ids = [...raw.ids];
      d.base = raw.ids.map((x, i) => Math.min(int(raw.base[i]), c[requestById(x)!.ctr] ?? 0));
      d.claimed = Array.isArray(raw.claimed) ? raw.claimed.filter((x) => d.ids.includes(x)) : [];
    }
    if (raw.album && typeof raw.album === 'object') STICKERS.forEach((s) => { const v = raw.album[s]; if (v === 1 || v === 2) d.album[s] = v; });
    d.pages = Array.isArray(raw.pages) ? PAGES.filter((p) => raw.pages.includes(p.id)).map((p) => p.id) : [];
  }
  return rollDay(d, c, hasPal);
}
