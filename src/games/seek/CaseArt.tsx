import type { ReactNode } from 'react';
import type { Hue, Kind } from './caseData';

export const HUES: Record<Hue, [string, string]> = {
  pink: ['#ffb3cd', '#ff8fb3'], purple: ['#cdb8f5', '#ab91e6'], green: ['#a5dfb8', '#74c594'], yellow: ['#ffe08a', '#f3c24f'],
  blue: ['#a9d4f5', '#7ab6e6'], brown: ['#dcae80', '#bd8856'], white: ['#fffaf2', '#e6dbe4'],
};
const O = '#6b4a5a';
const DARK = '#7d6478';

/**
 * One hiding spot, drawn at any moment between closed (p = 0) and open (p = 1),
 * so it can follow a finger. `inside` sits between the back and the front.
 */
export function HidingSpot({ kind, hue, p, dir, inside }: { kind: Kind; hue: Hue; p: number; dir: number; inside: ReactNode }) {
  const [f, d] = HUES[hue];
  const put = (x: number, y: number) => (p > 0.04 ? <g transform={`translate(${x} ${y}) scale(${0.35 + 0.65 * Math.min(1, p * 1.2)})`} opacity={Math.min(1, p * 2.5)}>{inside}</g> : null);
  const line = { stroke: O, strokeWidth: 2.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const slide = (g: ReactNode, y = 8) => <>{put(-dir * 17 * p, y)}<g transform={`translate(${dir * 36 * p} ${2 * p}) rotate(${dir * 9 * p})`}>{g}</g></>;
  const lift = (g: ReactNode, y = 12) => <>{put(-6 * p, y)}<g transform={`translate(${22 * p} ${-34 * p}) rotate(${22 * p})`}>{g}</g></>;
  switch (kind) {
    case 'house': return (
      <g {...line}>
        <path d="M-27 0 C-30 26 -30 34 -25 40 H25 C30 34 30 26 27 0Z" fill="#fff3e2" />
        <path d="M-17 40 V14 A17 17 0 0 1 17 14 V40Z" fill={DARK} />
        {put(0, 20)}
        <g transform={`translate(-17 0) scale(${1 - 0.8 * p} 1) skewY(${-9 * p})`}><path d="M0 40 V14 A17 17 0 0 1 34 14 V40Z" fill={d} /><path d="M11 0 V40 M23 0 V40" strokeWidth={1.2} opacity={0.5} /><circle cx={27} cy={22} r={2.6} fill="#ffe08a" /></g>
        <path d="M-42 2 C-42 -28 -20 -42 0 -42 C20 -42 42 -28 42 2 C20 9 -20 9 -42 2Z" fill={f} />
        <circle cx={-19} cy={-13} r={7} fill="#fff" stroke="none" /><circle cx={7} cy={-26} r={6} fill="#fff" stroke="none" /><circle cx={25} cy={-9} r={5} fill="#fff" stroke="none" />
      </g>
    );
    case 'cabinet': return (
      <g {...line}>
        <path d="M-32 40 V46 M32 40 V46" strokeWidth={5} />
        <rect x={-37} y={-40} width={74} height={82} rx={7} fill={d} /><rect x={-31} y={-31} width={62} height={67} rx={3} fill={DARK} />
        {put(0, 8)}
        {[-1, 1].map((k) => <g key={k} transform={`translate(${k * 31} 0) scale(${k * (1 - 0.82 * p)} 1)`}><rect x={-31} y={-31} width={31} height={67} rx={3} fill={f} /><rect x={-26} y={-25} width={21} height={55} rx={3} fill="#fff" opacity={0.35} stroke="none" /><circle cx={-26} cy={4} r={2.6} fill="#fff" /></g>)}
        <path d="M-41 -40 H41" strokeWidth={6} />
      </g>
    );
    case 'drawer': return (
      <g {...line}>
        <path d="M-32 38 V46 M32 38 V46" strokeWidth={5} />
        <rect x={-39} y={-32} width={78} height={72} rx={7} fill={d} />
        <rect x={-33} y={-26} width={66} height={26} rx={4} fill={f} /><circle cx={0} cy={-13} r={3} fill="#fff" />
        <rect x={-33} y={6} width={66} height={28} rx={4} fill={DARK} />
        {put(0, 14 - 22 * p)}
        <g transform={`translate(0 ${11 * p}) scale(${1 + 0.07 * p})`}><rect x={-33} y={6} width={66} height={28} rx={4} fill={f} /><circle cx={0} cy={20} r={3} fill="#fff" /></g>
      </g>
    );
    case 'chest': return (
      <g {...line}>
        <path d="M-36 2 H36 V14 H-36Z" fill={DARK} />
        {put(0, 14 - 30 * p)}
        <path d="M-38 4 H38 V34 Q38 40 32 40 H-32 Q-38 40 -38 34Z" fill={f} /><path d="M-38 21 H38" strokeWidth={1.4} opacity={0.5} /><path d="M-24 4 V40 M24 4 V40" stroke={d} strokeWidth={6} />
        <g transform={`translate(0 ${-34 * p}) rotate(${-15 * p})`}><path d="M-40 5 V-8 C-40 -28 -24 -34 0 -34 C24 -34 40 -28 40 -8 V5Z" fill={f} /><path d="M-24 -29 V4 M24 -29 V4" stroke={d} strokeWidth={6} /><path d="M-40 5 H40" /><rect x={-7} y={-3} width={14} height={15} rx={4} fill="#ffe08a" /><circle cy={4} r={2} fill={O} stroke="none" /></g>
      </g>
    );
    case 'gift': return (
      <g {...line}>
        <path d="M-32 -4 H32 V8 H-32Z" fill={DARK} />
        {put(0, 12 - 30 * p)}
        <rect x={-34} y={-4} width={68} height={44} rx={5} fill={f} /><path d="M0 -4 V40" stroke="#fff" strokeWidth={9} />
        <g transform={`translate(${20 * p} ${-34 * p}) rotate(${24 * p})`}><path d="M0 -20 C-22 -42 -34 -24 0 -20 C22 -42 34 -24 0 -20" fill="#fff" /><rect x={-39} y={-20} width={78} height={18} rx={5} fill={f} /><path d="M0 -20 V-2" stroke="#fff" strokeWidth={9} /></g>
      </g>
    );
    case 'bush': return slide(
      <g {...line}><path d="M-36 38 C-50 26 -44 4 -30 4 C-34 -20 -8 -34 4 -20 C22 -32 40 -12 32 4 C48 8 48 30 36 38Z" fill={f} />
        <path d="M-20 14 q6 -7 12 0 M4 0 q6 -7 12 0 M8 24 q6 -7 12 0 M-10 -6 q5 -6 10 0" fill="none" stroke={d} />
        {[[-24, 24], [22, 12], [-4, 28], [0, -12]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4} fill="#fff" stroke={d} strokeWidth={2} />)}</g>);
    case 'curtain': return (
      <g {...line}>
        <rect x={-34} y={-30} width={68} height={70} rx={4} fill={DARK} />
        {put(0, 12)}
        {[-1, 1].map((k) => <g key={k} transform={`translate(${k * 38} 0) scale(${k * (1 - 0.74 * p)} 1)`}><path d="M0 -34 H-39 V37 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 5 9 0Z" fill={f} /><path d="M-29 -34 V37 M-19 -34 V37 M-9 -34 V37" stroke={d} strokeWidth={2} /></g>)}
        <path d="M-44 -36 H44" strokeWidth={6} /><circle cx={-45} cy={-36} r={5} fill="#ffe08a" /><circle cx={45} cy={-36} r={5} fill="#ffe08a" />
      </g>
    );
    case 'stone': return slide(<g {...line}><path d="M-38 36 C-46 14 -30 -18 -6 -20 C22 -24 42 4 38 36 Q0 44 -38 36Z" fill={f} /><path d="M-22 6 q8 -12 18 -12 M12 20 q8 2 12 -4" fill="none" stroke="#c9bccb" /><path d="M-34 32 q8 -8 16 0 q8 -8 14 2" fill="#a5dfb8" strokeWidth={1.8} /></g>);
    case 'cushion': return slide(<g {...line}><path d="M-36 -20 Q0 -10 36 -20 Q30 8 38 36 Q0 28 -38 36 Q-30 8 -36 -20Z" fill={f} /><path d="M-22 -4 Q0 2 22 -4 M-24 20 Q0 14 24 20" fill="none" stroke={d} /><path d="M0 14 C-14 4 -6 -6 0 2 C6 -6 14 4 0 14Z" fill="#fff" stroke={d} strokeWidth={1.8} /></g>);
    case 'cloud': return slide(<g {...line}><path d="M-30 32 C-52 30 -46 2 -28 6 C-28 -20 4 -28 12 -8 C32 -18 46 2 36 12 C50 18 42 34 30 32Z" fill={f} /><path d="M-22 18 q6 6 12 0 M8 6 q6 6 12 0" fill="none" stroke={d} /></g>);
    case 'pot': return lift(<g {...line}><path d="M-24 -24 H24 L32 26 H-32Z" fill={f} /><rect x={-37} y={24} width={74} height={14} rx={5} fill={d} /><path d="M-15 -14 L-19 14" stroke="#fff" opacity={0.6} strokeWidth={5} /></g>);
    case 'basket': return lift(<g {...line}><path d="M-26 -18 Q0 -34 26 -18 L36 30 H-36Z" fill={f} /><path d="M-29 -4 H29 M-32 12 H32 M-14 -24 L-18 30 M0 -26 V30 M14 -24 L18 30" stroke={d} strokeWidth={2} /><rect x={-39} y={28} width={78} height={11} rx={5} fill={d} /></g>);
    case 'cloche': return (
      <g {...line}><ellipse cy={36} rx={42} ry={7} fill="#fff" />{put(-6 * p, 16)}
        <g transform={`translate(${22 * p} ${-34 * p}) rotate(${22 * p})`}><circle cy={-29} r={6} fill="#ffe08a" /><path d="M-36 33 C-36 -8 -18 -23 0 -23 C18 -23 36 -8 36 33Z" fill={f} /><path d="M-25 20 C-24 0 -18 -8 -10 -12" fill="none" stroke="#fff" strokeWidth={5} /></g></g>
    );
    case 'umbrella': return lift(<g {...line}><path d="M0 -10 V34" strokeWidth={4} /><path d="M-42 26 C-42 -14 -20 -32 0 -32 C20 -32 42 -14 42 26 Q32 16 21 26 Q10 16 0 26 Q-10 16 -21 26 Q-32 16 -42 26Z" fill={f} /><path d="M0 -32 C-14 -16 -20 4 -21 26 M0 -32 C14 -16 20 4 21 26" fill="none" stroke={d} /><circle cy={-34} r={4} fill="#fff" /></g>);
    case 'tree': return (
      <g {...line}><path d="M-7 8 L-10 42 H10 L7 8Z" fill="#c99463" /><path d="M-26 16 C-46 12 -44 -14 -28 -16 C-28 -40 6 -48 14 -32 C36 -38 46 -14 34 -4 C40 16 20 22 8 16 C-2 24 -18 24 -26 16Z" fill={f} /><path d="M-22 -6 q6 -7 12 0 M4 -18 q6 -7 12 0 M8 4 q6 -7 12 0" fill="none" stroke={d} />{put(24, -16 + 44 * p)}</g>
    );
    case 'jar': return (
      <g {...line}>{put(0, 6 - 40 * p)}<path d="M-26 -16 C-36 -10 -34 0 -34 12 V30 Q-34 40 -24 40 H24 Q34 40 34 30 V12 C34 0 36 -10 26 -16Z" fill="#f4fbff" fillOpacity={0.88} />
        {[[-20, 30], [-6, 31], [8, 30], [21, 30], [-14, 18], [1, 18], [15, 18], [-21, 7], [-6, 6], [9, 7], [22, 8]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={7.4} fill={i % 3 === 1 ? d : f} strokeWidth={1.6} />)}
        <g transform={`translate(${26 * p} ${-20 * p}) rotate(${40 * p})`}><rect x={-28} y={-30} width={56} height={15} rx={5} fill={d} /></g></g>
    );
  }
}
