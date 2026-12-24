import type { ReactElement } from 'react';

/**
 * Illustrations for Yumori's Little Café. Same rules as art.tsx:
 * 100×100 box centred on (0,0), soft pastel fills, #6b4a5a rounded outline.
 */
const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function Face({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={-6} cy={0} rx={2} ry={2.6} fill={O} />
      <ellipse cx={6} cy={0} rx={2} ry={2.6} fill={O} />
      <path d="M-2.5 3.5 Q0 6 2.5 3.5" fill="none" stroke={O} strokeWidth={1.6} strokeLinecap="round" />
      <ellipse cx={-10} cy={4} rx={3} ry={1.8} fill="#ff8fb1" opacity={0.75} />
      <ellipse cx={10} cy={4} rx={3} ry={1.8} fill="#ff8fb1" opacity={0.75} />
    </g>
  );
}

function Glass({ fill, children }: { fill: string; children?: ReactElement | ReactElement[] }) {
  return (
    <g>
      <path d="M-22 -22 L22 -22 L17 34 Q0 40 -17 34Z" fill="#f2fbff" {...S} />
      <path d="M-19 -6 L19 -6 L16 32 Q0 37 -16 32Z" fill={fill} opacity={0.9} />
      <circle cx={-6} cy={14} r={2.2} fill="#fff" opacity={0.8} />
      <circle cx={6} cy={4} r={1.6} fill="#fff" opacity={0.8} />
      <circle cx={2} cy={24} r={1.8} fill="#fff" opacity={0.8} />
      {children}
      <path d="M-22 -22 L22 -22 L17 34 Q0 40 -17 34Z" fill="none" {...S} />
      <path d="M-14 -16 L-12 26" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
    </g>
  );
}

function Cup({ fill, children }: { fill: string; children?: ReactElement | ReactElement[] }) {
  return (
    <g>
      <path d="M22 -2 C 36 -4 36 18 20 18" fill="none" {...S} strokeWidth={4} />
      <path d="M-26 -12 L26 -12 L20 26 Q0 34 -20 26Z" fill="#fff" {...S} />
      <ellipse cx={0} cy={-12} rx={26} ry={6} fill={fill} {...S} />
      {children}
      <ellipse cx={0} cy={34} rx={34} ry={6} fill="#ffe3ec" {...S} />
    </g>
  );
}

