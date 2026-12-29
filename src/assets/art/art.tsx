import type { ReactElement } from 'react';
import { artWorld } from './artWorld';
import { artSpecial } from './artSpecial';
import { artPet } from './artPet';
import { artCafe } from './artCafe';
import { artMenu } from './artMenu';
import { artBand } from './artBand';
import { artGarden } from './artGarden';

/**
 * Original illustration library for Yumori's Little World.
 * Every piece is drawn in a 100×100 box centred on (0,0) so it can be
 * reused as a standalone icon (<ArtIcon/>) or placed inside larger SVG
 * scenes (garden, hidden-star scenes) with a simple transform.
 */

export const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** tiny kawaii face used on foods & friends */
function Face({ x = 0, y = 0, s = 1, cheeks = true }: { x?: number; y?: number; s?: number; cheeks?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={-6} cy={0} rx={2} ry={2.6} fill={O} />
      <ellipse cx={6} cy={0} rx={2} ry={2.6} fill={O} />
      <path d="M-2.5 3.5 Q0 6 2.5 3.5" fill="none" stroke={O} strokeWidth={1.6} strokeLinecap="round" />
      {cheeks && (
        <>
          <ellipse cx={-10} cy={4} rx={3} ry={1.8} fill="#ff8fb1" opacity={0.75} />
          <ellipse cx={10} cy={4} rx={3} ry={1.8} fill="#ff8fb1" opacity={0.75} />
        </>
      )}
    </g>
  );
}

function starPath(r: number, inner = 0.48, points = 5) {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const rad = (Math.PI / points) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * inner;
    d += `${i === 0 ? 'M' : 'L'}${(Math.cos(rad) * rr).toFixed(2)} ${(Math.sin(rad) * rr).toFixed(2)} `;
  }
  return d + 'Z';
}
export const STAR_PATH = starPath(30);

function petals(n: number, rx: number, ry: number, dist: number, fill: string) {
  return Array.from({ length: n }, (_, i) => (
    <ellipse key={i} cx={0} cy={-dist} rx={rx} ry={ry} fill={fill} {...S} transform={`rotate(${(360 / n) * i})`} />
  ));
}

