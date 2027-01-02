/** Party orders: a guest writes a letter about the cake they dream of. Pure rules, no drawing. */
import type { Creation } from '../cafeSave';

export type Wish =
  | { k: 'flavor'; id: string }
  | { k: 'cream'; id: string }
  | { k: 'top'; id: string; n: number }
  | { k: 'pipe'; n: number; shape?: number }
  | { k: 'side' }
  | { k: 'kinds'; n: number }
  | { k: 'avoid'; id: string }
  | { k: 'candles'; n: number };
export type WishKind = Wish['k'];
/** the bench step where a wish can be granted */
export const WISH_STAGE: Record<WishKind, string> = { flavor: 'bowl', cream: 'cream', pipe: 'cream', side: 'cream', top: 'decorate', kinds: 'decorate', avoid: 'bowl', candles: 'candles' };

export interface Letter { id: string; guest: string; friends: [string, string]; wishes: Wish[] }

export const LETTERS: Letter[] = [
  { id: 'momo3', guest: 'bunny', friends: ['bear', 'kitty'], wishes: [{ k: 'cream', id: 'strawberry' }, { k: 'top', id: 'strawberry', n: 3 }, { k: 'candles', n: 3 }] },
  { id: 'kumaHoney', guest: 'bear', friends: ['bunny', 'bee'], wishes: [{ k: 'flavor', id: 'honey' }, { k: 'top', id: 'banana', n: 3 }, { k: 'candles', n: 5 }] },
  { id: 'mochiFriend', guest: 'kitty', friends: ['duck', 'bunny'], wishes: [{ k: 'flavor', id: 'matcha' }, { k: 'cream', id: 'matcha' }, { k: 'pipe', n: 5 }, { k: 'candles', n: 2 }] },
  { id: 'kitsuMoon', guest: 'fox', friends: ['cousin', 'kitty'], wishes: [{ k: 'flavor', id: 'yuzu' }, { k: 'top', id: 'yuzu', n: 2 }, { k: 'avoid', id: 'chocolate' }, { k: 'candles', n: 4 }] },
  { id: 'keroJump', guest: 'frog', friends: ['duck', 'snail'], wishes: [{ k: 'cream', id: 'vanilla' }, { k: 'top', id: 'mint', n: 2 }, { k: 'top', id: 'blueberry', n: 3 }, { k: 'candles', n: 1 }] },
  { id: 'puddleSpring', guest: 'duck', friends: ['frog', 'bee'], wishes: [{ k: 'cream', id: 'sakura' }, { k: 'side' }, { k: 'top', id: 'sakura', n: 3 }, { k: 'candles', n: 3 }] },
  { id: 'buzzyRest', guest: 'bee', friends: ['bear', 'snail'], wishes: [{ k: 'flavor', id: 'honey' }, { k: 'pipe', n: 8 }, { k: 'top', id: 'cherry', n: 4 }, { k: 'avoid', id: 'mint' }, { k: 'candles', n: 4 }] },
  { id: 'slowpokeYears', guest: 'snail', friends: ['frog', 'fox'], wishes: [{ k: 'flavor', id: 'cocoa' }, { k: 'cream', id: 'chocolate' }, { k: 'side' }, { k: 'top', id: 'chocolate', n: 3 }, { k: 'candles', n: 7 }] },
  { id: 'cousinVisit', guest: 'cousin', friends: ['bunny', 'fox'], wishes: [{ k: 'flavor', id: 'sakura' }, { k: 'pipe', n: 6, shape: 2 }, { k: 'top', id: 'cherry', n: 5 }, { k: 'avoid', id: 'chocolate' }, { k: 'candles', n: 2 }] },
  { id: 'momoRainbow', guest: 'bunny', friends: ['frog', 'duck'], wishes: [{ k: 'cream', id: 'vanilla' }, { k: 'kinds', n: 4 }, { k: 'top', id: 'sprinkles', n: 2 }, { k: 'pipe', n: 6 }, { k: 'candles', n: 6 }] },
  { id: 'mochiTwins', guest: 'kitty', friends: ['fox', 'bear'], wishes: [{ k: 'flavor', id: 'matcha' }, { k: 'flavor', id: 'strawberry' }, { k: 'pipe', n: 6, shape: 1 }, { k: 'top', id: 'strawberry', n: 2 }, { k: 'candles', n: 2 }] },
  { id: 'grandParty', guest: 'bear', friends: ['bunny', 'kitty'], wishes: [{ k: 'flavor', id: 'banana' }, { k: 'cream', id: 'chocolate' }, { k: 'side' }, { k: 'pipe', n: 8 }, { k: 'kinds', n: 3 }, { k: 'candles', n: 8 }] },
];

