/**
 * Toppings as they look once they are prepared for a cake: cut, stemmed, ready
 * to sit in cream. (0,0) is the point that touches the cake; about 26 units wide.
 * Three views each, so a row of strawberries never looks stamped.
 */
import type { ReactNode } from 'react';
import { ING } from '../cafeRecipes';

export interface Placed { id: string; x: number; y: number; v?: number; a?: number; s?: number; u?: number }

/** half the width that rests on the cake; 0 = lies flat, nothing to sink in */
const FOOT: Record<string, [number, number, number]> = {
  strawberry: [11, 10, 12], blueberry: [6, 10, 10], cherry: [8, 13, 8], banana: [0, 0, 9], chocolate: [10, 8, 9], redBean: [10, 10, 10],
  yuzu: [11, 0, 11], lemon: [11, 0, 11], mint: [5, 5, 4], sakura: [0, 0, 0], peaFlower: [0, 0, 0], mushroom: [8, 0, 9], cream: [13, 13, 13],
  peach: [11, 9, 11], melon: [8, 12, 8], sprinkles: [0, 0, 0],
};
const HIGH: Record<string, number> = { strawberry: 25, blueberry: 12, cherry: 15, banana: 9, chocolate: 14, redBean: 8, yuzu: 18, lemon: 18, mint: 18, sakura: 6, peaFlower: 6, mushroom: 18, cream: 20, peach: 13, melon: 15 };
export const footOf = (id: string, v = 0) => (FOOT[id] ?? [9, 9, 9])[v % 3];
export const highOf = (id: string) => HIGH[id] ?? 14;
/** how much room it takes next to its neighbours */
export const roomOf = (id: string, v = 0) => (id === 'sprinkles' ? 0 : footOf(id, v) || 10);

export const GRAIN_COLORS = ['#ff7fa5', '#ffd23f', '#6cc4f5', '#7fd3a0', '#b79be8'];
/** one shake of sprinkles: x, y, turn, colour */
export const GRAINS: [number, number, number, number][] = [[-9, -3, 20, 0], [-3, 4, 100, 1], [4, -5, 60, 2], [9, 2, 150, 3], [-6, 7, 10, 4], [2, 0, 130, 0], [7, 8, 75, 1], [-1, -8, 165, 3], [12, -4, 35, 4]];

/** the cream that rises around something pressed into it */
export const lipPath = (w: number) => `M${-w * 1.12} 0 C ${-w * 0.7} ${w * 0.5} ${w * 0.7} ${w * 0.5} ${w * 1.12} 0 C ${w * 1.26} ${w * 0.46} ${w * 0.72} ${w * 0.82} 0 ${w * 0.82} C ${-w * 0.72} ${w * 0.82} ${-w * 1.26} ${w * 0.46} ${-w * 1.12} 0 Z`;

const J = { strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const, strokeWidth: 1.6 };
const seeds = (p: [number, number][]) => p.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={0.9} ry={1.5} fill="#ffe08a" stroke="#c93657" strokeWidth={0.4} />);

