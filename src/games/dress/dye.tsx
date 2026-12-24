import { cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import type { Progress } from '../../services/progress';
import { hasExtra } from '../../data/specials';

/**
 * Little dye pots for the wardrobe. A dye is bought once and then works on every
 * piece. The drawings themselves stay untouched: each piece lists which of its
 * fills are its "cloth", and only those are swapped when it is dyed.
 *
 * In an outfit the colour sits next to the item: { hat: 'bow', 'tint:hat': 'mint' }.
 */
export interface Dye {
  id: string;
  main: string;
  light: string;
  dark: string;
  cost: number;
  /** exclusive pack (secret packaging code) */
  special?: string;
}

export const DYES: Dye[] = [
  { id: 'pink', main: '#ff9fbd', light: '#ffd6e4', dark: '#f27aa0', cost: 0 },
  { id: 'lavender', main: '#b9a2ec', light: '#e4d9ff', dark: '#947bd6', cost: 0 },
  { id: 'mint', main: '#8fdcb8', light: '#cdf3e0', dark: '#5fc49a', cost: 0 },
  { id: 'sky', main: '#a5d4f7', light: '#dcf0ff', dark: '#78b3e3', cost: 2 },
  { id: 'lemon', main: '#ffe27a', light: '#fff5c2', dark: '#f0c04a', cost: 2 },
  { id: 'peach', main: '#ffbf94', light: '#ffe3cd', dark: '#f09a68', cost: 2 },
  { id: 'berry', main: '#f0627f', light: '#ffb3c1', dark: '#cc4564', cost: 3 },
  { id: 'cocoa', main: '#a9795a', light: '#dcbb9e', dark: '#825840', cost: 3 },
  { id: 'cream', main: '#fff6e6', light: '#fffdf8', dark: '#ead6b8', cost: 3 },
  { id: 'midnight', main: '#5d62a8', light: '#a3a7dc', dark: '#444882', cost: 4 },
  { id: 'gold', main: '#e8b93c', light: '#ffe89a', dark: '#c4922a', cost: 0, special: 'royal' },
  { id: 'mochi', main: '#ffc9e0', light: '#fff2f8', dark: '#e5a0c6', cost: 0, special: 'bunny' },
  { id: 'clay', main: '#d98a66', light: '#f3c3a8', dark: '#b0653f', cost: 0, special: 'artisan' },
  { id: 'galaxy', main: '#7a52b8', light: '#cfa8f0', dark: '#523085', cost: 0, special: 'starlight' },
];

export const dyeById = (id: string | null | undefined) => (id ? DYES.find((d) => d.id === id) : undefined);
export const tintKey = (slot: string) => `tint:${slot}`;

export function ownsDye(p: Progress, d: Dye) {
  // the pack check also covers codes redeemed before dyes existed
  if (d.special) return hasExtra(p, `dye:${d.id}`) || !!p.extras.packs[d.special];
  return d.cost === 0 || p.dress.owned.includes(`dye:${d.id}`);
}

type Cloth = { main?: string[]; light?: string[]; dark?: string[] };
/** which fills of each piece take the dye. A piece that is not listed keeps its colours. */
const CLOTH: Record<string, Cloth> = {
  bow: { main: ['#ff9fbd'], light: ['#ffc2d6'] },
  flowerCrown: { main: ['#ffc2d6'], light: ['#fff0a8', '#e0d2ff'], dark: ['#ffd6a8'] },
  beret: { main: ['#b59ce8'], dark: ['#9d86d8'] },
  strawberryHat: { main: ['#ff8fa8'] },
  partyHat: { main: ['#c9e7ff'], light: ['#ff9fbd'] },
  catEars: { main: ['#fff4e3'], light: ['#ffc2d6'] },
  sakuraPin: { main: ['#ffc2d6'], light: ['#ffd6e4'] },
  starClip: { main: ['#ffe27a'] },
  chefHat: { light: ['#fff'], main: ['#fff6e9'] },
  crown: { main: ['#ffe27a'] },
  wizardHat: { main: ['#a88fe0'], dark: ['#8f7bd6'] },
  roundGlasses: { dark: ['#e9f8ff'] },
  heartGlasses: { main: ['#ff8fb1'] },
  starStickers: { main: ['#ffe27a'] },
  heartCheeks: { main: ['#ff6f9b'] },
  bowtie: { main: ['#9ee3e6'], light: ['#c9e7ff'] },
  scarf: { main: ['#ffc2d6'], dark: ['#ff9fbd'] },
  bellCollar: { main: ['#ff8fb1'] },
  flowerLei: { main: ['#ffc2d6'], light: ['#fff0a8'], dark: ['#e0d2ff'] },
  tutu: { light: ['#ffd6e4'], main: ['#ff9fbd'] },
  apron: { light: ['#fff'], main: ['#ffd6e4'], dark: ['#ff9fbd'] },
  leafSkirt: { main: ['#8fdcb8'], light: ['#a9e6c3'] },
  starBelt: { main: ['#c9b6f2'] },
  tulipHand: { main: ['#ff9fbd'] },
  lollipop: { light: ['#ffc2d6'], dark: ['#ff6f9b'] },
  teddyHand: { main: ['#e8b98a'], light: ['#f0c89c'] },
  starWand: { main: ['#ffe27a'], light: ['#c9b6f2'] },
  balloon: { main: ['#c9e7ff'], dark: ['#9ec9ef'] },
  cape: { main: ['#ff9fbd'], light: ['#ffc2d6'] },
  wings: { main: ['#e0d2ff'] },
  butterflyFriend: { main: ['#ffd6a8'], light: ['#ffc2d6'] },
  royalTiara: { main: ['#ffe27a'] },
  bunnyEars: { light: ['#fff6f9'], main: ['#ffc2d6'] },
  clayApron: { main: ['#e9a47a'], light: ['#f6c6a6'], dark: ['#c97f58'] },
  starCape: { main: ['#5b4f9a'], dark: ['#7d70c4'] },
  snowHat: { main: ['#ff8f9f'], light: ['#ffc2c8'] },
  cozyScarf: { main: ['#ff8f9f'] },
  lanternHand: { main: ['#5fc4b0'] },
  sakuraBranch: { main: ['#ffc2d6'], light: ['#ffd6e4'] },
};
export const canDye = (itemId: string | null | undefined) => !!itemId && itemId in CLOTH;

/** the piece's own colour, for the "original" swatch */
export const ownColor = (itemId: string) => {
  const c = CLOTH[itemId];
  return c?.main?.[0] ?? c?.light?.[0] ?? '#fff';
};

function repaint(node: ReactNode, map: Record<string, string>): ReactNode {
  if (Array.isArray(node)) return node.map((n) => repaint(n, map));
  if (!isValidElement(node)) return node;
  const el = node as ReactElement<{ fill?: string; stroke?: string; children?: ReactNode }>;
  const { fill, stroke, children } = el.props;
  const next: { fill?: string; stroke?: string } = {};
  if (fill && map[fill]) next.fill = map[fill];
  if (stroke && map[stroke]) next.stroke = map[stroke];
  if (children === undefined) return cloneElement(el, next);
  const kids = Array.isArray(children) ? children.map((c) => repaint(c, map)) : [repaint(children, map)];
  return cloneElement(el, next, ...kids);
}

const cache = new Map<string, ReactElement>();
/** a drawing in the chosen dye (unknown dyes and undyeable pieces come back unchanged) */
export function dyed(itemId: string, draw: () => ReactElement, dyeId: string | null | undefined): ReactElement {
  const dye = dyeById(dyeId);
  const cloth = CLOTH[itemId];
  if (!dye || !cloth) return draw();
  const key = `${itemId}|${dye.id}`;
  let el = cache.get(key);
  if (!el) {
    const map: Record<string, string> = {};
    (['main', 'light', 'dark'] as const).forEach((role) => cloth[role]?.forEach((hex) => { map[hex] = dye[role]; }));
    el = repaint(draw(), map) as ReactElement;
    cache.set(key, el);
  }
  return el;
}

/** the dye worn on three or more pieces at once, if there is one (a matching set) */
export function matchingDye(outfit: Record<string, string | null | undefined>, slots: readonly string[]) {
  const count: Record<string, number> = {};
  slots.forEach((s) => {
    const d = outfit[tintKey(s)];
    if (d && canDye(outfit[s])) count[d] = (count[d] ?? 0) + 1;
  });
  return Object.keys(count).find((d) => count[d] >= 3);
}

export const dyedPieces = (outfit: Record<string, string | null | undefined>, slots: readonly string[]) =>
  slots.filter((s) => outfit[tintKey(s)] && canDye(outfit[s])).length;

/** a small pot of dye */
export function DyePot({ dye, size = 48 }: { dye: Dye; size?: number }) {
  const S = { stroke: '#6b4a5a', strokeWidth: 3, strokeLinejoin: 'round' as const };
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden="true">
      <path d="M12 24 C 8 44 14 54 30 54 C 46 54 52 44 48 24Z" fill="#fffaf2" {...S} />
      <path d="M12 24 C 14 40 18 32 22 38 C 26 46 30 34 35 40 C 40 44 46 34 48 24Z" fill={dye.main} />
      <path d="M12 24 C 8 44 14 54 30 54 C 46 54 52 44 48 24Z" fill="none" {...S} />
      <ellipse cx={30} cy={22} rx={20} ry={8} fill={dye.main} {...S} />
      <ellipse cx={25} cy={20} rx={7} ry={2.4} fill={dye.light} />
    </svg>
  );
}