const pick = <T,>(l: T[], r: () => number) => l[Math.floor(r() * l.length)];
/** same number → same wishes, so a letter never changes while it waits */
function dice(seed: number) {
  let s = (seed * 7919 + 13) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
/** the letter at position `at`: the written ones first, then the same friends with new wishes */
export function letterAt(at: number): Letter {
  const base = LETTERS[at % LETTERS.length];
  if (at < LETTERS.length) return base;
  const r = dice(at);
  const flavor = pick(['matcha', 'cocoa', 'strawberry', 'yuzu', 'honey', 'sakura', 'banana', 'vanilla'], r);
  const top = pick(['strawberry', 'blueberry', 'cherry', 'banana', 'yuzu', 'mint', 'sakura'], r);
  const wishes: Wish[] = [
    { k: 'flavor', id: flavor },
    { k: 'cream', id: pick(['vanilla', 'strawberry', 'matcha', 'chocolate', 'sakura'], r) },
    { k: 'top', id: top, n: 2 + Math.floor(r() * 4) },
    pick<Wish>([{ k: 'side' }, { k: 'pipe', n: 6 }, { k: 'pipe', n: 5, shape: Math.floor(r() * 3) }, { k: 'kinds', n: 3 }], r),
    { k: 'candles', n: 1 + Math.floor(r() * 8) },
  ];
  return { ...base, wishes };
}

/** what was really made, in the words of the wishes */
export interface Made { cream: string | null; candles: number; cake: Creation }

export function granted(w: Wish, m: Made): boolean {
  const c = m.cake, tops = c.toppings ?? [], pipes = (c.pipes ?? []).filter((p) => p.s > 0);
  switch (w.k) {
    case 'flavor': return (c.batter ?? []).includes(w.id);
    case 'cream': return m.cream === w.id;
    case 'top': return tops.filter((x) => x.id === w.id).length >= w.n;
    case 'pipe': return (w.shape === undefined ? pipes : pipes.filter((p) => p.k === w.shape)).length >= w.n;
    case 'side': return (c.side ?? 0) >= 0.6;
    case 'kinds': return new Set(tops.map((x) => x.id)).size >= w.n;
    case 'avoid': return !c.ings.includes(w.id) && !tops.some((x) => x.id === w.id);
    case 'candles': return m.candles === w.n;
  }
}

/** 1 to 5 hearts: mostly the wishes, a little the baking */
export const heartsFor = (met: number, all: number, quality: number) => Math.max(1, Math.min(5, Math.round(0.6 + 3.6 * (met / all) + 0.9 * quality)));
export const coinsFor = (met: number, all: number, hearts: number) => 15 + met * 8 + hearts * 3 + (met === all ? 15 : 0);

export interface PartyPage { at: number; letter: number; guest: string; hearts: number; met: number; all: number; candles: number; cake: Creation }
export interface PartySave {
  /** which letter is on the table */
  at: number;
  done: number;
  /** a finished cake waiting for its candles */
  cake?: Creation;
  album: PartyPage[];
  /** the day the playground stars were last given */
  starDay?: string;
}
export const noParty = (): PartySave => ({ at: 0, done: 0, album: [] });
const isCake = (c: unknown): c is Creation => !!c && typeof c === 'object' && (c as Creation).kind === 'cake' && Array.isArray((c as Creation).toppings) && Array.isArray((c as Creation).ings) && Array.isArray((c as Creation).flavors);
export function readParty(v: unknown): PartySave {
  if (!v || typeof v !== 'object') return noParty();
  const o = v as Partial<PartySave>, n = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
  return {
    at: n(o.at), done: n(o.done),
    cake: isCake(o.cake) ? o.cake : undefined,
    album: Array.isArray(o.album) ? o.album.filter((p) => p && isCake(p.cake)).slice(0, 24) : [],
    starDay: typeof o.starDay === 'string' ? o.starDay : undefined,
  };
}