function Berry({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#5a6fc4" stroke="#33407f" {...J} />
      <path d={`M${-r * 0.8} ${r * 0.35} A ${r} ${r} 0 0 0 ${r * 0.8} ${r * 0.35} A ${r * 1.3} ${r * 1.3} 0 0 1 ${-r * 0.8} ${r * 0.35} Z`} fill="#3e4f9c" opacity={0.7} />
      <path d="M0 -3.4 L1 -1.4 L3.2 -1.8 L1.9 0 L3 1.8 L0.8 1.2 L0 3 L-0.8 1.2 L-3 1.8 L-1.9 0 L-3.2 -1.8 L-1 -1.4 Z" transform={`translate(${r * 0.12} ${-r * 0.4}) scale(${r / 8} ${r / 11})`} fill="#33407f" />
      <ellipse cx={-r * 0.45} cy={-r * 0.35} rx={r * 0.24} ry={r * 0.34} fill="#fff" opacity={0.65} transform="rotate(30)" />
    </g>
  );
}
function CherryBall({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#e8304f" stroke="#8f1c38" {...J} />
      <path d={`M${-r * 0.9} ${r * 0.2} A ${r} ${r} 0 0 0 ${r * 0.9} ${r * 0.2} A ${r * 1.2} ${r * 1.2} 0 0 1 ${-r * 0.9} ${r * 0.2} Z`} fill="#b01d3c" opacity={0.75} />
      <ellipse cy={-r * 0.72} rx={r * 0.34} ry={r * 0.14} fill="#8f1c38" />
      <path d={`M${-r * 0.62} ${-r * 0.1} Q ${-r * 0.6} ${-r * 0.55} ${-r * 0.24} ${-r * 0.62}`} fill="none" stroke="#fff" strokeWidth={r * 0.26} strokeLinecap="round" opacity={0.85} />
    </g>
  );
}
function Wheel({ peel, flesh, flat }: { peel: string; flesh: string; flat?: boolean }) {
  return (
    <g>
      <circle r={12} fill={peel} stroke="#a8761c" {...J} />
      <circle r={10.2} fill="#fffbe6" />
      {Array.from({ length: 8 }, (_, i) => <path key={i} d="M0 -1.4 L-3.1 -8.2 Q 0 -10 3.1 -8.2 Z" fill={flesh} transform={`rotate(${i * 45})`} />)}
      <path d="M-7 -6 Q -4 -9 0 -9.2" fill="none" stroke="#fff" strokeWidth={flat ? 1.4 : 2} strokeLinecap="round" opacity={0.8} />
    </g>
  );
}
const Leaf = ({ a, l = 15 }: { a: number; l?: number }) => (
  <g transform={`rotate(${a})`}>
    <path d={`M0 0 C ${-l * 0.42} ${-l * 0.3} ${-l * 0.36} ${-l * 0.8} 0 ${-l} C ${l * 0.36} ${-l * 0.8} ${l * 0.42} ${-l * 0.3} 0 0 Z`} fill="#5cc48c" stroke="#2f7d58" {...J} strokeWidth={1.4} />
    <path d={`M0 -1 L0 ${-l * 0.82} M0 ${-l * 0.35} L${l * 0.17} ${-l * 0.52} M0 ${-l * 0.35} L${-l * 0.17} ${-l * 0.52} M0 ${-l * 0.55} L${l * 0.13} ${-l * 0.7} M0 ${-l * 0.55} L${-l * 0.13} ${-l * 0.7}`} stroke="#c8f2d9" strokeWidth={0.8} fill="none" strokeLinecap="round" />
  </g>
);
function Flower({ c, core, line }: { c: string; core: string; line: string }) {
  return (
    <g>
      {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M0 0 C -6 -4 -6 -11 -2 -12.5 L0 -10.6 L2 -12.5 C 6 -11 6 -4 0 0 Z" fill={c} stroke={line} {...J} strokeWidth={1.2} transform={`rotate(${a})`} />)}
      <circle r={2.6} fill={core} />
      {[20, 92, 164, 236, 308].map((a) => <path key={a} d="M0 -2 L0 -5.4" stroke={core} strokeWidth={0.9} strokeLinecap="round" transform={`rotate(${a})`} />)}
    </g>
  );
}
const Coin = () => (
  <g>
    <path d="M-11 -4 L-11 0 C -11 9 11 9 11 0 L11 -4 Z" fill="#f0cf6a" stroke="#a5762a" {...J} />
    <ellipse cy={-4} rx={11} ry={6.6} fill="#fff2bd" stroke="#a5762a" {...J} />
    <ellipse cy={-4} rx={4.4} ry={2.6} fill="#f7dd8c" />
    {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx={Math.cos(a * 0.01745) * 2.9} cy={-4 + Math.sin(a * 0.01745) * 1.7} rx={0.7} ry={0.5} fill="#8f6a35" />)}
  </g>
);

