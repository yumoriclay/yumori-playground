import type { ReactElement } from 'react';
import { pajamaLayers } from './HouseArt';

/**
 * Clothes that belong to Yumori's Home. Layers in the mascot's own 200 × 220
 * drawing; the mascot itself is never changed. Some also do something useful:
 * sleepwear makes bedtime cosier, warm things keep colds away, a robe dries
 * quickly and a raincoat keeps the puddles out.
 */
export interface Wear {
  id: string;
  cost: number;
  level?: number;
  /** problems treated at the clinic before it is given for free */
  cures?: number;
  sleep?: boolean;
  warm?: boolean;
  dry?: boolean;
  rain?: boolean;
  over: ReactElement;
  hat?: ReactElement;
}
const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const T = { ...S, strokeWidth: 2 };
/** the common shape: follows the body, leaves the feet and the face free */
const COAT = 'M49 172 C48 183 52 189 57 193 C71 208 129 208 143 193 C148 189 152 183 151 172 C129 184 71 184 49 172Z';
const CAP_BAND = 'M40 48 C70 24 130 24 160 50 C162 42 158 36 152 33 C126 12 74 12 48 31 C42 35 38 41 40 48Z';
const berry = (x: number, y: number, k = 1) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${k})`}><path d="M0 7 C-8 2 -7 -5 0 -4 C7 -5 8 2 0 7Z" fill="#ff7f98" /><path d="M-4 -4 L0 -2 L4 -4 L0 -7Z" fill="#7fcf9f" /></g>;

export const WEAR: Wear[] = [
  { id: 'moonPj', cost: 0, sleep: true, warm: true, over: pajamaLayers.over, hat: pajamaLayers.hat },
  { id: 'bathrobe', cost: 25, warm: true, dry: true,
    over: <g key="w"><path d={COAT} fill="#fff" {...S} /><path d="M66 180 L96 204 M134 180 L98 204" fill="none" stroke="#ffc2d6" strokeWidth={7} strokeLinecap="round" /><path d="M55 191 C76 202 124 202 145 191" fill="none" stroke="#ff9fbe" strokeWidth={5} strokeLinecap="round" /><path d="M100 199 l-6 9 M101 199 l7 8" {...S} stroke="#ff9fbe" strokeWidth={4} /></g>,
    hat: <g key="wh"><path d="M44 42 C40 6 84 -22 118 -14 C152 -10 164 18 158 44 C130 24 74 22 44 42Z" fill="#fff" {...S} /><path d="M60 30 C80 0 124 -6 146 16 M78 26 C98 8 122 8 138 24" fill="none" stroke="#ffd6e4" strokeWidth={6} strokeLinecap="round" /><path d={CAP_BAND} fill="#ffe6ef" {...S} /></g> },
  { id: 'sweater', cost: 30, warm: true,
    over: <g key="w"><path d={COAT} fill="#ffb48a" {...S} /><path d="M54 180 C80 190 120 190 146 180" fill="none" stroke="#fff3dc" strokeWidth={6} strokeDasharray="3 7" strokeLinecap="round" /><path d="M58 194 C76 206 124 206 142 194" fill="none" stroke="#e8936a" strokeWidth={4} strokeDasharray="4 4" /><path d="M100 201 C92 195 95 188 100 192 C105 188 108 195 100 201Z" fill="#fff" /></g> },
  { id: 'raincoat', cost: 35, rain: true,
    over: <g key="w"><path d={COAT} fill="#ffe27a" {...S} /><path d="M100 184 V204" {...T} />{[190, 198].map((y) => <circle key={y} cx={106} cy={y} r={2.500} fill="#ff9fbe" {...T} strokeWidth={1.500} />)}<path d="M66 190 h15 M120 190 h15" {...S} stroke="#e9b83c" /></g>,
    hat: <g key="wh"><path d="M46 40 C50 2 78 -14 100 -14 C122 -14 150 2 154 40 C126 24 74 24 46 40Z" fill="#ffe27a" {...S} /><path d="M26 52 C54 22 146 22 174 52 C178 62 168 62 160 57 C124 36 76 36 40 57 C32 62 22 62 26 52Z" fill="#ffd34d" {...S} /><path d="M66 14 C74 2 84 -4 94 -6" fill="none" stroke="#fff7d0" strokeWidth={6} strokeLinecap="round" /></g> },
  { id: 'berryPj', cost: 40, sleep: true, warm: true,
    over: <g key="w"><path d={COAT} fill="#fff" {...S} />{[[66, 190], [84, 197], [116, 197], [134, 190]].map(([x, y]) => berry(x, y))}<path d="M100 184 V204" {...T} /></g>,
    hat: <g key="wh"><path d="M48 40 C62 10 112 -26 128 -18 C146 -10 148 14 152 42 C124 22 76 22 48 40Z" fill="#ff9fb4" {...S} />{[[84, 12], [106, 0], [128, 14]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx={2} ry={3} fill="#fff3b8" />)}<path d={CAP_BAND} fill="#fff" {...S} /><path d="M112 -18 L124 -14 L122 -32 L132 -16 L146 -20 L134 -6Z" fill="#8fdcb8" {...T} /></g> },
  { id: 'yukata', cost: 50, level: 4,
    over: <g key="w"><path d={COAT} fill="#a99be8" {...S} />{[[64, 186], [132, 198], [140, 185], [72, 199]].map(([x, y]) => <g key={x} transform={`translate(${x} ${y})`} fill="#ffd6e4">{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy={-3.500} r={2.300} transform={`rotate(${a})`} />)}</g>)}<path d="M72 181 L102 196 M128 181 L98 196" stroke="#fff" strokeWidth={5} strokeLinecap="round" /><path d="M56 190 C78 202 122 202 144 190 L141 197 C122 209 78 209 59 197Z" fill="#ff9fbe" {...T} /></g>,
    hat: <g key="wh" transform="translate(148 48)">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy={-10} rx={7} ry={9} fill="#ffc2d6" {...T} transform={`rotate(${a})`} />)}<circle r={5} fill="#ffe27a" {...T} /><path d="M6 12 V30 M0 13 V26" {...T} stroke="#ff8fb1" strokeWidth={3} /></g> },
  { id: 'bunnySuit', cost: 60, level: 6, sleep: true, warm: true,
    over: <g key="w"><path d={COAT} fill="#ffe3ec" {...S} /><ellipse cx={100} cy={194} rx={24} ry={10} fill="#fff" /><path d="M96 190 l4 4 4 -4" fill="none" {...T} stroke="#ff9fbe" /></g>,
    hat: <g key="wh">{[-1, 1].map((d) => <g key={d} transform={`translate(${100 + d * 30} 22) rotate(${d * 13})`}><path d="M-13 8 C-19 -24 -11 -52 0 -52 C11 -52 19 -24 13 8Z" fill="#ffe3ec" {...S} /><path d="M-6 2 C-9 -18 -5 -38 0 -38 C5 -38 9 -18 6 2Z" fill="#ff9fbe" /></g>)}<path d={CAP_BAND} fill="#fff" {...S} /></g> },
  { id: 'doctor', cost: 0, cures: 3,
    over: <g key="w"><path d={COAT} fill="#fff" {...S} /><path d="M76 180 L100 196 L124 180" fill="none" stroke="#a9e6d5" strokeWidth={7} strokeLinejoin="round" /><path d="M100 196 V204" {...T} /><g transform="translate(130 193) scale(.62)"><path d="M0 9 C-12 0 -8 -11 0 -4 C8 -11 12 0 0 9Z" fill="#ff6f9b" /></g><path d="M66 183 C64 202 84 206 88 195" fill="none" stroke="#a58be0" strokeWidth={3} /><circle cx={88} cy={193} r={4} fill="#ffc2d6" {...T} /></g>,
    hat: <g key="wh"><path d={CAP_BAND} fill="#fff" {...S} /><circle cx={100} cy={22} r={13} fill="#dff5f0" {...S} /><circle cx={96} cy={18} r={4} fill="#fff" /></g> },
];
export const wearById = (id: string | null | undefined) => (id ? WEAR.find((w) => w.id === id) ?? null : null);
export function ownsWear(w: Wear, owned: string[], cures: number) {
  if (w.cures) return cures >= w.cures;
  return !w.cost || owned.includes(`wear:${w.id}`);
}
