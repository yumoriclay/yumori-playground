import type { ReactElement } from 'react';

/** Garden guests. Same rules as art.tsx: 100×100 box centred on (0,0). */
const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const Face = ({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={-6} rx={2} ry={2.6} fill={O} /><ellipse cx={6} rx={2} ry={2.6} fill={O} />
    <path d="M-2.5 3.5 Q0 6 2.5 3.5" fill="none" stroke={O} strokeWidth={1.6} strokeLinecap="round" />
    <ellipse cx={-10} cy={4} rx={3} ry={1.8} fill="#ff8fb1" opacity={0.75} /><ellipse cx={10} cy={4} rx={3} ry={1.8} fill="#ff8fb1" opacity={0.75} />
  </g>
);

export const artGarden: Record<string, () => ReactElement> = {
  hedgehog: () => (
    <g>
      <path d="M-34 20 L-42 8 L-32 4 L-38 -10 L-26 -10 L-26 -24 L-14 -20 L-8 -34 L2 -24 L14 -34 L18 -20 L30 -24 L28 -10 L40 -8 L32 4 L42 10 L34 20 Q24 34 0 34 Q-24 34 -34 20Z" fill="#c79a78" {...S} />
      <ellipse cy={14} rx={24} ry={19} fill="#ffeeda" {...S} />
      <circle cx={-20} cy={-4} r={5} fill="#ffd9c0" {...S} strokeWidth={2} /><circle cx={20} cy={-4} r={5} fill="#ffd9c0" {...S} strokeWidth={2} />
      <Face y={10} s={1.05} />
      <ellipse cx={-10} cy={34} rx={6} ry={3.5} fill="#ffd9c0" {...S} strokeWidth={2} /><ellipse cx={10} cy={34} rx={6} ry={3.5} fill="#ffd9c0" {...S} strokeWidth={2} />
    </g>
  ),
  bird: () => (
    <g>
      <path d="M-6 -26 Q-4 -40 6 -38 M0 -26 Q6 -36 14 -32" fill="none" {...S} />
      <path d="M-22 14 L-42 22 L-34 6Z" fill="#8fc4ee" {...S} />
      <ellipse cy={4} rx={28} ry={26} fill="#a9d8f7" {...S} />
      <ellipse cx={4} cy={14} rx={17} ry={14} fill="#fff6e9" />
      <path d="M-26 2 Q-14 -4 -8 10 Q-18 20 -26 12Z" fill="#8fc4ee" {...S} strokeWidth={2} />
      <ellipse cx={-3} cy={-4} rx={2.4} ry={3} fill={O} /><ellipse cx={15} cy={-4} rx={2.4} ry={3} fill={O} />
      <path d="M2 0 L10 0 L6 7Z" fill="#ffc35a" {...S} strokeWidth={1.8} />
      <ellipse cx={-8} cy={3} rx={3} ry={2} fill="#ff8fb1" opacity={0.75} /><ellipse cx={20} cy={3} rx={3} ry={2} fill="#ff8fb1" opacity={0.75} />
      <path d="M-5 30 V38 M7 30 V38" {...S} />
    </g>
  ),
  owl: () => (
    <g>
      <path d="M-26 -20 L-30 -38 L-12 -30 Q0 -34 12 -30 L30 -38 L26 -20 Q34 2 24 24 Q14 36 0 36 Q-14 36 -24 24 Q-34 2 -26 -20Z" fill="#b9a5dd" {...S} />
      <path d="M-14 12 Q0 0 14 12 Q14 32 0 32 Q-14 32 -14 12Z" fill="#efe6ff" />
      <path d="M-7 16 l3 3 3 -3 M1 16 l3 3 3 -3 M-3 24 l3 3 3 -3" fill="none" stroke="#b9a5dd" strokeWidth={2} strokeLinecap="round" />
      <circle cx={-11} cy={-8} r={12} fill="#fff" {...S} /><circle cx={11} cy={-8} r={12} fill="#fff" {...S} />
      <circle cx={-10} cy={-8} r={5} fill={O} /><circle cx={10} cy={-8} r={5} fill={O} /><circle cx={-8} cy={-10} r={1.8} fill="#fff" /><circle cx={12} cy={-10} r={1.8} fill="#fff" />
      <path d="M-4 0 L4 0 L0 7Z" fill="#ffc35a" {...S} strokeWidth={1.8} />
      <path d="M-28 0 Q-38 14 -26 24 M28 0 Q38 14 26 24" fill="#a48fd0" {...S} />
    </g>
  ),
  starDeer: () => (
    <g>
      <path d="M-12 -22 Q-20 -32 -16 -46 M-17 -34 L-28 -40 M12 -22 Q20 -32 16 -46 M17 -34 L28 -40" fill="none" stroke="#ffd34d" strokeWidth={5} strokeLinecap="round" />
      <path d="M-20 -14 Q-40 -22 -38 -8 Q-30 0 -20 -4Z M20 -14 Q40 -22 38 -8 Q30 0 20 -4Z" fill="#cfc0f5" {...S} />
      <ellipse cy={28} rx={20} ry={13} fill="#cfc0f5" {...S} />
      <ellipse cy={0} rx={26} ry={24} fill="#e0d5fb" {...S} />
      <ellipse cy={10} rx={14} ry={10} fill="#fff6ff" />
      <path d="M0 -20 L2.6 -14 L9 -13.4 L4.2 -9.2 L5.6 -3 L0 -6.2 L-5.6 -3 L-4.2 -9.2 L-9 -13.4 L-2.6 -14Z" fill="#ffe27a" />
      <Face y={4} s={1.15} />
      <circle cx={-10} cy={28} r={1.8} fill="#fff" /><circle cx={6} cy={32} r={1.8} fill="#fff" /><circle cx={12} cy={25} r={1.4} fill="#fff" />
    </g>
  ),
};
