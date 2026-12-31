import { memo } from 'react';
import { H, W, blend } from './CakeArt';
import type { RiceLook } from './looks';
import { FILL, grainPath, noriPath, oldSeeds, peekPath, ricePath, sizeOf } from './rice';

const O = '#6b4a5a';

/** a finished onigiri on its wooden board, seen from above like on the cooking stage */
export const RiceSvg = memo(function RiceSvg({ look }: { look: RiceLook }) {
  const size = sizeOf(look.scoops ?? 3);
  const { shape, grilled } = look;
  const c = blend('#fffdf6', '#e0a864', Math.min(1, grilled) * 0.85);
  const body = ricePath(shape, size);
  const seeds = look.seeds ?? oldSeeds(look.sesame, shape, size);
  const fill = look.filling && (FILL[look.filling] ?? '#ff9f7f');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bench-svg" aria-hidden>
      <ellipse cx={152} cy={190} rx={122} ry={9} fill="#b88a6a" opacity={0.25} />
      <rect x={34} y={26} width={232} height={160} rx={20} fill="#e4b67e" stroke={O} strokeWidth={2.6} />
      <rect x={40} y={31} width={220} height={148} rx={15} fill="#edc692" />
      {[56, 86, 116, 146, 170].map((y) => <path key={y} d={`M46 ${y} C 110 ${y - 7} 190 ${y + 8} 254 ${y - 2}`} fill="none" stroke="#c98f54" strokeWidth={1.6} opacity={0.35} />)}
      <g transform="translate(150 114) scale(1.28) translate(-150 -112)">
      <ellipse cx={153} cy={128} rx={52 * size} ry={34 * size} fill="#7a4632" opacity={0.18} />
      <path d={body} transform="translate(0 5)" fill={blend(c, '#5a2f2a', 0.24)} stroke={O} strokeWidth={2.2} />
      <path d={body} fill={blend(c, '#fff6e4', 0.2)} />
      <path d={grainPath(shape, size, 1)} fill="none" stroke={blend(c, '#5a2f2a', 0.2)} strokeWidth={3.4} strokeLinecap="round" opacity={0.55} />
      <path d={grainPath(shape, size, 0)} fill="none" stroke={blend(c, '#ffffff', 0.55)} strokeWidth={3} strokeLinecap="round" />
      {grilled > 0.25 && [-14, 6, 26].map((k) => <path key={k} d={`M${150 + k - 20 * size} ${116 + 20 * size} l ${22 * size} ${-38 * size}`} stroke="#8a5230" strokeWidth={4} strokeLinecap="round" opacity={Math.min(0.6, (grilled - 0.25) * 1.2)} />)}
      {look.sauce > 0 && <path d={body} fill="#8a4a20" opacity={0.42 * Math.min(1, look.sauce)} />}
      <path d={body} fill="none" stroke={O} strokeWidth={2.4} strokeLinejoin="round" />
      {fill && <path d={peekPath(size)} fill={fill} stroke={blend(fill, '#5a2f2a', 0.5)} strokeWidth={1.8} />}
      {look.nori && <path d={noriPath(size)} fill="#2c4738" stroke="#1d2f27" strokeWidth={2} strokeLinejoin="round" />}
      {Array.from({ length: seeds.length / 2 }, (_, i) => <ellipse key={i} cx={seeds[i * 2]} cy={seeds[i * 2 + 1]} rx={2.2} ry={1.25} fill={i % 3 ? '#fff3cf' : '#3a2a2e'} stroke={i % 3 ? '#c9a05e' : 'none'} strokeWidth={0.5} transform={`rotate(${(i * 109) % 180} ${seeds[i * 2]} ${seeds[i * 2 + 1]})`} />)}
      </g>
    </svg>
  );
});

export function RiceView({ look, className = '' }: { look: RiceLook; className?: string }) {
  return (
    <div className={`bench-stage cake-view rice-view ${className}`}>
      <RiceSvg look={look} />
    </div>
  );
}