export const artCafe: Record<string, () => ReactElement> = {
  fox: () => (
    <g>
      <path d="M24 22 C 46 18 48 -6 34 -14 C 40 4 30 14 20 14Z" fill="#ffb27a" {...S} />
      <path d="M40 -10 C 44 -4 42 4 38 6" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
      <path d="M-28 -18 L-32 -44 L-12 -28Z" fill="#ffb27a" {...S} />
      <path d="M28 -18 L32 -44 L12 -28Z" fill="#ffb27a" {...S} />
      <path d="M-27 -24 L-29 -38 L-18 -29Z" fill="#fff3e6" />
      <path d="M27 -24 L29 -38 L18 -29Z" fill="#fff3e6" />
      <ellipse cx={0} cy={22} rx={22} ry={18} fill="#ffb27a" {...S} />
      <ellipse cx={0} cy={26} rx={12} ry={11} fill="#fff3e6" />
      <path d="M-32 -6 C -32 -30 32 -30 32 -6 C 32 14 14 22 0 22 C -14 22 -32 14 -32 -6Z" fill="#ffb27a" {...S} />
      <path d="M-24 4 C -16 18 16 18 24 4 C 14 10 -14 10 -24 4Z" fill="#fff3e6" />
      <Face y={-2} />
      <ellipse cx={0} cy={6} rx={2.4} ry={1.8} fill={O} />
    </g>
  ),
  sakuraSoda: () => (
    <Glass fill="#ffd3e2">
      <path d="M-4 -30 C -10 -40 0 -46 4 -38 C 10 -46 20 -38 12 -30 C 18 -24 10 -16 4 -22 C 0 -14 -10 -20 -6 -26 C -14 -28 -10 -36 -4 -30Z" fill="#ffc2d6" {...S} strokeWidth={2} />
      <circle cx={4} cy={-28} r={2.4} fill="#ff8fb1" />
      <path d="M14 -40 L4 20" stroke="#9fe3c4" strokeWidth={4} strokeLinecap="round" />
    </Glass>
  ),
  melonSoda: () => (
    <Glass fill="#a9f0b4">
      <ellipse cx={0} cy={-24} rx={20} ry={11} fill="#fffdf8" {...S} />
      <circle cx={6} cy={-36} r={6} fill="#ff5f7f" {...S} strokeWidth={2} />
      <path d="M6 -42 C 8 -48 12 -50 16 -50" fill="none" stroke={O} strokeWidth={2} strokeLinecap="round" />
      <path d="M-14 -44 L-6 18" stroke="#ffc2d6" strokeWidth={4} strokeLinecap="round" />
    </Glass>
  ),
  yuzuTea: () => (
    <Cup fill="#fff0a6">
      <circle cx={-6} cy={-13} r={7} fill="#ffe066" {...S} strokeWidth={2} />
      <path d="M-6 -20 L-6 -6 M-13 -13 L1 -13" stroke="#ffcf3a" strokeWidth={1.6} />
      <path d="M-4 -26 C -8 -32 0 -36 -4 -42 M8 -24 C 4 -30 12 -34 8 -40" fill="none" stroke="#c9b6e8" strokeWidth={2.5} strokeLinecap="round" />
      <Face y={10} s={0.8} />
    </Cup>
  ),
  daifuku: () => (
    <g>
      <ellipse cx={0} cy={26} rx={36} ry={8} fill="#e8d9c4" {...S} />
      <path d="M-30 20 C -34 -8 -16 -22 0 -22 C 16 -22 34 -8 30 20 C 18 28 -18 28 -30 20Z" fill="#fff3f7" {...S} />
      <path d="M-10 -22 C -6 -34 6 -34 10 -22 C 6 -14 -6 -14 -10 -22Z" fill="#ff7f9e" {...S} strokeWidth={2} />
      <path d="M-6 -32 L0 -38 L6 -32" fill="#9fe3c4" {...S} strokeWidth={2} />
      <circle cx={-3} cy={-24} r={1} fill="#fff" />
      <circle cx={4} cy={-26} r={1} fill="#fff" />
      <Face y={6} s={0.95} />
    </g>
  ),
  mushroomSoup: () => (
    <g>
      <path d="M-36 -4 L36 -4 C 34 24 18 34 0 34 C -18 34 -34 24 -36 -4Z" fill="#ffe3ec" {...S} />
      <ellipse cx={0} cy={-4} rx={36} ry={9} fill="#f6e2c7" {...S} />
      <path d="M-14 -8 C -14 -18 4 -18 4 -8Z" fill="#ff8fb1" {...S} strokeWidth={2} />
      <rect x={-8} y={-8} width={6} height={6} rx={2} fill="#fff3e0" />
      <path d="M8 -6 C 8 -14 22 -14 22 -6Z" fill="#c9b6e8" {...S} strokeWidth={2} />
      <circle cx={-22} cy={-4} r={2} fill="#9fe3c4" />
      <path d="M-8 -26 C -12 -32 -4 -36 -8 -42 M8 -26 C 4 -32 12 -36 8 -42" fill="none" stroke="#c9b6e8" strokeWidth={2.5} strokeLinecap="round" />
      <Face y={16} s={0.9} />
    </g>
  ),
  creamPuff: () => (
    <g>
      <ellipse cx={0} cy={28} rx={36} ry={7} fill="#e8d9c4" {...S} />
      <path d="M-32 22 C -36 4 -20 -2 0 -2 C 20 -2 36 4 32 22Z" fill="#f3c98b" {...S} />
      <path d="M-30 2 C -24 -8 24 -8 30 2 C 18 10 -18 10 -30 2Z" fill="#ffe08f" {...S} />
      <path d="M-28 -2 C -32 -26 -10 -34 0 -30 C 12 -36 34 -24 28 -2 C 14 -10 -14 -10 -28 -2Z" fill="#f7d29c" {...S} />
      <circle cx={-10} cy={-22} r={1.6} fill="#fff" />
      <circle cx={6} cy={-26} r={1.6} fill="#fff" />
      <circle cx={16} cy={-18} r={1.6} fill="#fff" />
      <Face y={12} s={0.85} />
    </g>
  ),
  omurice: () => (
    <g>
      <ellipse cx={0} cy={20} rx={44} ry={14} fill="#fff" {...S} />
      <path d="M-34 16 C -36 -14 -14 -24 0 -24 C 14 -24 36 -14 34 16 C 18 22 -18 22 -34 16Z" fill="#ffe27a" {...S} />
      <path d="M-8 -14 C -14 -22 -22 -12 -8 -2 C 6 -12 -2 -22 -8 -14Z" fill="#ff6f6f" stroke="#e95656" strokeWidth={1.5} />
      <path d="M-22 -10 C -18 -16 -12 -18 -6 -19" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      <Face x={10} y={4} s={0.9} />
    </g>
  ),
  taiyaki: () => (
    <g>
      <path d="M-34 0 C -24 -26 18 -26 26 -6 L40 -20 C 42 -4 42 6 40 20 L26 6 C 18 26 -24 26 -34 0Z" fill="#f2b66e" {...S} />
      <path d="M-20 -10 C -10 -16 6 -16 14 -10 M-22 0 C -10 -6 8 -6 16 0 M-20 10 C -10 4 6 4 14 10" fill="none" stroke="#d98f4a" strokeWidth={2} strokeLinecap="round" />
      <circle cx={-22} cy={-4} r={3} fill={O} />
      <circle cx={-21} cy={-5} r={1} fill="#fff" />
      <ellipse cx={-16} cy={4} rx={3} ry={1.8} fill="#ff8fb1" opacity={0.7} />
      <path d="M-30 4 Q -28 6 -26 4" fill="none" stroke={O} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  ),
  dorayaki: () => (
    <g>
      <ellipse cx={0} cy={14} rx={36} ry={14} fill="#c9824a" {...S} />
      <path d="M-34 8 C -30 2 30 2 34 8 L34 12 C 30 16 -30 16 -34 12Z" fill="#a5586a" {...S} strokeWidth={2} />
      <ellipse cx={0} cy={-2} rx={36} ry={16} fill="#d99a5e" {...S} />
      <ellipse cx={0} cy={-4} rx={26} ry={10} fill="#c9824a" opacity={0.55} />
      <Face y={-4} s={0.95} />
    </g>
  ),
  cheesecake: () => (
    <g>
      <ellipse cx={0} cy={26} rx={38} ry={8} fill="#e8d9c4" {...S} />
      <path d="M-32 -6 L-32 18 C -20 26 20 26 32 18 L32 -6Z" fill="#fff6cf" {...S} />
      <ellipse cx={0} cy={-6} rx={32} ry={10} fill="#f2c27a" {...S} />
      <ellipse cx={0} cy={-8} rx={22} ry={5} fill="#f7d29c" />
      <path d="M-32 14 C -20 22 20 22 32 14" fill="none" stroke="#f2c27a" strokeWidth={3} />
      <Face y={6} s={0.95} />
    </g>
  ),
};

