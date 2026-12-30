import type { ReactElement, ReactNode } from 'react';
import { dyed, tintKey } from './dye';

/**
 * Dress-up wardrobe. Every piece is drawn as a separate SVG layer in the
 * mascot's own 200×220 coordinate space, so the original Yumori artwork is
 * never changed — accessories simply sit on top of (or behind) it.
 */

export type Slot = 'hat' | 'face' | 'neck' | 'body' | 'hand' | 'back';
export const SLOTS: Slot[] = ['hat', 'face', 'neck', 'body', 'hand', 'back'];

export interface DressItem {
  id: string;
  slot: Slot;
  /** star price in the shop (0 = free) */
  cost: number;
  /** badge needed to unlock (special achievement outfits) */
  badge?: string;
  /** exclusive pack (secret packaging code or seasonal event), see data/specials.ts */
  special?: string;
  draw: () => ReactElement;
}

const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 3.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function starD(cx: number, cy: number, r: number, inner = 0.5) {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * inner;
    d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)} `;
  }
  return d + 'Z';
}

const flower = (x: number, y: number, c: string, r = 7) => (
  <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={0} cy={-r} rx={r * 0.7} ry={r} fill={c} {...S} strokeWidth={2.2} transform={`rotate(${a})`} />)}
    <circle r={r * 0.55} fill="#ffe27a" {...S} strokeWidth={2} />
  </g>
);

export const DRESS_ITEMS: DressItem[] = [
  // ---------------- hats (move with the cap) ----------------
  { id: 'bow', slot: 'hat', cost: 0, draw: () => (
    <g transform="translate(146 44) rotate(20)">
      <path d="M0 0 L-26 -16 C -32 -12 -32 12 -26 16Z M0 0 L26 -16 C 32 -12 32 12 26 16Z" fill="#ff9fbd" {...S} />
      <rect x={-8} y={-9} width={16} height={18} rx={6} fill="#ffc2d6" {...S} />
    </g>
  ) },
  { id: 'flowerCrown', slot: 'hat', cost: 0, draw: () => (
    <g>
      <path d="M36 44 C 60 22 140 22 164 44" fill="none" stroke="#8fdcb8" strokeWidth={6} strokeLinecap="round" />
      {flower(44, 40, '#ffc2d6')}{flower(72, 26, '#fff0a8')}{flower(100, 21, '#e0d2ff', 8)}{flower(128, 26, '#ffd6a8')}{flower(156, 40, '#ffc2d6')}
    </g>
  ) },
  { id: 'beret', slot: 'hat', cost: 4, draw: () => (
    <g transform="rotate(-8 100 24)">
      <ellipse cx={100} cy={24} rx={62} ry={18} fill="#b59ce8" {...S} />
      <path d="M48 28 C 80 38 120 38 152 28" fill="none" stroke="#9d86d8" strokeWidth={4} />
      <path d="M100 6 L102 -4" {...S} strokeWidth={5} />
    </g>
  ) },
  { id: 'strawberryHat', slot: 'hat', cost: 4, draw: () => (
    <g transform="translate(100 4)">
      <path d="M0 -16 C 20 -20 28 -4 22 10 C 16 24 6 28 0 30 C -6 28 -16 24 -22 10 C -28 -4 -20 -20 0 -16Z" fill="#ff8fa8" {...S} />
      {[[-10, 0], [8, -4], [0, 12], [12, 10], [-12, 14]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={1.8} ry={2.6} fill="#fff3b0" />)}
      <path d="M-15 -18 L-5 -14 L0 -26 L5 -14 L15 -18 L9 -9 L-9 -9Z" fill="#8fdcb8" {...S} strokeWidth={2.5} />
    </g>
  ) },
  { id: 'partyHat', slot: 'hat', cost: 5, draw: () => (
    <g transform="translate(128 26) rotate(18)">
      <path d="M-20 0 L0 -58 L20 0Z" fill="#c9e7ff" {...S} />
      <path d="M-14 -16 L12 -24 M-8 -34 L7 -39" stroke="#ff9fbd" strokeWidth={5} strokeLinecap="round" />
      <circle cx={0} cy={-60} r={7} fill="#ffe27a" {...S} strokeWidth={2.5} />
    </g>
  ) },
  { id: 'catEars', slot: 'hat', cost: 5, draw: () => (
    <g>
      {[[52, 46, -20], [148, 46, 20]].map(([x, y, r]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M-16 8 L0 -26 L16 8Z" fill="#fff4e3" {...S} />
          <path d="M-8 4 L0 -14 L8 4Z" fill="#ffc2d6" />
        </g>
      ))}
    </g>
  ) },
  { id: 'sakuraPin', slot: 'hat', cost: 3, draw: () => <g>{flower(46, 66, '#ffd6e4', 8)}{flower(64, 80, '#ffc2d6', 6)}</g> },
  { id: 'starClip', slot: 'hat', cost: 3, draw: () => <path d={starD(152, 62, 15)} fill="#ffe27a" {...S} strokeWidth={3} /> },
  { id: 'chefHat', slot: 'hat', cost: 0, badge: 'littleChef', draw: () => (
    <g transform="translate(100 -4)">
      <path d="M-30 8 C -54 8 -54 -34 -26 -28 C -26 -52 6 -56 10 -38 C 30 -54 56 -30 34 -6 L30 8Z" fill="#fff" {...S} />
      <rect x={-30} y={6} width={60} height={20} rx={6} fill="#fff6e9" {...S} />
    </g>
  ) },
  { id: 'crown', slot: 'hat', cost: 0, badge: 'starCollector', draw: () => (
    <g transform="translate(100 8)">
      <path d="M-30 12 L-34 -22 L-16 -6 L0 -30 L16 -6 L34 -22 L30 12Z" fill="#ffe27a" {...S} />
      <circle cx={0} cy={0} r={5} fill="#ff8fb1" {...S} strokeWidth={2} />
      <circle cx={-18} cy={4} r={3.5} fill="#9ee3e6" {...S} strokeWidth={1.8} />
      <circle cx={18} cy={4} r={3.5} fill="#b59ce8" {...S} strokeWidth={1.8} />
    </g>
  ) },
  { id: 'wizardHat', slot: 'hat', cost: 0, badge: 'rhythmMaster', draw: () => (
    <g transform="translate(102 22)">
      <ellipse cx={0} cy={4} rx={52} ry={12} fill="#8f7bd6" {...S} />
      <path d="M-28 2 C -20 -30 -6 -60 22 -76 C 10 -50 18 -20 28 2Z" fill="#a88fe0" {...S} />
      <path d={starD(4, -26, 9)} fill="#ffe27a" {...S} strokeWidth={2} />
      <circle cx={-12} cy={-6} r={3} fill="#fff6b0" />
    </g>
  ) },

  // ---------------- face ----------------
  { id: 'roundGlasses', slot: 'face', cost: 0, draw: () => (
    <g fill="#e9f8ff" fillOpacity={0.35} {...S} strokeWidth={3.5}>
      <circle cx={76} cy={140} r={18} />
      <circle cx={124} cy={140} r={18} />
      <path d="M94 138 Q100 132 106 138" fill="none" />
    </g>
  ) },
  { id: 'heartGlasses', slot: 'face', cost: 5, draw: () => (
    <g {...S} strokeWidth={3}>
      {[76, 124].map((x) => (
        <path key={x} d={`M${x} 156 C ${x - 26} 140 ${x - 18} 118 ${x} 130 C ${x + 18} 118 ${x + 26} 140 ${x} 156Z`} fill="#ff8fb1" fillOpacity={0.75} />
      ))}
      <path d="M92 136 Q100 130 108 136" fill="none" />
    </g>
  ) },
  { id: 'starStickers', slot: 'face', cost: 2, draw: () => (
    <g>
      <path d={starD(58, 160, 8)} fill="#ffe27a" {...S} strokeWidth={2} />
      <path d={starD(144, 160, 8)} fill="#ffe27a" {...S} strokeWidth={2} />
    </g>
  ) },
  { id: 'heartCheeks', slot: 'face', cost: 2, draw: () => (
    <g fill="#ff6f9b" opacity={0.85}>
      {[62, 138].map((x) => <path key={x} d={`M${x} 164 C ${x - 10} 158 ${x - 7} 149 ${x} 154 C ${x + 7} 149 ${x + 10} 158 ${x} 164Z`} />)}
    </g>
  ) },

  // ---------------- neck ----------------
  { id: 'bowtie', slot: 'neck', cost: 0, draw: () => (
    <g transform="translate(100 182)">
      <path d="M0 0 L-18 -10 L-18 10Z M0 0 L18 -10 L18 10Z" fill="#9ee3e6" {...S} strokeWidth={3} />
      <circle r={5} fill="#c9e7ff" {...S} strokeWidth={2.5} />
    </g>
  ) },
  { id: 'scarf', slot: 'neck', cost: 4, draw: () => (
    <g>
      <path d="M50 174 C 80 186 120 186 150 174 L152 186 C 120 198 80 198 48 186Z" fill="#ffc2d6" {...S} strokeWidth={3} />
      <path d="M128 188 L136 210 L148 206 L140 184" fill="#ff9fbd" {...S} strokeWidth={3} />
      <path d="M64 182 V190 M80 186 V194 M120 186 V194" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
    </g>
  ) },
  { id: 'bellCollar', slot: 'neck', cost: 3, draw: () => (
    <g>
      <path d="M54 176 C 80 188 120 188 146 176" fill="none" stroke="#ff8fb1" strokeWidth={7} strokeLinecap="round" />
      <circle cx={100} cy={190} r={8} fill="#ffe27a" {...S} strokeWidth={2.5} />
      <path d="M95 192 H105" stroke={O} strokeWidth={2} />
    </g>
  ) },
  { id: 'flowerLei', slot: 'neck', cost: 5, draw: () => (
    <g>
      {[56, 74, 92, 110, 128, 146].map((x, i) => flower(x, 178 + Math.sin((i / 5) * Math.PI) * 9, ['#ffc2d6', '#fff0a8', '#e0d2ff'][i % 3], 6))}
    </g>
  ) },

  // ---------------- body ----------------
  { id: 'tutu', slot: 'body', cost: 0, draw: () => (
    <g>
      <path d="M44 184 C 40 196 52 202 60 198 C 66 206 80 206 86 200 C 94 208 106 208 114 200 C 120 206 134 206 140 198 C 148 202 160 196 156 184 C 120 194 80 194 44 184Z" fill="#ffd6e4" {...S} strokeWidth={3} />
      <path d="M50 186 C 80 194 120 194 150 186" fill="none" stroke="#ff9fbd" strokeWidth={4} strokeLinecap="round" />
    </g>
  ) },
  { id: 'apron', slot: 'body', cost: 3, draw: () => (
    <g>
      <path d="M66 174 H134 L138 200 C 120 206 80 206 62 200Z" fill="#fff" {...S} strokeWidth={3} />
      <rect x={86} y={182} width={28} height={14} rx={5} fill="#ffd6e4" {...S} strokeWidth={2.5} />
      <path d="M62 200 C 80 206 120 206 138 200" fill="none" stroke="#ff9fbd" strokeWidth={3} strokeDasharray="5 4" />
    </g>
  ) },
  { id: 'leafSkirt', slot: 'body', cost: 4, draw: () => (
    <g>
      {[50, 66, 82, 98, 114, 130, 146].map((x, i) => (
        <path key={x} d={`M${x} 182 C ${x - 9} 192 ${x - 4} 204 ${x + 2} 206 C ${x + 8} 200 ${x + 10} 190 ${x} 182Z`} fill={i % 2 ? '#a9e6c3' : '#8fdcb8'} {...S} strokeWidth={2.5} />
      ))}
    </g>
  ) },
  { id: 'starBelt', slot: 'body', cost: 3, draw: () => (
    <g>
      <path d="M50 184 C 80 194 120 194 150 184" fill="none" stroke="#c9b6f2" strokeWidth={9} strokeLinecap="round" />
      <path d={starD(100, 191, 11)} fill="#ffe27a" {...S} strokeWidth={2.5} />
    </g>
  ) },

  // ---------------- hand (held items) ----------------
  { id: 'tulipHand', slot: 'hand', cost: 0, draw: () => (
    <g transform="translate(168 150) rotate(16)">
      <path d="M0 10 V-34" stroke="#5fc49a" strokeWidth={4} strokeLinecap="round" />
      <path d="M-12 -34 C -14 -52 -6 -56 0 -48 C 6 -56 14 -52 12 -34 C 6 -28 -6 -28 -12 -34Z" fill="#ff9fbd" {...S} strokeWidth={3} />
    </g>
  ) },
  { id: 'lollipop', slot: 'hand', cost: 3, draw: () => (
    <g transform="translate(168 150) rotate(12)">
      <path d="M0 10 V-30" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
      <path d="M0 10 V-30" stroke={O} strokeWidth={1.5} />
      <circle cx={0} cy={-44} r={16} fill="#ffc2d6" {...S} strokeWidth={3} />
      <path d="M0 -44 m-2 0 a3 3 0 1 1 5 1 a7 7 0 1 1 -10 -4 a11 11 0 1 1 15 8" fill="none" stroke="#ff6f9b" strokeWidth={3} />
    </g>
  ) },
  { id: 'teddyHand', slot: 'hand', cost: 6, draw: () => (
    <g transform="translate(30 166) scale(0.55)">
      <circle cx={-18} cy={-28} r={9} fill="#e8b98a" {...S} strokeWidth={3} />
      <circle cx={18} cy={-28} r={9} fill="#e8b98a" {...S} strokeWidth={3} />
      <ellipse cx={0} cy={18} rx={22} ry={18} fill="#e8b98a" {...S} strokeWidth={3} />
      <circle cx={0} cy={-12} r={20} fill="#f0c89c" {...S} strokeWidth={3} />
      <circle cx={-7} cy={-14} r={2.6} fill={O} /><circle cx={7} cy={-14} r={2.6} fill={O} />
      <ellipse cx={0} cy={-5} rx={6} ry={4} fill="#fff4e3" />
    </g>
  ) },
  { id: 'starWand', slot: 'hand', cost: 0, badge: 'starCatcher', draw: () => (
    <g transform="translate(166 154) rotate(24)">
      <path d="M0 8 V-36" stroke="#c9b6f2" strokeWidth={6} strokeLinecap="round" />
      <path d="M0 8 V-36" stroke={O} strokeWidth={1.5} />
      <path d={starD(0, -50, 17)} fill="#ffe27a" {...S} strokeWidth={3} />
      <circle cx={16} cy={-66} r={3} fill="#fff6b0" />
      <circle cx={-14} cy={-70} r={2} fill="#fff6b0" />
    </g>
  ) },

  // ---------------- back (drawn behind Yumori) ----------------
  { id: 'balloon', slot: 'back', cost: 0, draw: () => (
    <g>
      <path d="M38 162 C 30 120 24 90 20 58" fill="none" stroke={O} strokeWidth={2} />
      <ellipse cx={18} cy={30} rx={22} ry={27} fill="#c9e7ff" {...S} strokeWidth={3} />
      <ellipse cx={10} cy={20} rx={5} ry={9} fill="#fff" opacity={0.7} transform="rotate(20 10 20)" />
      <path d="M14 57 L22 57 L18 63Z" fill="#9ec9ef" {...S} strokeWidth={2} />
    </g>
  ) },
  { id: 'cape', slot: 'back', cost: 5, draw: () => (
    <g>
      <path d="M40 120 C 20 160 18 196 34 210 L166 210 C 182 196 180 160 160 120Z" fill="#ff9fbd" {...S} />
      <path d="M40 120 C 30 150 28 180 34 206" fill="none" stroke="#ffc2d6" strokeWidth={5} strokeLinecap="round" />
    </g>
  ) },
  { id: 'wings', slot: 'back', cost: 0, badge: 'creativeSoul', draw: () => (
    <g opacity={0.95}>
      {[-1, 1].map((d) => (
        <g key={d} transform={`translate(100 150) scale(${d} 1)`}>
          <path d="M40 -6 C 70 -60 112 -40 92 -4 C 108 10 92 40 46 18Z" fill="#e0d2ff" {...S} strokeWidth={3} />
          <path d="M52 2 C 70 -24 88 -28 84 -10" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
        </g>
      ))}
    </g>
  ) },
  { id: 'butterflyFriend', slot: 'back', cost: 4, draw: () => (
    <g transform="translate(176 92) rotate(12)" className="float">
      <ellipse cx={-9} cy={-6} rx={10} ry={12} fill="#ffd6a8" {...S} strokeWidth={2.5} />
      <ellipse cx={9} cy={-6} rx={10} ry={12} fill="#ffd6a8" {...S} strokeWidth={2.5} />
      <ellipse cx={-7} cy={10} rx={7} ry={8} fill="#ffc2d6" {...S} strokeWidth={2.5} />
      <ellipse cx={7} cy={10} rx={7} ry={8} fill="#ffc2d6" {...S} strokeWidth={2.5} />
      <rect x={-2.5} y={-12} width={5} height={26} rx={2.5} fill={O} />
    </g>
  ) },
  // ---------------- exclusive: secret packaging codes ----------------
  { id: 'royalTiara', slot: 'hat', cost: 0, special: 'royal', draw: () => (
    <g transform="translate(100 18)">
      <path d="M-44 10 C -30 -8 -18 -14 0 -30 C 18 -14 30 -8 44 10 C 20 2 -20 2 -44 10Z" fill="#ffe27a" {...S} strokeWidth={3} />
      {[-30, -15, 15, 30].map((x) => <circle key={x} cx={x} cy={x === -30 || x === 30 ? 0 : -10} r={4} fill="#fff6e9" {...S} strokeWidth={2} />)}
      <path d="M0 -30 L8 -18 L0 -6 L-8 -18Z" fill="#ff8fb1" {...S} strokeWidth={2.5} />
      <circle cx={-3} cy={-21} r={2} fill="#fff" />
    </g>
  ) },
  { id: 'bunnyEars', slot: 'hat', cost: 0, special: 'bunny', draw: () => (
    <g>
      {[-1, 1].map((d) => (
        <g key={d} transform={`translate(${100 + d * 30} 40) rotate(${d * 16})`}>
          <path d="M-12 4 C -17 -24 -11 -46 0 -48 C 11 -46 17 -24 12 4Z" fill="#fff6f9" {...S} strokeWidth={3} />
          <path d="M-5.5 0 C -8 -20 -5.5 -36 0 -38 C 5.5 -36 8 -20 5.5 0Z" fill="#ffc2d6" />
        </g>
      ))}
    </g>
  ) },
  { id: 'clayApron', slot: 'body', cost: 0, special: 'artisan', draw: () => (
    <g>
      <path d="M64 170 H136 L142 202 C 120 208 80 208 58 202Z" fill="#e9a47a" {...S} strokeWidth={3} />
      <path d="M64 170 C 70 160 76 156 80 152 M136 170 C 130 160 124 156 120 152" fill="none" stroke="#c97f58" strokeWidth={4} strokeLinecap="round" />
      <rect x={82} y={180} width={36} height={16} rx={6} fill="#f6c6a6" {...S} strokeWidth={2.5} />
      <circle cx={92} cy={188} r={3} fill="#ff9fbd" /><circle cx={100} cy={188} r={3} fill="#9ee3e6" /><circle cx={108} cy={188} r={3} fill="#ffe27a" />
      <path d="M70 198 C 74 194 78 200 82 196" fill="none" stroke="#c97f58" strokeWidth={2.5} strokeLinecap="round" />
    </g>
  ) },
  { id: 'starCape', slot: 'back', cost: 0, special: 'starlight', draw: () => (
    <g>
      <path d="M40 120 C 20 160 18 196 34 210 L166 210 C 182 196 180 160 160 120Z" fill="#5b4f9a" {...S} />
      {[[44, 160, 6], [62, 196, 5], [158, 158, 6], [140, 196, 5], [30, 196, 4], [170, 190, 4]].map(([x, y, r], i) => <path key={i} d={starD(x, y, r)} fill="#ffe27a" />)}
      <path d="M40 120 C 30 150 28 180 34 206" fill="none" stroke="#7d70c4" strokeWidth={5} strokeLinecap="round" />
    </g>
  ) },
  // ---------------- exclusive: seasonal events ----------------
  { id: 'snowHat', slot: 'hat', cost: 0, special: 'winter', draw: () => (
    <g transform="translate(100 22)">
      <path d="M-46 10 C -46 -30 46 -30 46 10Z" fill="#ff8f9f" {...S} strokeWidth={3} />
      <rect x={-50} y={4} width={100} height={16} rx={8} fill="#fff6f9" {...S} strokeWidth={3} />
      <path d="M-24 -10 V2 M-8 -16 V2 M8 -16 V2 M24 -10 V2" stroke="#ffc2c8" strokeWidth={3} strokeLinecap="round" />
      <circle cx={0} cy={-30} r={11} fill="#fff" {...S} strokeWidth={3} />
    </g>
  ) },
  { id: 'cozyScarf', slot: 'neck', cost: 0, special: 'winter', draw: () => (
    <g>
      <path d="M50 174 C 80 186 120 186 150 174 L152 188 C 120 200 80 200 48 188Z" fill="#ff8f9f" {...S} strokeWidth={3} />
      <path d="M66 180 L64 194 M86 184 L85 198 M114 184 L115 198 M134 180 L136 194" stroke="#fff" strokeWidth={6} />
      <path d="M58 188 L50 212 L64 214 L70 190" fill="#ff8f9f" {...S} strokeWidth={3} />
      <path d="M52 214 V220 M57 215 V221 M62 215 V221" stroke="#ff8f9f" strokeWidth={3} strokeLinecap="round" />
    </g>
  ) },
  { id: 'lanternHand', slot: 'hand', cost: 0, special: 'ramadan', draw: () => (
    <g transform="translate(170 146)">
      <path d="M-4 12 L6 -40" stroke="#c99a6a" strokeWidth={5} strokeLinecap="round" />
      <path d="M6 -40 L14 -38" stroke={O} strokeWidth={2} />
      <g transform="translate(16 -22)">
        <path d="M0 -14 V-8" stroke={O} strokeWidth={2} />
        <path d="M-7 -8 H7 L10 -2 H-10Z" fill="#e9b84a" {...S} strokeWidth={2.2} />
        <path d="M-11 -2 C -15 10 -14 18 -9 24 H9 C 14 18 15 10 11 -2Z" fill="#5fc4b0" {...S} strokeWidth={2.5} />
        <ellipse cy={11} rx={5} ry={7} fill="#fff6b0" />
        <path d="M-8 24 H8 L6 29 H-6Z" fill="#e9b84a" {...S} strokeWidth={2} />
      </g>
    </g>
  ) },
  { id: 'sakuraBranch', slot: 'hand', cost: 0, special: 'hanami', draw: () => (
    <g transform="translate(168 152) rotate(18)">
      <path d="M0 10 C 2 -10 -2 -26 4 -44 M2 -22 C 10 -28 14 -34 16 -40" fill="none" stroke="#a9805f" strokeWidth={4} strokeLinecap="round" />
      {flower(4, -48, '#ffc2d6', 7)}{flower(17, -42, '#ffd6e4', 6)}{flower(-6, -28, '#ffd6e4', 5)}
    </g>
  ) },
  { id: 'flagHand', slot: 'hand', cost: 0, special: 'merdeka', draw: () => (
    <g transform="translate(166 152) rotate(10)">
      <path d="M0 10 V-56" stroke={O} strokeWidth={3.5} strokeLinecap="round" />
      <circle cx={0} cy={-58} r={3} fill="#ffe27a" {...S} strokeWidth={1.8} />
      <path d="M2 -54 C 12 -58 22 -50 34 -54 V-41 C 22 -37 12 -45 2 -41Z" fill="#ff6b6b" {...S} strokeWidth={2.2} />
      <path d="M2 -41 C 12 -45 22 -37 34 -41 V-28 C 22 -24 12 -32 2 -28Z" fill="#fff" {...S} strokeWidth={2.2} />
    </g>
  ) },
];

export const itemById = (id: string | null | undefined) => (id ? DRESS_ITEMS.find((i) => i.id === id) : undefined);

/** turn an outfit (slot -> item id, plus optional `tint:<slot>` dyes) into Yumori's layer props */
export function OutfitLayers(items: Record<string, string | null | undefined>): { hat?: ReactNode; over?: ReactNode; under?: ReactNode } {
  const get = (s: Slot) => itemById(items[s] ?? null);
  const art = (i: DressItem) => <g data-sway={i.id}>{dyed(i.id, i.draw, items[tintKey(i.slot)])}</g>;
  const hat = get('hat');
  const back = get('back');
  const overParts = (['body', 'neck', 'face', 'hand'] as Slot[]).map((s) => get(s)).filter(Boolean) as DressItem[];
  return {
    hat: hat ? <g key="hat">{art(hat)}</g> : undefined,
    under: back ? <g key="back">{art(back)}</g> : undefined,
    over: overParts.length ? <g key="over">{overParts.map((i) => <g key={i.id}>{art(i)}</g>)}</g> : undefined,
  };
}
