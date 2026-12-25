/**
 * The vegetable garden and Yumori's little companions. Pure data and rules.
 * Plants wait for water as long as needed: nothing ever withers.
 */
export type CropId = 'strawberry' | 'carrot' | 'tomato' | 'corn' | 'blueberry' | 'pumpkin' | 'starBerry';
export interface Crop { id: CropId; art: string; food: string; level: number; /** minutes from the first leaf to ripe */ mins: number; yield: number; /** pulls needed to get it out */ tugs: number; care: number }
export const CROPS: Crop[] = [
  { id: 'strawberry', art: 'strawberry', food: 'farmStrawberry', level: 1, mins: 2, yield: 3, tugs: 1, care: 1 },
  { id: 'carrot', art: 'carrot', food: 'farmCarrot', level: 1, mins: 4, yield: 2, tugs: 3, care: 2 },
  { id: 'tomato', art: 'tomato', food: 'farmTomato', level: 2, mins: 8, yield: 3, tugs: 1, care: 2 },
  { id: 'corn', art: 'cornCob', food: 'farmCorn', level: 3, mins: 15, yield: 2, tugs: 2, care: 3 },
  { id: 'blueberry', art: 'blueberry', food: 'farmBlueberry', level: 4, mins: 20, yield: 4, tugs: 1, care: 3 },
  { id: 'pumpkin', art: 'pumpkin', food: 'farmPumpkin', level: 5, mins: 40, yield: 1, tugs: 4, care: 5 },
  { id: 'starBerry', art: 'starBerry', food: 'farmStarBerry', level: 7, mins: 60, yield: 2, tugs: 2, care: 6 },
];
export const cropById = (id: string | null | undefined) => CROPS.find((c) => c.id === id) ?? null;
export const cropOfFood = (food: string) => CROPS.find((c) => c.food === food) ?? null;

/** stage: 0 seed, 1 sprout, 2 leafy, 3 ripe. Each stage before ripe needs one drink. */
export interface Plot { crop: CropId | null; stage: number; at: number; wet: boolean }
export const PLOTS = 6;
export const emptyPlot = (): Plot => ({ crop: null, stage: 0, at: 0, wet: false });
/** the seed sprouts almost at once, so the first drink always shows something */
export const waitMs = (p: Plot) => (p.stage === 0 ? 7000 : ((cropById(p.crop)?.mins ?? 1) * 60000) / 2);
export const thirsty = (p: Plot) => !!p.crop && p.stage < 3 && !p.wet;
export const ripe = (p: Plot) => !!p.crop && p.stage >= 3;
export const minsLeft = (p: Plot, now = Date.now()) => Math.max(1, Math.ceil((waitMs(p) - (now - p.at)) / 60000));
export const growPlot = (p: Plot, now = Date.now()): Plot => (p.crop && p.wet && p.stage < 3 && now - p.at >= waitMs(p) ? { ...p, stage: p.stage + 1, wet: false, at: now } : p);

export type BuddyId = 'bunny' | 'snail';
export type AccId = 'bow' | 'scarf' | 'daisy' | 'crown';
export interface Buddy { name: string; love: number; acc: AccId | null }
export const BUDDIES: { id: BuddyId; fav: CropId; after: number; names: string[] }[] = [
  { id: 'bunny', fav: 'carrot', after: 1, names: ['Momo', 'Kiko', 'Mochi', 'Lulu'] },
  { id: 'snail', fav: 'strawberry', after: 5, names: ['Pipi', 'Suzu', 'Bolu', 'Koko'] },
];
export const TRUST = 3;
export const LOVE_STEPS = [0, 6, 18, 36, 60];
/** 1..5 hearts */
export const hearts = (love: number) => LOVE_STEPS.filter((n) => love >= n).length;
export const ACCS: { id: AccId; hearts: number }[] = [{ id: 'bow', hearts: 2 }, { id: 'scarf', hearts: 3 }, { id: 'daisy', hearts: 4 }, { id: 'crown', hearts: 5 }];
/** from this many hearts a companion helps with the watering */
export const HELPS = 2;

export interface FarmSave {
  plots: Plot[];
  stock: Partial<Record<CropId, number>>;
  seed: CropId;
  grown: CropId[];
  trust: Record<BuddyId, number>;
  buddies: Partial<Record<BuddyId, Buddy>>;
  active: BuddyId | null;
}
export const newFarm = (): FarmSave => ({
  plots: [{ crop: 'strawberry', stage: 2, at: 0, wet: false }, { crop: 'carrot', stage: 1, at: 0, wet: false }, ...Array.from({ length: PLOTS - 2 }, emptyPlot)],
  stock: {}, seed: 'strawberry', grown: [], trust: { bunny: 0, snail: 0 }, buddies: {}, active: null,
});
export const visitors = (f: FarmSave, harvests: number) => BUDDIES.filter((b) => !f.buddies[b.id] && harvests >= b.after).map((b) => b.id);
/** the treat it likes best, or whatever there is most of */
export function treatFor(id: BuddyId, stock: FarmSave['stock']): CropId | null {
  const fav = BUDDIES.find((b) => b.id === id)!.fav;
  if ((stock[fav] ?? 0) > 0) return fav;
  const rest = CROPS.filter((c) => (stock[c.id] ?? 0) > 0).sort((a, b) => stock[b.id]! - stock[a.id]!);
  return rest[0]?.id ?? null;
}

const int = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
export function fixFarm(raw: FarmSave, now = Date.now()): FarmSave {
  const d = newFarm();
  if (!raw || typeof raw !== 'object') return d;
  const plots = Array.isArray(raw.plots) && raw.plots.length === PLOTS ? raw.plots.map((p) => (p && (p.crop === null || cropById(p.crop)) ? growPlot({ crop: p.crop, stage: int(p.stage, 3), at: Math.min(now, Number(p.at) || 0), wet: !!p.wet }, now) : emptyPlot())) : d.plots;
  const stock: FarmSave['stock'] = {};
  CROPS.forEach((c) => { const n = int(raw.stock?.[c.id], 999); if (n) stock[c.id] = n; });
  const buddies: FarmSave['buddies'] = {};
  BUDDIES.forEach(({ id, names }) => {
    const b = raw.buddies?.[id];
    if (b && typeof b === 'object') buddies[id] = { name: (typeof b.name === 'string' && b.name.trim().slice(0, 12)) || names[0], love: int(b.love, 9999), acc: ACCS.some((a) => a.id === b.acc) ? b.acc : null };
  });
  return {
    plots, stock, buddies,
    seed: cropById(raw.seed) ? raw.seed : 'strawberry',
    grown: Array.isArray(raw.grown) ? raw.grown.filter((c) => cropById(c)) : [],
    trust: { bunny: int(raw.trust?.bunny, TRUST), snail: int(raw.trust?.snail, TRUST) },
    active: raw.active && buddies[raw.active] ? raw.active : null,
  };
}