const wheels = (peel: string, flesh: string): ReactNode[] => [
  <g key="a" transform="translate(0 -7) rotate(-8) scale(0.92 1)"><Wheel peel={peel} flesh={flesh} /></g>,
  <g key="b" transform="translate(0 -1) scale(1 0.6)"><circle cy={4} r={12} fill={peel} stroke="#a8761c" strokeWidth={1.6} /><Wheel peel={peel} flesh={flesh} flat /></g>,
  <g key="c"><path d="M-12 2 A 12 13 0 0 1 12 2 Z" fill={peel} stroke="#a8761c" {...J} /><path d="M-10 1 A 10 11 0 0 1 10 1 Z" fill="#fffbe6" />{[-66, -33, 0, 33, 66].map((a) => <path key={a} d="M0 -1.4 L-2.6 -8.6 Q 0 -10.2 2.6 -8.6 Z" fill={flesh} transform={`rotate(${a})`} />)}</g>,
];

const ART: Record<string, ReactNode[]> = {
  strawberry: [
    <g key="a">
      <path d="M0 -26 C 7 -25 13 -13 12 -4 C 11 4 -11 4 -12 -4 C -13 -13 -7 -25 0 -26 Z" fill="#fb4f6e" stroke="#a3213f" {...J} />
      <path d="M3 -25 C 9 -21 13 -12 12 -4 C 11.4 1 4 2.4 -2 2 C 7 -3 7.6 -15 3 -25 Z" fill="#d4304f" opacity={0.7} />
      {seeds([[-6, -8], [-1, -14], [4, -8], [-2, -4], [8, -4], [1, -20], [-8, -2], [6, -15]])}
      <path d="M-7.6 -10 Q -6.6 -17 -3 -21" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" opacity={0.8} />
    </g>,
    <g key="b">
      <path d="M0 -26 C 7 -25 12 -13 11 -4 C 10 3 -10 3 -11 -4 C -12 -13 -7 -25 0 -26 Z" fill="#fb4f6e" stroke="#a3213f" {...J} />
      <path d="M0 -22 C 5 -20 9 -12 8.4 -5 C 7 0 -7 0 -8.4 -5 C -9 -12 -5 -20 0 -22 Z" fill="#ff9db0" />
      <path d="M0 -17 C 3 -15 5 -9 4 -4.6 C 3 -2 -3 -2 -4 -4.6 C -5 -9 -3 -15 0 -17 Z" fill="#fff3f2" />
      {[-1, 1].map((k) => <path key={k} d={`M${k * 4.6} -5 L${k * 7.4} -4 M${k * 4.6} -9 L${k * 7.6} -9.4 M${k * 3.4} -13 L${k * 5.6} -14.6`} stroke="#fff3f2" strokeWidth={1} strokeLinecap="round" />)}
      <path d="M-5.6 -15 Q -4 -19 -2 -20" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" opacity={0.9} />
    </g>,
    <g key="c">
      <path d="M-12 -9 C -13 -17 -1 -19 7 -14 C 13 -10 16 -5 14 -3 C 9 3 -11 5 -12 -9 Z" fill="#fb4f6e" stroke="#a3213f" {...J} />
      <path d="M-11 -5 C -8 2 6 2.6 14 -3 C 15 -5 12 -8 10 -10 C 8 -4 -4 -1 -11 -5 Z" fill="#d4304f" opacity={0.7} />
      {seeds([[-5, -11], [0, -7], [4, -11], [8, -6], [-5, -4], [2, -2]])}
      <path d="M-11 -9 L-18 -14 L-14 -9 L-19 -6 L-13 -6 L-14 -1 L-10 -5 Z" fill="#62c46f" stroke="#2f7d45" {...J} strokeWidth={1.3} />
      <path d="M-5 -14.6 Q 1 -16 6 -12.6" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" opacity={0.75} />
    </g>,
  ],
  blueberry: [<Berry key="a" x={0} y={-5} r={7} />, <g key="b"><Berry x={5} y={-6} r={6} /><Berry x={-5} y={-4.4} r={6.6} /></g>, <g key="c"><Berry x={0} y={-10} r={5.6} /><Berry x={6} y={-3.6} r={6} /><Berry x={-6} y={-3.6} r={6} /></g>],
  cherry: [
    <g key="a"><CherryBall x={0} y={-6.4} r={8.4} /><path d="M0 -12 C 1 -20 5 -25 10 -27" fill="none" stroke="#5d7a3a" strokeWidth={2} strokeLinecap="round" /></g>,
    <g key="b"><path d="M-7 -11 C -5 -20 1 -25 5 -28 C 5 -21 7 -16 7 -11" fill="none" stroke="#5d7a3a" strokeWidth={1.8} strokeLinecap="round" /><CherryBall x={7} y={-5.6} r={7} /><CherryBall x={-6.6} y={-5} r={7.4} /></g>,
    <g key="c"><CherryBall x={0} y={-6.4} r={8.4} /><path d="M0 -12 C -2 -19 -7 -23 -12 -22" fill="none" stroke="#5d7a3a" strokeWidth={2} strokeLinecap="round" /></g>,
  ],
  banana: [<Coin key="a" />, <g key="b"><g transform="translate(5 -3) rotate(6)"><Coin /></g><g transform="translate(-5 2) rotate(-8)"><Coin /></g></g>, <g key="c" transform="translate(0 -9) rotate(-14)"><ellipse cx={3} rx={9} ry={11} fill="#f0cf6a" stroke="#a5762a" {...J} /><ellipse rx={9} ry={11} fill="#fff2bd" stroke="#a5762a" {...J} /><ellipse rx={3.6} ry={4.4} fill="#f7dd8c" />{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={Math.cos(a * 0.01745) * 2.2} cy={Math.sin(a * 0.01745) * 2.8} rx={0.6} ry={0.9} fill="#8f6a35" />)}</g>],
  chocolate: [
    <g key="a" transform="rotate(-10)"><path d="M-12 -9 L10 -9 C 15 -9 15 1 10 1 L-12 1 Z" fill="#7a4632" stroke="#46231a" {...J} /><ellipse cx={-12} cy={-4} rx={3} ry={5} fill="#94604a" stroke="#46231a" {...J} /><path d="M-12 -4 q 1.6 -1.6 1 1" fill="none" stroke="#46231a" strokeWidth={1.1} /><path d="M-7 -6.6 L8 -6.6" stroke="#c08a70" strokeWidth={1.8} strokeLinecap="round" /><path d="M-6 -1.6 L9 -1.6" stroke="#5c3022" strokeWidth={1.2} strokeLinecap="round" /></g>,
    <g key="b"><rect x={-2} y={-24} width={5} height={26} rx={1.4} fill="#7a4632" stroke="#46231a" {...J} transform="rotate(16)" /><rect x={-3} y={-20} width={5} height={22} rx={1.4} fill="#8a5440" stroke="#46231a" {...J} transform="rotate(-14)" /><path d="M-6.6 -17 L-3.4 -5" stroke="#c08a70" strokeWidth={1.3} strokeLinecap="round" /></g>,
    <g key="c" transform="rotate(8)"><path d="M-9 1 L-9 -13 L-1 -19 L9 -15 L9 1 Z" fill="#7a4632" stroke="#46231a" {...J} /><path d="M-9 -6 L9 -6 M0 -18 L0 1" stroke="#5c3022" strokeWidth={1.4} /><path d="M-6.6 -11 L-2.6 -14.4" stroke="#c08a70" strokeWidth={1.8} strokeLinecap="round" /></g>,
  ],
  redBean: [[[-7, -1, 10], [6, 0, -20], [0, -4, 40], [-3, 2, -10], [4, -6, 15]], [[-6, 0, -30], [1, 1, 20], [7, -1, 50], [-2, -5, 0], [4, -6, -20]], [[-7, 0, 30], [0, 1, -10], [7, 0, -40], [-3, -5, 10], [3, -5, -30], [0, -9, 15]]].map((b, i) => <g key={i}>{b.map(([x, y, a], k) => <g key={k} transform={`translate(${x} ${y}) rotate(${a})`}><ellipse rx={5} ry={3.5} fill="#8a3345" stroke="#4e1826" {...J} strokeWidth={1.3} /><ellipse cx={-1.4} cy={-1.2} rx={1.7} ry={0.8} fill="#fff" opacity={0.55} /></g>)}</g>),
  yuzu: wheels('#ffc93a', '#ffe27a'),
  lemon: wheels('#ffdd45', '#fff08c'),
  mint: [<g key="a"><Leaf a={-52} l={14} /><Leaf a={52} l={14} /><Leaf a={0} l={18} /></g>, <g key="b"><Leaf a={-34} l={17} /><Leaf a={30} l={15} /></g>, <g key="c"><Leaf a={18} l={19} /></g>],
  sakura: [<g key="a" transform="scale(1 0.74)"><Flower c="#ffc4d8" core="#ef6f97" line="#d4799a" /></g>, <g key="b" transform="rotate(24) scale(0.82 0.66)"><Flower c="#ffd7e5" core="#ef6f97" line="#d4799a" /></g>, <g key="c">{[[-7, 1, 40], [3, -5, -30], [8, 4, 100]].map(([x, y, a], i) => <path key={i} d="M0 5 C -5 2 -5 -4 -1.6 -5.4 L0 -4 L1.6 -5.4 C 5 -4 5 2 0 5 Z" fill="#ffc4d8" stroke="#d4799a" {...J} strokeWidth={1.1} transform={`translate(${x} ${y}) rotate(${a}) scale(1 0.8)`} />)}</g>],
  peaFlower: [<g key="a" transform="scale(1 0.74)"><Flower c="#7f93f0" core="#ffe27a" line="#4a55b0" /></g>, <g key="b" transform="rotate(24) scale(0.82 0.66)"><Flower c="#97a8f6" core="#ffe27a" line="#4a55b0" /></g>, <g key="c" transform="rotate(-30) scale(0.95 0.7)"><Flower c="#6f83e6" core="#ffe27a" line="#4a55b0" /></g>],
  mushroom: [
    <g key="a"><path d="M-3.6 2 L-3 -7 L3 -7 L3.6 2 Z" fill="#fff6e6" stroke="#8a6248" {...J} /><path d="M-12 -7 C -12 -19 12 -19 12 -7 C 10 -4 5 -6 0 -6 C -5 -6 -10 -4 -12 -7 Z" fill="#fff6e6" stroke="#8a6248" {...J} /><path d="M-12 -7 C -12 -19 12 -19 12 -7 C 9 -14 -9 -14 -12 -7 Z" fill="#c9966c" /><path d="M-6 -7 q 6 3 12 0" fill="none" stroke="#c9a283" strokeWidth={1.4} /></g>,
    <g key="b" transform="scale(1 0.74) rotate(70)"><path d="M-3.6 9 L-3 0 L3 0 L3.6 9 Z" fill="#fff6e6" stroke="#8a6248" {...J} /><path d="M-11 0 C -11 -12 11 -12 11 0 C 5 2 -5 2 -11 0 Z" fill="#fff6e6" stroke="#8a6248" {...J} /><path d="M-11 0 C -11 -12 11 -12 11 0 C 8 -7 -8 -7 -11 0 Z" fill="#c9966c" /></g>,
    <g key="c"><path d="M-10 0 C -12 -15 12 -15 10 0 C 6 4 -6 4 -10 0 Z" fill="#c9966c" stroke="#8a6248" {...J} /><path d="M-6 -6 Q -4 -10 0 -10" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.7} /></g>,
  ],
  chestnut: [0, 1, 2].map((v) => <g key={v} transform={`rotate(${v * 8 - 8})`}><path d="M0 -20 C 3 -15 12 -13 12 -5 C 12 4 -12 4 -12 -5 C -12 -13 -3 -15 0 -20 Z" fill="#a8653a" stroke="#5a2f1c" {...J} /><path d="M-12 -4 C -11 4 11 4 12 -4 C 7 -1 -7 -1 -12 -4 Z" fill="#e2bd8c" /><path d="M-7 -8 Q -6 -12 -2 -14" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" opacity={0.7} /></g>),
  peach: [[-14, 0, 14], [-7, 9, 99], [-9, 9, 99]].map((as, i) => <g key={i}>{as.filter((a) => a < 90).map((a, k) => <g key={k} transform={`translate(${a * 0.4} 0) rotate(${a})`}><path d="M-10 0 C -7 -14 7 -14 10 0 C 5 -5 -5 -5 -10 0 Z" fill="#ffb36b" stroke="#b5672f" {...J} /><path d="M-9 -1 C -5 -6 5 -6 9 -1" fill="none" stroke="#f0705f" strokeWidth={1.8} /><path d="M-4 -9 Q 0 -11 4 -9" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.8} /></g>)}</g>),
  melon: [[[0, -6, 8.4]], [[6, -5, 7], [-6, -4.6, 7.4]], [[0, -6, 8]]].map((b, i) => <g key={i}>{b.map(([x, y, r], k) => <g key={k} transform={`translate(${x} ${y})`}><circle r={r} fill={i === 2 ? '#ffc46b' : '#9fe08a'} stroke={i === 2 ? '#b5762f' : '#4f9a4a'} {...J} /><path d={`M${-r * 0.8} ${r * 0.4} Q 0 ${r * 1.1} ${r * 0.8} ${r * 0.4}`} fill="none" stroke={i === 2 ? '#eda344' : '#74bf62'} strokeWidth={2} /><circle cx={-r * 0.36} cy={-r * 0.38} r={r * 0.24} fill="#fff" opacity={0.8} /></g>)}</g>),
  sprinkles: [0, 1, 2].map((v) => <g key={v} transform={`rotate(${v * 118}) scale(1 0.8)`}>{GRAINS.map(([x, y, a, c], i) => <rect key={i} x={-3} y={-1.2} width={6} height={2.4} rx={1.2} fill={GRAIN_COLORS[c]} stroke="rgba(107,74,90,.45)" strokeWidth={0.5} transform={`translate(${x} ${y}) rotate(${a})`} />)}</g>),
};