const art: Record<string, () => ReactElement> = {
  strawberry: () => (
    <g>
      <path d="M0 -20 C 24 -24 34 -6 27 12 C 20 30 8 38 0 40 C -8 38 -20 30 -27 12 C -34 -6 -24 -24 0 -20Z" fill="#ff8fa8" {...S} />
      {[[-12, -2], [10, -6], [-2, 10], [14, 12], [-16, 16], [2, 26], [-4, -10]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={1.8} ry={2.6} fill="#fff3b0" />
      ))}
      <path d="M-18 -22 L-6 -18 L0 -32 L6 -18 L18 -22 L10 -12 L-10 -12Z" fill="#8fdcb8" {...S} />
      <ellipse cx={-14} cy={0} rx={4} ry={8} fill="#fff" opacity={0.45} transform="rotate(20 -14 0)" />
      <Face y={6} s={0.9} />
    </g>
  ),
  cookie: () => (
    <g>
      <circle r={32} fill="#f3c98b" {...S} />
      <circle r={25} fill="none" stroke="#e2ad6a" strokeWidth={2} strokeDasharray="3 5" />
      {[[-14, -14], [12, -18], [18, 8], [-18, 12], [2, 20]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={4} ry={3.2} fill="#8a5a44" />
      ))}
      <Face y={0} />
    </g>
  ),
  milk: () => (
    <g>
      <path d="M-18 -16 L-12 -34 L12 -34 L18 -16Z" fill="#e9f8ff" {...S} />
      <rect x={-12} y={-40} width={24} height={7} rx={2} fill="#9ee3e6" {...S} />
      <rect x={-20} y={-17} width={40} height={54} rx={6} fill="#fff" {...S} />
      <rect x={-20} y={4} width={40} height={18} fill="#9ee3e6" />
      <rect x={-20} y={-17} width={40} height={54} rx={6} fill="none" {...S} />
      <path d="M0 18 C -8 12 -6 6 0 9 C 6 6 8 12 0 18Z" fill="#ff8fb1" />
      <Face y={-5} s={0.85} />
    </g>
  ),
  mushroom: () => (
    <g>
      <path d="M-12 0 C -14 18 -12 32 0 34 C 12 32 14 18 12 0Z" fill="#fff4e3" {...S} />
      <path d="M-36 4 C -38 -24 -18 -36 0 -36 C 18 -36 38 -24 36 4 C 24 10 -24 10 -36 4Z" fill="#ff9eb5" {...S} />
      <ellipse cx={-16} cy={-20} rx={6} ry={4.5} fill="#fff6e9" />
      <ellipse cx={10} cy={-26} rx={5} ry={3.6} fill="#fff6e9" />
      <ellipse cx={22} cy={-8} rx={5} ry={4} fill="#fff6e9" />
      <ellipse cx={-26} cy={-4} rx={3.5} ry={2.6} fill="#fff6e9" />
      <Face y={18} s={0.75} />
    </g>
  ),
  mushroomLav: () => (
    <g>
      <path d="M-10 0 C -12 16 -10 30 0 32 C 10 30 12 16 10 0Z" fill="#fff4e3" {...S} />
      <path d="M-30 4 C -32 -20 -16 -30 0 -30 C 16 -30 32 -20 30 4 C 20 9 -20 9 -30 4Z" fill="#c9b6f2" {...S} />
      <circle cx={-12} cy={-16} r={4} fill="#fff6e9" />
      <circle cx={12} cy={-18} r={3.5} fill="#fff6e9" />
      <circle cx={18} cy={-4} r={3} fill="#fff6e9" />
    </g>
  ),
  cupcake: () => (
    <g>
      <path d="M-24 6 L-16 38 L16 38 L24 6Z" fill="#c9b6f2" {...S} />
      {[-12, -4, 4, 12].map((x) => (
        <line key={x} x1={x} y1={8} x2={x * 0.8} y2={36} stroke="#a88fe0" strokeWidth={2} />
      ))}
      <path d="M-28 8 C -34 -4 -22 -12 -16 -10 C -16 -24 0 -28 6 -20 C 14 -28 30 -18 24 -8 C 34 -6 32 8 26 8Z" fill="#ffc2d6" {...S} />
      <circle cx={2} cy={-26} r={6} fill="#ff6f8f" {...S} />
      <path d="M2 -32 Q6 -40 12 -40" fill="none" {...S} />
      {[[-14, -4, '#9ee3e6'], [8, -10, '#ffe27a'], [16, 0, '#8fdcb8'], [-4, -14, '#fff']].map(([x, y, c], i) => (
        <rect key={i} x={x as number} y={y as number} width={5} height={2.2} rx={1} fill={c as string} transform={`rotate(${i * 40} ${x} ${y})`} />
      ))}
      <Face y={22} s={0.8} />
    </g>
  ),
  dango: () => (
    <g transform="rotate(-20)">
      <line x1={0} y1={-44} x2={0} y2={44} stroke="#c99a6b" strokeWidth={4} strokeLinecap="round" />
      <circle cy={-24} r={14} fill="#ffb5cb" {...S} />
      <circle cy={2} r={14} fill="#fff8ef" {...S} />
      <circle cy={28} r={14} fill="#a9e6c3" {...S} />
      <Face y={2} s={0.65} />
    </g>
  ),
  pudding: () => (
    <g>
      <ellipse cy={32} rx={36} ry={7} fill="#e9f8ff" {...S} />
      <path d="M-24 30 L-18 -12 C -10 -20 10 -20 18 -12 L24 30Z" fill="#ffe08a" {...S} />
      <path d="M-18 -12 C -10 -20 10 -20 18 -12 L19 -4 C 12 2 6 -6 0 0 C -6 -6 -12 2 -19 -4Z" fill="#b8754a" {...S} />
      <circle cx={0} cy={-22} r={5} fill="#ff6f8f" {...S} />
      <Face y={12} s={0.8} />
    </g>
  ),
  lemonCandy: () => (
    <g>
      <path d="M-22 0 L-40 -14 L-36 0 L-40 14Z" fill="#fff0a8" {...S} />
      <path d="M22 0 L40 -14 L36 0 L40 14Z" fill="#fff0a8" {...S} />
      <circle r={22} fill="#ffe14d" {...S} />
      <path d="M-14 -10 Q0 -20 14 -10" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      <Face y={2} s={0.8} />
    </g>
  ),
  onigiri: () => (
    <g>
      <path d="M0 -32 C 8 -32 34 10 32 22 C 30 34 -30 34 -32 22 C -34 10 -8 -32 0 -32Z" fill="#fff" {...S} />
      <rect x={-14} y={12} width={28} height={20} rx={3} fill="#4f6f5f" {...S} />
      <Face y={-2} s={0.85} />
    </g>
  ),
  honey: () => (
    <g>
      <path d="M-24 -10 C -28 20 -20 36 0 36 C 20 36 28 20 24 -10Z" fill="#ffd34d" {...S} />
      <rect x={-26} y={-20} width={52} height={12} rx={5} fill="#f9a9c6" {...S} />
      <path d="M-22 -8 C -16 4 -10 -4 -4 6 C 2 -2 8 6 14 -4 C 18 2 22 -4 23 -6" fill="#ffb92e" stroke="none" />
      <Face y={14} s={0.85} />
    </g>
  ),
  peach: () => (
    <g>
      <path d="M0 -24 C 26 -30 36 0 26 20 C 18 34 -18 34 -26 20 C -36 0 -26 -30 0 -24Z" fill="#ffc2a8" {...S} />
      <path d="M0 -24 C -4 -8 -4 12 0 30" fill="none" stroke="#f19a8a" strokeWidth={2.5} strokeLinecap="round" />
      <path d="M0 -24 C 6 -34 18 -36 24 -30 C 16 -24 8 -22 0 -24Z" fill="#8fdcb8" {...S} />
      <Face y={6} s={0.85} />
    </g>
  ),

  flower: () => (
    <g>
      {petals(5, 12, 16, 16, '#ffc2d6')}
      <circle r={11} fill="#ffe27a" {...S} />
      <Face y={0} s={0.55} cheeks={false} />
    </g>
  ),
  star: () => (
    <g>
      <path d={STAR_PATH} fill="#ffe27a" {...S} transform="scale(1.25)" />
      <Face y={4} s={0.9} />
    </g>
  ),
  cloud: () => (
    <g>
      <path d="M-34 14 C -46 14 -46 -4 -32 -4 C -32 -20 -12 -24 -6 -12 C 0 -28 26 -24 26 -6 C 42 -8 44 14 30 14Z" fill="#fff" stroke="#9ab7d9" strokeWidth={2.5} strokeLinejoin="round" />
      <Face y={4} s={0.8} />
    </g>
  ),
  butterfly: () => (
    <g>
      <ellipse cx={-16} cy={-12} rx={16} ry={14} fill="#c9b6f2" {...S} transform="rotate(-20 -16 -12)" />
      <ellipse cx={16} cy={-12} rx={16} ry={14} fill="#c9b6f2" {...S} transform="rotate(20 16 -12)" />
      <ellipse cx={-12} cy={12} rx={11} ry={10} fill="#ffc2d6" {...S} />
      <ellipse cx={12} cy={12} rx={11} ry={10} fill="#ffc2d6" {...S} />
      <circle cx={-16} cy={-12} r={4} fill="#fff6e9" />
      <circle cx={16} cy={-12} r={4} fill="#fff6e9" />
      <ellipse cx={0} cy={2} rx={5} ry={18} fill="#6b4a5a" />
      <path d="M-2 -14 Q-8 -28 -12 -30 M2 -14 Q8 -28 12 -30" fill="none" {...S} strokeWidth={2} />
    </g>
  ),
  heart: () => (
    <g>
      <path d="M0 30 C -40 4 -30 -30 0 -14 C 30 -30 40 4 0 30Z" fill="#ff9fbd" {...S} />
      <ellipse cx={-14} cy={-10} rx={5} ry={3} fill="#fff" opacity={0.6} transform="rotate(-30 -14 -10)" />
      <Face y={2} s={0.8} />
    </g>
  ),
  moon: () => (
    <g>
      <path d="M8 -34 C -18 -32 -30 -8 -26 10 C -20 32 8 40 26 26 C 4 26 -10 8 -6 -10 C -4 -22 0 -30 8 -34Z" fill="#fff0a8" {...S} />
      <g transform="translate(-12 6) scale(0.7)">
        <path d="M-8 0 Q-5 3 -2 0 M4 0 Q7 3 10 0" fill="none" stroke={O} strokeWidth={2} strokeLinecap="round" />
      </g>
    </g>
  ),
  rainbow: () => (
    <g>
      {['#ff9fbd', '#ffd08a', '#fff0a8', '#a9e6c3', '#9ee3e6', '#c9b6f2'].map((c, i) => (
        <path key={c} d={`M${-36 + i * 5} 18 A ${36 - i * 5} ${36 - i * 5} 0 0 1 ${36 - i * 5} 18`} fill="none" stroke={c} strokeWidth={6} />
      ))}
      <path d="M-36 18 A 36 36 0 0 1 36 18 M-11 18 A 11 11 0 0 1 11 18" fill="none" stroke={O} strokeWidth={2} />
      <ellipse cx={-30} cy={22} rx={12} ry={8} fill="#fff" {...S} />
      <ellipse cx={30} cy={22} rx={12} ry={8} fill="#fff" {...S} />
    </g>
  ),
  teacup: () => (
    <g>
      <ellipse cy={30} rx={34} ry={6} fill="#e9f8ff" {...S} />
      <path d="M-26 -6 L-22 20 C -20 28 20 28 22 20 L26 -6Z" fill="#bfefd8" {...S} />
      <path d="M24 2 C 38 0 38 18 22 16" fill="none" {...S} strokeWidth={4} />
      <ellipse cy={-6} rx={26} ry={6} fill="#d9b48a" {...S} />
      <path d="M-6 -16 C -10 -24 -2 -26 -6 -34 M6 -16 C 2 -24 10 -26 6 -34" fill="none" stroke="#c9b6f2" strokeWidth={2.5} strokeLinecap="round" />
      <Face y={10} s={0.8} />
    </g>
  ),
  clover: () => (
    <g>
      <path d="M0 10 Q4 28 -4 40" fill="none" stroke="#5fb98a" strokeWidth={3} strokeLinecap="round" />
      {[0, 90, 180, 270].map((r) => (
        <path key={r} transform={`rotate(${r})`} d="M0 0 C -18 -6 -18 -24 -6 -24 C 0 -24 0 -18 0 -16 C 0 -18 0 -24 6 -24 C 18 -24 18 -6 0 0Z" fill="#a9e6c3" {...S} />
      ))}
    </g>
  ),

  // ---------- Garden items ----------
  tulip: () => (
    <g>
      <path d="M0 0 L0 40" stroke="#5fb98a" strokeWidth={4} strokeLinecap="round" />
      <path d="M0 30 C -14 20 -18 28 -16 34 C -10 34 -4 34 0 30Z" fill="#a9e6c3" {...S} />
      <path d="M-16 -24 L-8 -14 L0 -28 L8 -14 L16 -24 C 20 -4 12 6 0 6 C -12 6 -20 -4 -16 -24Z" fill="#ff9fbd" {...S} />
    </g>
  ),
  sunflower: () => (
    <g>
      <path d="M0 10 L0 46" stroke="#5fb98a" strokeWidth={4} strokeLinecap="round" />
      <g transform="translate(0 -6)">
        {petals(12, 6, 11, 18, '#ffd34d')}
        <circle r={13} fill="#b8754a" {...S} />
        <Face y={0} s={0.6} cheeks={false} />
      </g>
    </g>
  ),
  daisy: () => (
    <g>
      <path d="M0 6 L2 40" stroke="#5fb98a" strokeWidth={3.5} strokeLinecap="round" />
      <g transform="translate(0 -8)">
        {petals(8, 6, 12, 14, '#fff')}
        <circle r={8} fill="#ffe27a" {...S} />
      </g>
    </g>
  ),
  bluebell: () => (
    <g>
      <path d="M0 40 C 0 10 6 -10 18 -24" fill="none" stroke="#5fb98a" strokeWidth={3.5} strokeLinecap="round" />
      {[[-8, -14], [8, 2], [-6, 18]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M-9 0 C -10 -14 10 -14 9 0 L12 6 L6 3 L0 7 L-6 3 L-12 6Z" fill="#9ee3e6" {...S} />
        </g>
      ))}
    </g>
  ),
  treeRound: () => (
    <g>
      <path d="M-6 10 L-8 44 L8 44 L6 10Z" fill="#c99a6b" {...S} />
      <path d="M0 -44 C 22 -44 36 -28 34 -10 C 44 4 30 22 14 18 C 6 26 -10 26 -16 18 C -34 22 -44 2 -34 -10 C -38 -30 -20 -44 0 -44Z" fill="#a9e6c3" {...S} />
      <circle cx={-14} cy={-16} r={4} fill="#ff9fbd" />
      <circle cx={14} cy={-26} r={4} fill="#ff9fbd" />
      <circle cx={18} cy={2} r={4} fill="#ff9fbd" />
    </g>
  ),
  treeSakura: () => (
    <g>
      <path d="M-5 6 C -8 20 -10 34 -12 44 L10 44 C 6 34 6 20 5 6Z" fill="#b8865f" {...S} />
      <path d="M0 -46 C 24 -46 40 -30 36 -12 C 46 4 30 20 14 14 C 6 22 -10 22 -16 14 C -34 20 -46 0 -34 -12 C -40 -32 -22 -46 0 -46Z" fill="#ffc2d6" {...S} />
      {[[-20, -20], [6, -32], [22, -8], [-4, -8], [-26, 2], [10, 8]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.5} fill="#fff" opacity={0.85} />
      ))}
    </g>
  ),
  pine: () => (
    <g>
      <rect x={-6} y={28} width={12} height={16} fill="#c99a6b" {...S} />
      <path d="M0 -46 L22 -14 L12 -14 L30 10 L18 10 L36 32 L-36 32 L-18 10 L-30 10 L-12 -14 L-22 -14Z" fill="#8fdcb8" {...S} />
      <circle cx={0} cy={-46} r={6} fill="#ff9fbd" {...S} strokeWidth={2} />
      <circle cx={-10} cy={-4} r={3} fill="#ff9fbd" />
      <circle cx={12} cy={18} r={3} fill="#fff0a8" />
    </g>
  ),
  bush: () => (
    <g>
      <path d="M-38 24 C -46 8 -32 -6 -22 0 C -20 -18 0 -22 6 -10 C 14 -22 36 -14 32 2 C 46 4 44 24 34 24Z" fill="#a9e6c3" {...S} />
      {[[-20, 10], [0, 4], [20, 12], [-6, 16]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.5} fill={i % 2 ? '#ffe27a' : '#ff9fbd'} />
      ))}
    </g>
  ),
  bunny: () => (
    <g>
      <ellipse cx={-10} cy={-24} rx={7} ry={18} fill="#fff" {...S} transform="rotate(-12 -10 -24)" />
      <ellipse cx={10} cy={-24} rx={7} ry={18} fill="#fff" {...S} transform="rotate(12 10 -24)" />
      <ellipse cx={-10} cy={-24} rx={3} ry={11} fill="#ffc2d6" transform="rotate(-12 -10 -24)" />
      <ellipse cx={10} cy={-24} rx={3} ry={11} fill="#ffc2d6" transform="rotate(12 10 -24)" />
      <ellipse cx={0} cy={14} rx={24} ry={22} fill="#fff" {...S} />
      <Face y={10} s={0.9} />
    </g>
  ),
  snail: () => (
    <g>
      <path d="M-36 26 C -36 14 -20 16 -10 18 L30 18 C 36 18 38 26 30 28 L-30 28 C -34 28 -36 28 -36 26Z" fill="#fff0a8" {...S} />
      <path d="M-28 18 C -30 8 -32 0 -30 -6" fill="none" {...S} />
      <circle cx={-30} cy={-8} r={3} fill={O} />
      <circle cx={8} cy={0} r={22} fill="#c9b6f2" {...S} />
      <path d="M8 0 m-4 0 a4 4 0 1 1 8 0 a8 8 0 1 1 -16 0 a12 12 0 1 1 24 0 a16 16 0 1 1 -32 0" fill="none" stroke="#a88fe0" strokeWidth={2.5} />
    </g>
  ),
  bee: () => (
    <g>
      <ellipse cx={-6} cy={-18} rx={10} ry={13} fill="#e9f8ff" {...S} transform="rotate(-25 -6 -18)" />
      <ellipse cx={8} cy={-18} rx={10} ry={13} fill="#e9f8ff" {...S} transform="rotate(25 8 -18)" />
      <ellipse rx={24} ry={18} fill="#ffe27a" {...S} />
      <path d="M-6 -17 Q-10 0 -6 17 M6 -17 Q10 0 6 17" fill="none" stroke={O} strokeWidth={5} />
      <ellipse rx={24} ry={18} fill="none" {...S} />
      <Face x={-12} y={0} s={0.6} cheeks={false} />
    </g>
  ),
  frog: () => (
    <g>
      <ellipse cy={10} rx={30} ry={22} fill="#a9e6c3" {...S} />
      <circle cx={-14} cy={-12} r={10} fill="#a9e6c3" {...S} />
      <circle cx={14} cy={-12} r={10} fill="#a9e6c3" {...S} />
      <circle cx={-14} cy={-12} r={4} fill={O} />
      <circle cx={14} cy={-12} r={4} fill={O} />
      <path d="M-10 10 Q0 18 10 10" fill="none" {...S} />
      <ellipse cx={-20} cy={8} rx={4} ry={2.5} fill="#ff8fb1" />
      <ellipse cx={20} cy={8} rx={4} ry={2.5} fill="#ff8fb1" />
    </g>
  ),
  stoneLantern: () => (
    <g>
      <rect x={-20} y={34} width={40} height={8} rx={2} fill="#d8d2e6" {...S} />
      <rect x={-6} y={14} width={12} height={20} fill="#d8d2e6" {...S} />
      <rect x={-16} y={8} width={32} height={8} rx={2} fill="#d8d2e6" {...S} />
      <rect x={-12} y={-12} width={24} height={20} fill="#e9e4f2" {...S} />
      <rect x={-6} y={-6} width={12} height={10} fill="#ffe27a" />
      <path d="M-26 -12 L0 -32 L26 -12Z" fill="#d8d2e6" {...S} />
      <circle cy={-36} r={4} fill="#d8d2e6" {...S} />
    </g>
  ),
  paperLantern: () => (
    <g>
      <line x1={0} y1={-46} x2={0} y2={-30} stroke={O} strokeWidth={2} />
      <rect x={-12} y={-32} width={24} height={6} rx={2} fill="#6b4a5a" />
      <ellipse rx={24} ry={26} fill="#ffb5cb" {...S} />
      <path d="M-24 0 H24 M-20 -14 H20 M-20 14 H20" stroke="#ff8fb1" strokeWidth={2} />
      <ellipse rx={10} ry={26} fill="none" stroke="#ff8fb1" strokeWidth={2} />
      <ellipse rx={24} ry={26} fill="none" {...S} />
      <rect x={-12} y={26} width={24} height={6} rx={2} fill="#6b4a5a" />
      <path d="M-4 32 L-6 44 M0 32 L0 46 M4 32 L6 44" stroke="#ffd34d" strokeWidth={2.5} strokeLinecap="round" />
    </g>
  ),
  fence: () => (
    <g>
      <rect x={-44} y={-4} width={88} height={7} rx={3} fill="#fff6e9" {...S} />
      <rect x={-44} y={14} width={88} height={7} rx={3} fill="#fff6e9" {...S} />
      {[-34, -12, 12, 34].map((x) => (
        <path key={x} d={`M${x - 6} 34 L${x - 6} -14 L${x} -22 L${x + 6} -14 L${x + 6} 34Z`} fill="#fff6e9" {...S} />
      ))}
    </g>
  ),
  bench: () => (
    <g>
      <rect x={-38} y={-14} width={76} height={10} rx={4} fill="#f3c98b" {...S} />
      <rect x={-40} y={6} width={80} height={10} rx={4} fill="#f3c98b" {...S} />
      <path d="M-30 -4 L-30 6 M30 -4 L30 6" {...S} />
      <path d="M-30 16 L-32 32 M30 16 L32 32" {...S} strokeWidth={4} />
    </g>
  ),
  pond: () => (
    <g>
      <ellipse cy={6} rx={46} ry={22} fill="#9ee3e6" {...S} />
      <path d="M-28 4 Q-18 0 -8 4 M10 14 Q20 10 30 14" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" />
      <path d="M14 -4 A 10 6 0 1 0 24 2 L16 0Z" fill="#a9e6c3" {...S} />
      <circle cx={-18} cy={12} r={5} fill="#ffc2d6" {...S} strokeWidth={2} />
    </g>
  ),
  mushroomHouse: () => (
    <g>
      <path d="M-24 0 L-26 42 L26 42 L24 0Z" fill="#fff4e3" {...S} />
      <path d="M-8 42 L-8 22 C -8 12 8 12 8 22 L8 42Z" fill="#c99a6b" {...S} />
      <circle cx={4} cy={30} r={1.5} fill={O} />
      <circle cx={-16} cy={12} r={5} fill="#ffe27a" {...S} strokeWidth={2} />
      <path d="M-46 4 C -44 -30 -20 -46 0 -46 C 20 -46 44 -30 46 4 C 30 10 -30 10 -46 4Z" fill="#ff9eb5" {...S} />
      <ellipse cx={-18} cy={-24} rx={7} ry={5} fill="#fff6e9" />
      <ellipse cx={14} cy={-32} rx={6} ry={4} fill="#fff6e9" />
      <ellipse cx={26} cy={-10} rx={6} ry={4.5} fill="#fff6e9" />
      <ellipse cx={-32} cy={-6} rx={4} ry={3} fill="#fff6e9" />
    </g>
  ),
  torii: () => (
    <g>
      <path d="M-46 -30 Q0 -40 46 -30 L42 -22 Q0 -30 -42 -22Z" fill="#ff8fa8" {...S} />
      <rect x={-34} y={-14} width={68} height={7} fill="#ff8fa8" {...S} />
      <rect x={-30} y={-24} width={8} height={68} fill="#ff8fa8" {...S} />
      <rect x={22} y={-24} width={8} height={68} fill="#ff8fa8" {...S} />
      <rect x={-4} y={-24} width={8} height={10} fill="#ff8fa8" {...S} />
    </g>
  ),
  stones: () => (
    <g>
      <ellipse cx={-26} cy={14} rx={14} ry={7} fill="#e9e4f2" {...S} />
      <ellipse cx={0} cy={0} rx={13} ry={6.5} fill="#e9e4f2" {...S} />
      <ellipse cx={26} cy={-14} rx={12} ry={6} fill="#e9e4f2" {...S} />
    </g>
  ),
  signpost: () => (
    <g>
      <rect x={-4} y={-20} width={8} height={64} fill="#c99a6b" {...S} />
      <path d="M-34 -36 L26 -36 L38 -26 L26 -16 L-34 -16Z" fill="#f3c98b" {...S} />
      <path d="M-22 -26 C -24 -32 -16 -32 -18 -26 C -16 -32 -8 -32 -10 -26 L-14 -20Z" fill="#ff8fb1" />
      <path d="M-2 -28 H20" stroke={O} strokeWidth={2.5} strokeLinecap="round" />
    </g>
  ),
  windChime: () => (
    <g>
      <line x1={0} y1={-46} x2={0} y2={-30} stroke={O} strokeWidth={2} />
      <path d="M-18 0 C -20 -30 20 -30 18 0Z" fill="#e9f8ff" {...S} />
      <path d="M-14 -10 Q-6 -16 0 -10 Q6 -4 14 -10" fill="none" stroke="#ff8fb1" strokeWidth={2.5} />
      <line x1={0} y1={0} x2={0} y2={14} stroke={O} strokeWidth={1.5} />
      <rect x={-8} y={14} width={16} height={26} rx={2} fill="#bfefd8" {...S} />
    </g>
  ),
  swing: () => (
    <g>
      <path d="M-40 -44 L40 -44" {...S} strokeWidth={5} />
      <path d="M-24 -44 L-24 26 M24 -44 L24 26" stroke={O} strokeWidth={2} />
      <rect x={-30} y={24} width={60} height={8} rx={3} fill="#f3c98b" {...S} />
      <path d="M-20 -44 C -10 -36 -4 -44 0 -38 C 4 -44 10 -36 20 -44" fill="none" stroke="#8fdcb8" strokeWidth={3} />
    </g>
  ),
  sparkle: () => (
    <g>
      <path d="M0 -34 C 4 -8 8 -4 34 0 C 8 4 4 8 0 34 C -4 8 -8 4 -34 0 C -8 -4 -4 -8 0 -34Z" fill="#fff0a8" {...S} />
      <path d="M26 -26 C 27 -20 28 -19 34 -18 C 28 -17 27 -16 26 -10 C 25 -16 24 -17 18 -18 C 24 -19 25 -20 26 -26Z" fill="#fff" {...S} strokeWidth={1.5} />
    </g>
  ),
  yumoriMini: () => (
    <g>
      <path d="M-18 -2 C -22 12 -20 26 -10 30 C 0 34 0 34 10 30 C 20 26 22 12 18 -2Z" fill="#fff4e3" {...S} />
      <path d="M-34 2 C -36 -24 -18 -36 0 -36 C 18 -36 36 -24 34 2 C 24 8 -24 8 -34 2Z" fill="#f9a9c6" {...S} />
      <ellipse cx={-14} cy={-20} rx={5} ry={3.6} fill="#fff6e9" />
      <ellipse cx={12} cy={-24} rx={4} ry={3} fill="#fff6e9" />
      <ellipse cx={24} cy={-6} rx={4} ry={3} fill="#fff6e9" />
      <ellipse cx={-7} cy={14} rx={2.6} ry={3.4} fill={O} />
      <ellipse cx={7} cy={14} rx={2.6} ry={3.4} fill={O} />
      <circle cx={-6} cy={12.6} r={1} fill="#fff" />
      <circle cx={8} cy={12.6} r={1} fill="#fff" />
      <path d="M-3 19 Q0 22 3 19" fill="none" stroke={O} strokeWidth={1.8} strokeLinecap="round" />
      <ellipse cx={-13} cy={19} rx={3.5} ry={2} fill="#ff9fbd" />
      <ellipse cx={13} cy={19} rx={3.5} ry={2} fill="#ff9fbd" />
    </g>
  ),
};

Object.assign(art, artWorld, artSpecial, artPet, artCafe, artMenu, artBand, artGarden);

export type ArtId = keyof typeof art;
export const ART_IDS = Object.keys(art);

export function Art({ id }: { id: string }) {
  const r = art[id];
  return r ? r() : null;
}

/** Standalone icon version of an illustration. */
export function ArtIcon({ id, size = 48, className, title }: { id: string; size?: number | string; className?: string; title?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <Art id={id} />
    </svg>
  );
}