/** a simple generated look for ingredients that have no illustration */
export function IngredientShape({ shape, color, color2 = color }: { shape: string; color: string; color2?: string }) {
  switch (shape) {
    case 'sack':
      return (
        <g>
          <path d="M-26 -18 C -30 0 -32 26 -24 32 L24 32 C 32 26 30 0 26 -18 C 18 -14 -18 -14 -26 -18Z" fill={color} {...S} />
          <path d="M-22 -18 C -16 -30 16 -30 22 -18" fill={color2} {...S} />
          <path d="M-12 -24 L12 -24" stroke={O} strokeWidth={2.5} strokeLinecap="round" />
          <circle cx={0} cy={8} r={9} fill={color2} opacity={0.8} />
        </g>
      );
    case 'jar':
      return (
        <g>
          <rect x={-22} y={-18} width={44} height={50} rx={12} fill={color} {...S} />
          <rect x={-18} y={-30} width={36} height={12} rx={4} fill={color2} {...S} />
          <rect x={-12} y={0} width={24} height={14} rx={4} fill="#fff" opacity={0.7} />
        </g>
      );
    case 'bottle':
      return (
        <g>
          <path d="M-8 -36 L8 -36 L8 -22 C 20 -16 20 -6 20 0 L20 30 C 20 34 -20 34 -20 30 L-20 0 C -20 -6 -20 -16 -8 -22Z" fill={color} {...S} />
          <rect x={-10} y={-42} width={20} height={8} rx={3} fill={color2} {...S} />
          <rect x={-12} y={4} width={24} height={14} rx={4} fill="#fff" opacity={0.75} />
        </g>
      );
    case 'fruit':
      return (
        <g>
          <circle cx={0} cy={4} r={28} fill={color} {...S} />
          <path d="M0 -24 C 4 -34 14 -36 18 -30 C 12 -24 6 -24 0 -24Z" fill="#9fe3c4" {...S} strokeWidth={2} />
          <ellipse cx={-12} cy={-6} rx={5} ry={8} fill="#fff" opacity={0.5} />
          <circle cx={8} cy={10} r={2} fill={color2} />
          <circle cx={-4} cy={16} r={2} fill={color2} />
        </g>
      );
    case 'berry':
      return (
        <g>
          <circle cx={-12} cy={8} r={14} fill={color} {...S} />
          <circle cx={12} cy={8} r={14} fill={color} {...S} />
          <circle cx={0} cy={-10} r={14} fill={color} {...S} />
          <circle cx={-14} cy={4} r={3} fill="#fff" opacity={0.6} />
          <path d="M-3 -14 L3 -14 M0 -17 L0 -11" stroke={color2} strokeWidth={2} />
        </g>
      );
    case 'leaf':
      return (
        <g>
          <path d="M-28 24 C -34 -20 10 -36 30 -30 C 34 -2 18 30 -28 24Z" fill={color} {...S} />
          <path d="M-24 20 C -8 4 8 -12 24 -24" fill="none" stroke={color2} strokeWidth={2.5} strokeLinecap="round" />
        </g>
      );
    case 'egg':
      return (
        <g>
          <path d="M0 -34 C 22 -34 30 6 28 14 C 26 30 14 36 0 36 C -14 36 -26 30 -28 14 C -30 6 -22 -34 0 -34Z" fill={color} {...S} />
          <ellipse cx={-10} cy={-10} rx={5} ry={9} fill="#fff" opacity={0.7} />
          <circle cx={6} cy={10} r={8} fill={color2} opacity={0.35} />
        </g>
      );
    case 'block':
      return (
        <g>
          <path d="M-30 -6 L-6 -22 L30 -12 L30 16 L6 32 L-30 22Z" fill={color} {...S} />
          <path d="M-30 -6 L6 4 L30 -12 M6 4 L6 32" fill="none" {...S} />
          <path d="M6 4 L30 -12 L30 16 L6 32Z" fill={color2} opacity={0.6} />
        </g>
      );
    case 'banana':
      return (
        <g>
          <path d="M-32 -18 C -30 14 8 34 34 12 C 38 8 34 2 28 4 C 10 10 -10 2 -20 -24 L-24 -32 L-32 -30Z" fill={color} {...S} />
          <path d="M-26 -14 C -20 10 6 22 26 12" fill="none" stroke={color2} strokeWidth={3} strokeLinecap="round" />
          <path d="M-32 -30 L-24 -32" stroke={O} strokeWidth={6} strokeLinecap="round" />
        </g>
      );
    case 'slice':
      return (
        <g>
          <circle cx={0} cy={0} r={32} fill={color2} {...S} />
          <circle cx={0} cy={0} r={26} fill="#fffdf0" />
          {[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M0 -4 L-10 -20 Q0 -27 10 -20Z" fill={color} stroke={color2} strokeWidth={1.5} strokeLinejoin="round" transform={`rotate(${a})`} />)}
        </g>
      );
    case 'nut':
      return (
        <g>
          <path d="M0 -32 C 8 -24 32 -18 30 6 C 28 28 12 32 0 32 C -12 32 -28 28 -30 6 C -32 -18 -8 -24 0 -32Z" fill={color} {...S} />
          <path d="M-29 12 C -14 4 14 4 29 12 C 26 28 12 32 0 32 C -12 32 -26 28 -29 12Z" fill="#ecd0a8" {...S} strokeWidth={2} />
          <path d="M-16 -10 C -13 -16 -8 -18 -4 -20" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.6} />
        </g>
      );
    case 'bean':
      return (
        <g>
          <path d="M-30 20 C -36 -10 -10 -24 0 -24 C 10 -24 36 -10 30 20 C 18 30 -18 30 -30 20Z" fill="#fff3e6" {...S} />
          <ellipse cx={0} cy={4} rx={24} ry={14} fill={color} />
          {[[-10, 0], [6, -2], [-2, 8], [12, 8], [-14, 10]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={4} ry={3} fill={color2} />)}
        </g>
      );
    case 'sheet':
      return (
        <g>
          <rect x={-28} y={-24} width={56} height={48} rx={6} fill={color} {...S} transform="rotate(-8)" />
          <path d="M-20 -14 L18 -20 M-18 0 L20 -6 M-16 14 L22 8" stroke={color2} strokeWidth={2} strokeLinecap="round" />
        </g>
      );
    case 'drop':
      return (
        <g>
          <path d="M0 -36 C 14 -14 28 0 28 14 C 28 30 14 36 0 36 C -14 36 -28 30 -28 14 C -28 0 -14 -14 0 -36Z" fill={color} {...S} />
          <ellipse cx={-10} cy={10} rx={5} ry={9} fill="#fff" opacity={0.6} />
          <circle cx={8} cy={20} r={6} fill={color2} opacity={0.4} />
        </g>
      );
    case 'flower':
    default:
      return (
        <g>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx={0} cy={-18} rx={13} ry={18} fill={color} {...S} strokeWidth={2} transform={`rotate(${a})`} />
          ))}
          <circle cx={0} cy={0} r={9} fill={color2} {...S} strokeWidth={2} />
        </g>
      );
  }
}
