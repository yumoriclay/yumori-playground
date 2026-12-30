import type { ReactElement } from 'react';
import { SCENES } from '../stars/scenes';
import type { Expression } from '../../components/Yumori';
import type { PuzzleDef } from './puzzles';

/**
 * Every puzzle picture as layers, so the very same drawing can be cut into
 * pieces and, once finished, come to life. Square, 360×360.
 */
export interface Item {
  k: string;
  art?: string;
  x: number;
  y: number;
  s?: number;
  rot?: number;
  flip?: boolean;
  o?: number;
  /** plain drawing in picture units (counters, windows) */
  node?: () => ReactElement;
  /** the mascot; x/y is the top left corner */
  yumori?: Expression;
}

export type Fx = 'rain' | 'fireflies' | 'shooting' | 'hearts' | 'confetti' | 'dim' | 'petals';
export interface Add { art: string; x: number; y: number; s: number; from: 'peek' | 'pop' | 'fly'; before?: string; flip?: boolean }
export interface Secret { on: string; add?: Add[]; fx?: Fx; mood?: Expression }
export interface Picture { bg: () => ReactElement; items: Item[]; secrets: [Secret, Secret, Secret]; steam?: [number, number][]; ripples?: [number, number] }

const it = (k: string, x: number, y: number, s = 1, more: Partial<Item> = {}): Item => ({ k, art: k, x, y, s, ...more });
const add = (art: string, x: number, y: number, s: number, from: Add['from'], before?: string, flip?: boolean): Add => ({ art, x, y, s, from, before, flip });

/** scenes are 360×480: keep the middle square */
const scene = (id: string): Pick<Picture, 'bg' | 'items'> => {
  const sc = SCENES.find((x) => x.id === id)!;
  const map = (l: typeof sc.back, t: string) => l.map((p, i): Item => ({ ...p, k: `${t}${i}`, y: p.y - 70 }));
  return { bg: () => <g transform="translate(0 -70)">{sc.bg()}</g>, items: [...map(sc.back, 'b'), ...map(sc.front, 'f')] };
};

