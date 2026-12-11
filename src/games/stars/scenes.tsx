import type { ReactElement } from 'react';
import { Art } from '../../assets/art/art';

/**
 * Hidden-star scenes. Each scene is a 360×480 illustration built from the
 * shared art library. Stars are tucked between objects but always partly
 * visible, gently twinkle, and have a generous invisible tap area so the
 * game stays fair on small phone screens.
 */

export interface HiddenStar {
  x: number;
  y: number;
  r: number; // visual radius in scene units
  rot?: number;
}

export interface Placement {
  art: string;
  x: number;
  y: number;
  s?: number;
  rot?: number;
  flip?: boolean;
  o?: number;
}

export interface Scene {
  id: 'forest' | 'meadow' | 'sky' | 'night' | 'kitchen';
  thumb: string;
  bg: () => ReactElement;
  back: Placement[];
  stars: HiddenStar[];
  front: Placement[];
  starColor: string;
}

export const W = 360;
export const H = 480;

export function Place({ p }: { p: Placement }) {
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${p.rot ?? 0}) scale(${(p.flip ? -1 : 1) * (p.s ?? 1)} ${p.s ?? 1})`} opacity={p.o ?? 1}>
      <Art id={p.art} />
    </g>
  );
}

const hills = (a: string, b: string, c: string) => (
  <>
    <path d={`M0 300 C 80 250 160 270 220 290 C 280 310 320 260 360 270 L360 480 L0 480Z`} fill={a} />
    <path d={`M0 350 C 90 320 170 360 250 340 C 300 328 330 340 360 330 L360 480 L0 480Z`} fill={b} />
    <path d={`M0 410 C 100 390 200 420 360 400 L360 480 L0 480Z`} fill={c} />
  </>
);

export const SCENES: Scene[] = [
  {
    id: 'forest',
    thumb: 'mushroom',
    starColor: '#ffe27a',
    bg: () => (
      <>
        <defs>
          <linearGradient id="sky-forest" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fdeaff" />
            <stop offset="1" stopColor="#fff6e6" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#sky-forest)" />
        <circle cx={290} cy={70} r={34} fill="#fff0a8" opacity={0.8} />
        {hills('#d8f5e7', '#bfefd8', '#a9e6c3')}
      </>
    ),
    back: [
      { art: 'cloud', x: 70, y: 70, s: 0.9 },
      { art: 'treeRound', x: 60, y: 250, s: 1.6 },
      { art: 'treeSakura', x: 300, y: 240, s: 1.5 },
      { art: 'pine', x: 190, y: 230, s: 1.2 },
      { art: 'mushroomHouse', x: 180, y: 340, s: 1.3 },
      { art: 'bush', x: 300, y: 360, s: 1.1 },
      { art: 'bush', x: 50, y: 360, s: 0.9, flip: true },
    ],
    stars: [
      { x: 132, y: 132, r: 11, rot: 10 },
      { x: 236, y: 296, r: 10, rot: -15 },
      { x: 28, y: 422, r: 12, rot: 5 },
      { x: 332, y: 168, r: 10 },
      { x: 250, y: 448, r: 11, rot: 20 },
    ],
    front: [
      { art: 'mushroom', x: 90, y: 420, s: 0.9 },
      { art: 'mushroomLav', x: 285, y: 430, s: 0.8 },
      { art: 'stones', x: 180, y: 440, s: 0.9 },
      { art: 'butterfly', x: 240, y: 150, s: 0.45, rot: 15 },
      { art: 'daisy', x: 330, y: 420, s: 0.6 },
    ],
  },
  {
    id: 'meadow',
    thumb: 'tulip',
    starColor: '#ffd34d',
    bg: () => (
      <>
        <defs>
          <linearGradient id="sky-meadow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d6f3f4" />
            <stop offset="1" stopColor="#fff8ef" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#sky-meadow)" />
        {hills('#e6f8ef', '#c4f0dc', '#a9e6c3')}
      </>
    ),
    back: [
      { art: 'rainbow', x: 250, y: 120, s: 1.4 },
      { art: 'cloud', x: 80, y: 80, s: 0.8 },
      { art: 'fence', x: 80, y: 300, s: 1.1 },
      { art: 'fence', x: 280, y: 305, s: 1.1 },
      { art: 'treeRound', x: 180, y: 250, s: 1.1 },
      { art: 'sunflower', x: 40, y: 330, s: 1 },
    ],
    stars: [
      { x: 205, y: 72, r: 10 },
      { x: 134, y: 300, r: 10, rot: 12 },
      { x: 330, y: 250, r: 11 },
      { x: 104, y: 394, r: 11, rot: -10 },
      { x: 268, y: 380, r: 10, rot: 25 },
      { x: 186, y: 455, r: 11 },
    ],
    front: [
      { art: 'tulip', x: 70, y: 410, s: 0.9 },
      { art: 'tulip', x: 140, y: 425, s: 0.75, rot: 8 },
      { art: 'daisy', x: 220, y: 410, s: 0.8 },
      { art: 'bluebell', x: 310, y: 410, s: 0.9 },
      { art: 'bunny', x: 240, y: 345, s: 0.8 },
      { art: 'butterfly', x: 110, y: 180, s: 0.55, rot: -15 },
      { art: 'bee', x: 300, y: 200, s: 0.45 },
      { art: 'flower', x: 30, y: 455, s: 0.6 },
      { art: 'flower', x: 335, y: 460, s: 0.55 },
    ],
  },
  {
    id: 'sky',
    thumb: 'cloud',
    starColor: '#ffe27a',
    bg: () => (
      <>
        <defs>
          <linearGradient id="sky-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c9e4ff" />
            <stop offset="0.6" stopColor="#f3e6ff" />
            <stop offset="1" stopColor="#ffe0ec" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#sky-sky)" />
      </>
    ),
    back: [
      { art: 'rainbow', x: 180, y: 260, s: 2.6 },
      { art: 'cloud', x: 70, y: 90, s: 1.3 },
      { art: 'cloud', x: 280, y: 60, s: 1 },
      { art: 'cloud', x: 300, y: 200, s: 1.2, flip: true },
      { art: 'cloud', x: 60, y: 260, s: 1.1 },
      { art: 'yumoriMini', x: 180, y: 330, s: 1 },
    ],
    stars: [
      { x: 150, y: 50, r: 10 },
      { x: 30, y: 170, r: 11, rot: 15 },
      { x: 236, y: 140, r: 10 },
      { x: 340, y: 300, r: 11, rot: -12 },
      { x: 120, y: 360, r: 10 },
      { x: 270, y: 420, r: 11, rot: 30 },
      { x: 50, y: 450, r: 10 },
    ],
    front: [
      { art: 'cloud', x: 180, y: 400, s: 1.9 },
      { art: 'cloud', x: 330, y: 470, s: 1.2 },
      { art: 'cloud', x: 20, y: 380, s: 1.1, flip: true },
      { art: 'sparkle', x: 110, y: 160, s: 0.4 },
      { art: 'sparkle', x: 320, y: 120, s: 0.35 },
      { art: 'butterfly', x: 250, y: 330, s: 0.45 },
      { art: 'sparkle', x: 200, y: 200, s: 0.3 },
    ],
  },
  {
    id: 'night',
    thumb: 'moon',
    starColor: '#fff0a8',
    bg: () => (
      <>
        <defs>
          <linearGradient id="sky-night" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5d4f9e" />
            <stop offset="0.55" stopColor="#9a86d6" />
            <stop offset="1" stopColor="#d9c9f5" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#sky-night)" />
        {Array.from({ length: 26 }, (_, i) => (
          <circle key={i} cx={(i * 71) % 360} cy={(i * 43) % 220} r={i % 3 === 0 ? 1.8 : 1.1} fill="#fff" opacity={0.6} />
        ))}
        {hills('#8a7cc6', '#7e9fd0', '#9bc7dd')}
      </>
    ),
    back: [
      { art: 'moon', x: 280, y: 80, s: 1.2 },
      { art: 'pine', x: 40, y: 280, s: 1.3 },
      { art: 'pine', x: 100, y: 300, s: 0.9 },
      { art: 'torii', x: 260, y: 300, s: 1.1 },
      { art: 'pond', x: 170, y: 400, s: 1.7 },
      { art: 'stoneLantern', x: 330, y: 380, s: 0.9 },
    ],
    stars: [
      { x: 70, y: 70, r: 10 },
      { x: 188, y: 150, r: 9 },
      { x: 330, y: 190, r: 10, rot: 20 },
      { x: 150, y: 290, r: 10 },
      { x: 300, y: 340, r: 9, rot: -15 },
      { x: 120, y: 398, r: 9 },
      { x: 30, y: 430, r: 10 },
      { x: 235, y: 462, r: 10, rot: 10 },
    ],
    front: [
      { art: 'frog', x: 225, y: 395, s: 0.6 },
      { art: 'paperLantern', x: 130, y: 60, s: 0.6 },
      { art: 'paperLantern', x: 210, y: 70, s: 0.55 },
      { art: 'bush', x: 70, y: 380, s: 0.8 },
      { art: 'mushroomLav', x: 330, y: 450, s: 0.7 },
      { art: 'cloud', x: 60, y: 170, s: 0.7, o: 0.8 },
    ],
  },
  {
    id: 'kitchen',
    thumb: 'cupcake',
    starColor: '#ffd34d',
    bg: () => (
      <>
        <rect width={W} height={H} fill="#fff3f7" />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={i * 40} y={0} width={20} height={300} fill="#ffe7ef" />
        ))}
        <rect x={20} y={40} width={110} height={90} rx={10} fill="#d6f3f4" stroke="#6b4a5a" strokeWidth={3} />
        <path d="M75 40 V130 M20 85 H130" stroke="#6b4a5a" strokeWidth={3} />
        <rect x={0} y={170} width={W} height={10} rx={3} fill="#f3c98b" stroke="#6b4a5a" strokeWidth={2.5} />
        <rect x={0} y={300} width={W} height={180} fill="#fbe3c8" />
        <rect x={0} y={296} width={W} height={14} rx={4} fill="#f3c98b" stroke="#6b4a5a" strokeWidth={2.5} />
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={10 + i * 60} y={330} width={44} height={130} rx={8} fill="#fff6e9" stroke="#e2c4a0" strokeWidth={2} />
        ))}
      </>
    ),
    back: [
      { art: 'paperLantern', x: 230, y: 60, s: 0.8 },
      { art: 'teacup', x: 50, y: 150, s: 0.5 },
      { art: 'honey', x: 120, y: 145, s: 0.5 },
      { art: 'milk', x: 190, y: 140, s: 0.55 },
      { art: 'cookie', x: 320, y: 150, s: 0.45 },
      { art: 'yumoriMini', x: 180, y: 260, s: 0.9 },
    ],
    stars: [
      { x: 160, y: 30, r: 9 },
      { x: 98, y: 64, r: 8 },
      { x: 300, y: 104, r: 9, rot: 15 },
      { x: 258, y: 154, r: 8 },
      { x: 30, y: 270, r: 9 },
      { x: 330, y: 230, r: 9, rot: -10 },
      { x: 84, y: 360, r: 9 },
      { x: 212, y: 404, r: 9, rot: 12 },
      { x: 262, y: 446, r: 9 },
      { x: 150, y: 462, r: 9, rot: -20 },
    ],
    front: [
      { art: 'cupcake', x: 80, y: 260, s: 0.65 },
      { art: 'pudding', x: 270, y: 262, s: 0.6 },
      { art: 'strawberry', x: 130, y: 280, s: 0.4, rot: -15 },
      { art: 'dango', x: 225, y: 270, s: 0.5 },
      { art: 'onigiri', x: 340, y: 280, s: 0.4 },
      { art: 'peach', x: 300, y: 380, s: 0.55 },
      { art: 'lemonCandy', x: 40, y: 420, s: 0.5 },
    ],
  },
];

export function hintRating(hintsUsed: number) {
  return hintsUsed === 0 ? 3 : hintsUsed === 1 ? 2 : 1;
}
export const MAX_HINTS = 3;
