import type { SeekLocation } from './seekData';

const W = 360, H = 480;

export function Backdrop({ loc }: { loc: SeekLocation }) {
  return (
    <>
      <defs>
        <linearGradient id={`seek-sky-${loc.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={loc.sky[0]} />
          <stop offset="1" stopColor={loc.sky[1]} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#seek-sky-${loc.id})`} />
      {loc.id === 'sky' && Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 83) % W} cy={(i * 47) % 300} r={i % 5 === 0 ? 2 : 1.1} fill="#fff" opacity={0.7} />)}
      {loc.id === 'cozy' || loc.id === 'bakery' ? (
        <>
          <rect y={0} width={W} height={150} fill={loc.sky[0]} />
          {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 36} y={0} width={18} height={150} fill="#fff" opacity={0.25} />)}
          <rect y={150} width={W} height={H - 150} fill={loc.ground[0]} />
          {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M0 ${170 + i * 28} H${W}`} stroke={loc.ground[1]} strokeWidth={2} opacity={0.5} />)}
        </>
      ) : (
        <>
          <path d={`M0 170 C 90 130 170 150 240 165 C 300 178 330 150 360 155 L360 480 L0 480Z`} fill={loc.ground[0]} />
          <path d={`M0 300 C 100 270 200 310 360 285 L360 480 L0 480Z`} fill={loc.ground[1]} opacity={0.7} />
        </>
      )}
    </>
  );
}
