import type { ReactElement } from 'react';

/** Instruments of Little Rhythm Parade. 100×100 box centred on (0,0), same outline as art.tsx. */
const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export const artBand: Record<string, () => ReactElement> = {
  taiko: () => (
    <g>
      <path d="M-30 34 L-20 18 M30 34 L20 18 M-34 34 H34" stroke="#c98a5a" strokeWidth={6} strokeLinecap="round" fill="none" />
      <path d="M-22 -20 C-40 -10 -40 16 -22 26 H22 C40 16 40 -10 22 -20Z" fill="#e8737f" {...S} />
      <circle cx={0} cy={3} r={23} fill="#fff6e9" {...S} />
      <path d="M0 -8 a11 11 0 0 1 0 22 a5.5 5.5 0 0 1 0 -11 a5.5 5.5 0 0 0 0 -11Z" fill="#ff9fbd" />
      {[-26, -13, 0, 13, 26].map((x) => <circle key={x} cx={x} cy={-21 + Math.abs(x) * 0.2} r={2.4} fill="#ffe27a" stroke={O} strokeWidth={1.2} />)}
      <path d="M-38 -34 L-14 -8 M38 -34 L14 -8" stroke={O} strokeWidth={7} strokeLinecap="round" />
      <path d="M-38 -34 L-14 -8 M38 -34 L14 -8" stroke="#f3c98b" strokeWidth={3.6} strokeLinecap="round" />
    </g>
  ),
  tambourine: () => (
    <g>
      <circle r={32} fill="#ffc2d6" {...S} />
      <circle r={23} fill="#fff6e9" {...S} />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <g key={a} transform={`rotate(${a}) translate(0 -27.5)`}>
          <ellipse rx={6.5} ry={3.6} fill="#ffe27a" {...S} strokeWidth={1.8} />
        </g>
      ))}
      <path d="M0 -9 L3 -3 L9 -2 L4.500 2.500 L5.500 9 L0 6 L-5.500 9 L-4.500 2.500 L-9 -2 L-3 -3Z" fill="#c9b6ff" {...S} strokeWidth={1.8} />
    </g>
  ),
  triangle: () => (
    <g>
      <path d="M0 -40 V-26" stroke="#ff9fbd" strokeWidth={4} strokeLinecap="round" />
      <path d="M14 22 H-30 L0 -26 L28 16" fill="none" stroke={O} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 22 H-30 L0 -26 L28 16" fill="none" stroke="#bfe3f5" strokeWidth={4.600} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40 -10 L22 36" stroke={O} strokeWidth={6} strokeLinecap="round" />
      <path d="M40 -10 L22 36" stroke="#ffe27a" strokeWidth={2.600} strokeLinecap="round" />
    </g>
  ),
  piano: () => (
    <g>
      <path d="M-36 -8 C-36 -34 -8 -38 6 -26 C16 -18 36 -22 36 -4 V6 H-36Z" fill="#c9b6ff" {...S} />
      <rect x={-38} y={4} width={76} height={18} rx={4} fill="#fff" {...S} />
      {[-25, -12.500, 0, 12.500, 25].map((x) => <line key={x} x1={x} x2={x} y1={5} y2={21} stroke={O} strokeWidth={1.6} />)}
      {[-25, -12.500, 12.500, 25].map((x) => <rect key={x} x={x - 3.500} y={4} width={7} height={10} rx={1.500} fill={O} />)}
      <path d="M-30 22 V36 M30 22 V36" stroke={O} strokeWidth={5} strokeLinecap="round" />
      <path d="M-20 -14 C-14 -24 -4 -26 2 -20" stroke="#fff" strokeWidth={3.500} fill="none" strokeLinecap="round" opacity={0.8} />
    </g>
  ),
  ukulele: () => (
    <g transform="rotate(35)">
      <rect x={-4.500} y={-44} width={9} height={42} rx={3} fill="#c98a5a" {...S} />
      <rect x={-8} y={-48} width={16} height={12} rx={4} fill="#a86c48" {...S} />
      <path d="M0 -8 C15 -8 17 4 13 9 C24 14 23 38 0 38 C-23 38 -24 14 -13 9 C-17 4 -15 -8 0 -8Z" fill="#ffd6a8" {...S} />
      <circle cx={0} cy={13} r={6} fill="#8a5a4a" />
      <rect x={-8} y={26} width={16} height={4} rx={2} fill="#8a5a4a" />
      <path d="M-2 -38 V26 M2 -38 V26" stroke="#fff" strokeWidth={1.2} />
    </g>
  ),
  flute: () => (
    <g transform="rotate(-35)">
      <rect x={-44} y={-7} width={88} height={14} rx={7} fill="#bfefd8" {...S} />
      <rect x={-34} y={-9} width={8} height={18} rx={3} fill="#8fdcb8" {...S} strokeWidth={2} />
      <ellipse cx={-17} cy={0} rx={4.500} ry={3} fill={O} />
      {[0, 11, 22, 33].map((x) => <circle key={x} cx={x} cy={0} r={3} fill={O} />)}
    </g>
  ),
  pixelBox: () => (
    <g>
      <rect x={-26} y={-38} width={52} height={76} rx={9} fill="#c9b6ff" {...S} />
      <rect x={-19} y={-30} width={38} height={28} rx={4} fill="#d8f5c8" {...S} />
      <path d="M-8 -10 V-24 H8 V-12" fill="none" stroke="#5a9a78" strokeWidth={4} />
      <rect x={-13} y={-13} width={7} height={6} fill="#5a9a78" /><rect x={3} y={-15} width={7} height={6} fill="#5a9a78" />
      <path d="M-12 8 V22 M-19 15 H-5" stroke={O} strokeWidth={6} strokeLinecap="round" />
      <circle cx={9} cy={19} r={5} fill="#ff9fbd" {...S} strokeWidth={2} /><circle cx={17} cy={10} r={5} fill="#ffe27a" {...S} strokeWidth={2} />
    </g>
  ),
};