/** a piped rosette; `c` is the cream, `d` its shade */
export function Rosette({ c, d, k = 0 }: { c: string; d: string; k?: number }) {
  // k: which nozzle — 0 star, 1 round, 2 petals
  if (k === 1) return (
    <g stroke={d} {...J} strokeWidth={1.4}>
      <path d="M-13 -3 C -14 -10 -8 -13 -5 -16 C -3 -19 -1 -21 1 -25 C 3 -20 5 -17 8 -14 C 13 -10 14 -7 13 -3 C 11 4 -11 4 -13 -3 Z" fill={c} />
      <path d="M-9 -5 C -8 -9 -5 -11 -3 -13" fill="none" stroke="#fff" strokeWidth={2.4} opacity={0.9} />
    </g>
  );
  if (k === 2) return (
    <g stroke={d} {...J} strokeWidth={1.4}>
      <path d="M-15 -3 C -18 -9 -11 -13 -8 -10 C -7 -15 1 -16 2 -11 C 6 -15 13 -13 12 -9 C 18 -8 17 -1 13 0 C 11 5 4 4 2 2 C -2 5 -8 5 -9 1 C -13 2 -16 0 -15 -3 Z" fill={c} />
      <path d="M-9 -6 C -10 -13 -2 -17 1 -14 C 6 -18 12 -12 9 -7 C 8 -2 -6 -1 -9 -6 Z" fill={c} />
      <path d="M-4 -8 C -5 -13 2 -15 4 -12 C 6 -9 1 -6 -1 -8 C -2 -10 1 -11 2 -10" fill="none" opacity={0.8} />
      <path d="M-12 -3 Q -13 -7 -10 -7" fill="none" stroke="#fff" strokeWidth={1.8} opacity={0.9} />
    </g>
  );
  return (
    <g stroke={d} {...J} strokeWidth={1.4}>
      <path d="M-14 -2 C -15 -8 -9 -10 -9 -10 L9 -10 C 9 -10 15 -8 14 -2 C 13 5 -13 5 -14 -2 Z" fill={c} />
      <path d="M-8 -9 C -11 -5 -10 0 -7 3 M-1 -9 C -4 -4 -3 1 0 4 M6 -9 C 4 -4 5 0 8 2.6" fill="none" opacity={0.7} />
      <path d="M-10 -9 C -10 -15 -5 -16 -5 -16 L5 -16 C 5 -16 10 -15 10 -9 C 7 -5 -7 -5 -10 -9 Z" fill={c} />
      <path d="M-4 -15 C -6 -12 -5 -9 -3 -6.6 M3 -15 C 1 -11 2 -9 4 -6.8" fill="none" opacity={0.7} />
      <path d="M-6 -15 C -5 -19 -1 -19 2 -24 C 3 -20 7 -18 6 -15 C 3 -12 -4 -12 -6 -15 Z" fill={c} />
      <path d="M-9 -4 Q -10 -7 -7 -8" fill="none" stroke="#fff" strokeWidth={1.8} opacity={0.9} />
    </g>
  );
}