export const PICTURES: Record<PuzzleDef['id'], Picture> = {
  portrait: {
    bg: () => (
      <>
        <defs>
          <radialGradient id="pz-portrait-bg" cx="0.5" cy="0.45" r="0.7">
            <stop offset="0" stopColor="#fff8ef" />
            <stop offset="0.6" stopColor="#ffe0ec" />
            <stop offset="1" stopColor="#e7dcff" />
          </radialGradient>
        </defs>
        <rect width={360} height={360} fill="url(#pz-portrait-bg)" />
      </>
    ),
    items: [
      ...Array.from({ length: 12 }, (_, i): Item => {
        const a = (i / 12) * Math.PI * 2;
        return { k: `r${i}`, art: ['flower', 'tulip', 'daisy', 'sparkle'][i % 4], x: 180 + Math.cos(a) * 150, y: 180 + Math.sin(a) * 150, s: 0.42, rot: i * 30 };
      }),
      it('mushroom', 20, 300, 0.8), it('star', 330, 60, 0.6), it('butterfly', 40, 50, 0.55),
      { k: 'yumori', yumori: 'happy', x: 78, y: 70, s: 1.02 },
    ],
    secrets: [
      { on: 'yumori', fx: 'hearts', mood: 'love' },
      { on: 'mushroom', add: [add('hedgehog', 66, 322, 0.55, 'peek')] },
      { on: 'star', add: [add('star', 286, 34, 0.38, 'pop'), add('star', 338, 116, 0.32, 'pop'), add('starRainbow', 236, 24, 0.4, 'pop')], fx: 'shooting' },
    ],
  },
  meadow: {
    ...scene('meadow'),
    secrets: [
      { on: 'b1', fx: 'rain', add: [add('daisy', 118, 285, 0.5, 'pop'), add('flower', 190, 268, 0.45, 'pop'), add('tulip', 290, 300, 0.5, 'pop'), add('daisy', 342, 268, 0.45, 'pop')] },
      { on: 'b4', add: [add('owl', 180, 168, 0.5, 'pop')] },
      { on: 'b3', add: [add('fox', 306, 206, 0.6, 'peek')] },
    ],
  },
  forest: {
    ...scene('forest'),
    secrets: [
      { on: 'b6', add: [add('bunny', 52, 258, 0.62, 'peek')] },
      { on: 'b2', fx: 'petals', add: [add('bird', 268, 112, 0.5, 'fly')] },
      { on: 'b4', add: [add('hedgehog', 246, 306, 0.55, 'pop')] },
    ],
  },
  kitchen: {
    ...scene('kitchen'),
    secrets: [
      { on: 'b2', add: [add('bee', 152, 32, 0.45, 'fly')] },
      { on: 'f0', fx: 'confetti', add: [add('balloon', 48, 128, 0.6, 'pop'), add('balloon', 108, 122, 0.5, 'pop')] },
      { on: 'f5', add: [add('kitty', 236, 318, 0.7, 'peek')] },
    ],
    steam: [[50, 58]],
  },
  sky: {
    ...scene('sky'),
    secrets: [
      { on: 'b0', add: [add('starHeart', 104, 186, 0.42, 'pop'), add('starRainbow', 180, 146, 0.48, 'pop'), add('starHeart', 252, 178, 0.42, 'pop')] },
      { on: 'b3', add: [add('bunny', 302, 100, 0.6, 'peek')] },
      { on: 'f3', add: [add('starDeer', 168, 40, 0.62, 'fly')] },
    ],
  },
  night: {
    ...scene('night'),
    secrets: [
      { on: 'b5', fx: 'fireflies' },
      { on: 'b1', add: [add('owl', 42, 196, 0.5, 'pop')] },
      { on: 'b0', fx: 'shooting', add: [add('star', 176, 84, 0.42, 'pop')] },
    ],
    ripples: [150, 326],
  },
  cafe: {
    bg: () => (
      <>
        <rect width={360} height={360} fill="#fff1e2" />
        {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 40} y={0} width={20} height={170} fill="#ffe0ec" opacity={0.7} />)}
        <rect y={170} width={360} height={190} fill="#f3c98b" />
        {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M0 ${190 + i * 26} H360`} stroke="#e9b26b" strokeWidth={2} opacity={0.5} />)}
      </>
    ),
    items: [
      { k: 'window', x: 0, y: 0, node: () => <rect x={40} y={34} width={120} height={90} rx={14} fill="#cfe8ff" stroke="#fff" strokeWidth={8} /> },
      it('cloud', 100, 74, 0.6), it('garland', 260, 40, 1.3), it('shelf', 260, 120, 1.1), it('teacup', 232, 100, 0.35), it('honey', 286, 100, 0.35),
      { k: 'counter', x: 0, y: 0, node: () => <><rect x={20} y={200} width={320} height={26} rx={10} fill="#e9a6a6" /><rect x={30} y={226} width={300} height={70} fill="#ffd6e4" /></> },
      it('parfait', 80, 180, 0.7), it('cupcake', 150, 186, 0.55), it('drinkStrawberry', 210, 184, 0.6), it('pancakeStack', 285, 186, 0.62),
      it('kitty', 70, 320, 0.7), it('bunny', 290, 320, 0.7, { flip: true }),
      { k: 'yumori', yumori: 'happy', x: 130, y: 222, s: 0.5 },
    ],
    secrets: [
      { on: 'window', add: [add('bird', 140, 112, 0.45, 'fly')] },
      { on: 'pancakeStack', add: [add('bear', 246, 172, 0.75, 'peek', 'counter')] },
      { on: 'garland', fx: 'confetti', mood: 'sparkle' },
    ],
    steam: [[232, 84], [285, 158]],
  },
  room: {
    bg: () => (
      <>
        <rect width={360} height={360} fill="#f6ecff" />
        {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 61) % 360} cy={20 + ((i * 37) % 200)} r={3} fill="#e7dcff" />)}
        <rect y={230} width={360} height={130} fill="#ffe3c8" />
      </>
    ),
    items: [
      it('window', 90, 90, 1.1), it('frame', 240, 70, 0.8), it('fairyLights', 250, 22, 1.2), it('bookshelf', 312, 170, 1.1), it('rugRound', 170, 300, 1.7), it('sofa', 150, 225, 1.25),
      it('floorLamp', 40, 200), it('plantPot', 300, 290, 0.8), it('teddy', 220, 214, 0.5), it('toyBox', 60, 310, 0.7),
      { k: 'yumori', yumori: 'cozy', x: 115, y: 230, s: 0.45 },
    ],
    secrets: [
      { on: 'floorLamp', fx: 'dim', mood: 'sleepy' },
      { on: 'toyBox', add: [add('bunny', 62, 276, 0.55, 'peek')] },
      { on: 'plantPot', add: [add('butterfly', 262, 246, 0.45, 'fly'), add('flower', 326, 256, 0.35, 'pop')] },
    ],
  },
  friends: {
    bg: () => (
      <>
        <defs>
          <linearGradient id="pz-friends-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#cfe8ff" />
            <stop offset="1" stopColor="#fff3e0" />
          </linearGradient>
        </defs>
        <rect width={360} height={360} fill="url(#pz-friends-sky)" />
      </>
    ),
    items: [
      it('rainbow', 180, 110, 2.6), it('sun', 50, 50, 0.7), it('cloud', 300, 50, 0.8),
      { k: 'hills', x: 0, y: 0, node: () => <><path d="M0 230 C 90 200 270 200 360 230 L360 360 L0 360Z" fill="#c4f0dc" /><path d="M0 290 C 120 270 240 300 360 280 L360 360 L0 360Z" fill="#a9e6c3" /></> },
      it('balloon', 300, 150, 0.8), it('bunny', 60, 250, 0.9), it('frog', 300, 270, 0.85), it('duck', 90, 320, 0.75), it('bear', 270, 330, 0.75, { flip: true }),
      it('flower', 30, 330, 0.5), it('tulip', 340, 330, 0.5), it('butterfly', 120, 170, 0.5),
      { k: 'yumori', yumori: 'giggle', x: 110, y: 150, s: 0.7 },
    ],
    secrets: [
      { on: 'sun', add: [add('bird', 112, 40, 0.45, 'fly'), add('bird', 150, 66, 0.35, 'fly')] },
      { on: 'duck', add: [add('duck', 138, 338, 0.4, 'pop'), add('duck', 168, 342, 0.35, 'pop')] },
      { on: 'balloon', fx: 'hearts', add: [add('balloon', 246, 120, 0.55, 'pop'), add('balloon', 338, 112, 0.5, 'pop')], mood: 'laugh' },
    ],
  },
};