/** just the topping, standing on (0,0) */
export function ToppingBody({ id, v = 0, cream = '#fffaf2', shade = '#cbb0a8', nozzle }: { id: string; v?: number; cream?: string; shade?: string; nozzle?: boolean }) {
  if (id === 'cream') return <Rosette c={cream} d={shade} k={nozzle ? v : 0} />;
  const art = ART[id];
  if (art) return <>{art[v % 3]}</>;
  return <g><circle cy={-7} r={9} fill={ING[id]?.color ?? '#ffd9e6'} stroke="#6b4a5a" {...J} /><circle cx={-3} cy={-10} r={2.4} fill="#fff" opacity={0.7} /></g>;
}

/** toppings resting on a dish: shadow, the dent they make, and cream closing around them */
export function Toppings({ list, soft, shade = '#cbb0a8' }: { list: Placed[]; soft: string | null; shade?: string }) {
  const all = list.map((p, i) => ({ ...p, v: p.v ?? (i * 2 + p.id.length) % 3, a: p.a ?? ((i * 47) % 21 - 10) / 60, s: p.s ?? 1, u: p.u ?? 0, i }));
  all.sort((a, b) => Number(b.id === 'sprinkles') - Number(a.id === 'sprinkles') || a.y - b.y || a.u - b.u);
  return (
    <>
      {all.map((p) => {
        const w = footOf(p.id, p.v);
        const lip = (soft || p.u) && w > 0 && p.id !== 'cream';
        return (
          <g key={p.i} transform={`translate(${p.x} ${p.y - p.u}) scale(${p.s})`}>
            {p.id !== 'sprinkles' && <ellipse cx={2.5} cy={2.5} rx={(w || 10) * 1.2} ry={(w || 10) * 0.52} fill="#5a2f2a" opacity={0.17} />}
            <g transform={`translate(0 ${lip ? 3 : 0}) rotate(${(p.a * 180) / Math.PI})`}><ToppingBody id={p.id} v={p.v} cream={soft ?? '#fffaf2'} shade={shade} /></g>
            {lip && <path d={lipPath(w)} fill={soft ?? '#fffaf2'} stroke={shade} strokeWidth={0.8} strokeOpacity={0.55} />}
          </g>
        );
      })}
    </>
  );
}

/** a topping on its own, for buttons */
export const ToppingIcon = ({ id, size = 40 }: { id: string; size?: number | string }) => <svg viewBox="-20 -31 40 40" width={size} height={size} aria-hidden><ToppingBody id={id} /></svg>;
