import { memo, type ReactNode } from 'react';

/**
 * Yumori — the YUMORI CLAY mascot, drawn as an SVG so it stays crisp and tiny.
 * A little mushroom friend: soft pink mushroom-cap hat with cream spots,
 * a round cream clay body, shiny eyes and rosy cheeks.
 *
 * If the brand owner supplies official artwork, this is the single file to
 * replace: every page and game renders Yumori through this component.
 */

export type Expression =
  | 'idle'
  | 'happy'
  | 'love'
  | 'yum'
  | 'surprised'
  | 'sleepy'
  | 'giggle'
  | 'sparkle'
  | 'sour'
  | 'blush'
  | 'wink'
  | 'cozy'
  // living-Yumori moods (not part of the Feed game's 12 collectible faces)
  | 'dizzy'
  | 'curious'
  | 'shy'
  | 'excited'
  | 'fainted'
  | 'laugh'
  | 'yawn'
  | 'asleep'
  // virtual-pet moods
  | 'hungry'
  | 'sad'
  | 'grumpy'
  | 'sneeze'
  | 'chew'
  | 'aah'
  | 'brush';

export const ALL_EXPRESSIONS: Expression[] = [
  'idle', 'happy', 'love', 'yum', 'surprised', 'sleepy',
  'giggle', 'sparkle', 'sour', 'blush', 'wink', 'cozy',
];

const O = '#6b4a5a';
const stroke = { stroke: O, strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

interface Props {
  expression?: Expression;
  size?: number | string;
  className?: string;
  /** idle bobbing + blinking */
  alive?: boolean;
  wave?: boolean;
  title?: string;
  /** pupil offset for looking around (-1..1) */
  look?: { x: number; y: number };
  /** dress-up layers drawn behind the body (capes, balloon strings…) */
  under?: ReactNode;
  /** dress-up layers drawn on top (glasses, scarves, held items…) */
  over?: ReactNode;
  /** dress-up layer that moves with the mushroom cap (hats, bows, crowns) */
  hat?: ReactNode;
}

function Eyes({ e }: { e: Expression }) {
  const L = 76, R = 124, Y = 140;
  switch (e) {
    case 'happy':
    case 'yum':
    case 'cozy':
    case 'brush':
      return (
        <g fill="none" {...stroke} strokeWidth={5}>
          <path d={`M${L - 10} ${Y + 3} Q${L} ${Y - 9} ${L + 10} ${Y + 3}`} />
          <path d={`M${R - 10} ${Y + 3} Q${R} ${Y - 9} ${R + 10} ${Y + 3}`} />
        </g>
      );
    case 'giggle':
    case 'sour':
    case 'sneeze':
      return (
        <g fill="none" {...stroke} strokeWidth={5}>
          <path d={`M${L - 9} ${Y - 7} L${L + 7} ${Y} L${L - 9} ${Y + 7}`} />
          <path d={`M${R + 9} ${Y - 7} L${R - 7} ${Y} L${R + 9} ${Y + 7}`} />
        </g>
      );
    case 'sleepy':
    case 'asleep':
    case 'yawn':
    case 'fainted':
      return (
        <g fill="none" {...stroke} strokeWidth={5}>
          <path d={`M${L - 10} ${Y} Q${L} ${Y + 8} ${L + 10} ${Y}`} />
          <path d={`M${R - 10} ${Y} Q${R} ${Y + 8} ${R + 10} ${Y}`} />
        </g>
      );
    case 'chew':
      return (
        <g fill="none" {...stroke} strokeWidth={5}>
          <path d={`M${L - 10} ${Y + 2} Q${L} ${Y - 7} ${L + 10} ${Y + 2}`} />
          <path d={`M${R - 10} ${Y + 2} Q${R} ${Y - 7} ${R + 10} ${Y + 2}`} />
        </g>
      );
    case 'hungry':
      return (
        <g className="yu-blink">
          {[L, R].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={Y} rx={10} ry={13} fill={O} />
              <circle cx={x + 2} cy={Y - 7} r={4.6} fill="#fff" />
              <circle cx={x - 3} cy={Y + 5} r={2} fill="#fff" />
            </g>
          ))}
        </g>
      );
    case 'sad':
      return (
        <g>
          <g fill="none" {...stroke} strokeWidth={3.5}>
            <path d={`M${L - 12} ${Y - 14} L${L + 8} ${Y - 19}`} />
            <path d={`M${R + 12} ${Y - 14} L${R - 8} ${Y - 19}`} />
          </g>
          <g className="yu-blink">
            {[L, R].map((x) => (
              <g key={x}>
                <ellipse cx={x} cy={Y + 2} rx={8} ry={10} fill={O} />
                <circle cx={x + 2} cy={Y - 2} r={3.4} fill="#fff" />
              </g>
            ))}
          </g>
          <path d={`M${R + 8} ${Y + 10} C ${R + 4} ${Y + 18} ${R + 6} ${Y + 22} ${R + 10} ${Y + 22} C ${R + 14} ${Y + 22} ${R + 14} ${Y + 16} ${R + 8} ${Y + 10}Z`} fill="#9ee3f0" {...stroke} strokeWidth={2} />
        </g>
      );
    case 'grumpy':
      return (
        <g>
          <g fill="none" {...stroke} strokeWidth={4}>
            <path d={`M${L - 12} ${Y - 16} L${L + 9} ${Y - 10}`} />
            <path d={`M${R + 12} ${Y - 16} L${R - 9} ${Y - 10}`} />
          </g>
          {[L, R].map((x) => (
            <g key={x}>
              <path d={`M${x - 9} ${Y - 2} H${x + 9} A9 9 0 0 1 ${x - 9} ${Y - 2}Z`} fill={O} />
              <circle cx={x + 3} cy={Y + 2} r={2.2} fill="#fff" />
            </g>
          ))}
        </g>
      );
    case 'laugh':
      return (
        <g fill="none" {...stroke} strokeWidth={5}>
          <path d={`M${L - 10} ${Y + 3} Q${L} ${Y - 9} ${L + 10} ${Y + 3}`} />
          <path d={`M${R - 10} ${Y + 3} Q${R} ${Y - 9} ${R + 10} ${Y + 3}`} />
        </g>
      );
    case 'dizzy':
      return (
        <g fill="none" {...stroke} strokeWidth={3.5}>
          {[L, R].map((x) => (
            <g key={x} className="yu-spin" style={{ transformOrigin: `${x}px ${Y}px` }}>
              <path d={`M${x} ${Y} m-1 0 a2 2 0 1 1 3 1 a5 5 0 1 1 -7 -3 a8 8 0 1 1 11 6`} />
            </g>
          ))}
        </g>
      );
    case 'excited':
      return (
        <g>
          {[L, R].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={Y} rx={11} ry={14} fill={O} />
              <circle cx={x + 4} cy={Y - 6} r={5} fill="#fff" />
              <circle cx={x - 4} cy={Y + 5} r={2.4} fill="#fff" />
              <path d={`M${x - 2} ${Y - 1} l2 -4 l2 4 l4 1 l-4 1 l-2 4 l-2 -4 l-4 -1z`} fill="#fff6b0" opacity={0.9} />
            </g>
          ))}
        </g>
      );
    case 'shy':
      return (
        <g className="yu-blink">
          {[L, R].map((x) => (
            <g key={x} transform="translate(-4 4)">
              <ellipse cx={x} cy={Y} rx={8} ry={10} fill={O} />
              <circle cx={x + 2} cy={Y - 4} r={3.4} fill="#fff" />
            </g>
          ))}
        </g>
      );
    case 'curious':
      return (
        <g className="yu-blink">
          <ellipse cx={L} cy={Y + 1} rx={8} ry={10} fill={O} />
          <circle cx={L + 3} cy={Y - 3} r={3.5} fill="#fff" />
          <ellipse cx={R} cy={Y - 1} rx={10} ry={13} fill={O} />
          <circle cx={R + 3} cy={Y - 6} r={4.5} fill="#fff" />
          <circle cx={R - 3} cy={Y + 5} r={2} fill="#fff" />
        </g>
      );
    case 'love':
      return (
        <g fill="#ff6f9b" {...stroke} strokeWidth={3}>
          {[L, R].map((x) => (
            <path key={x} d={`M${x} ${Y + 10} C ${x - 18} ${Y - 2} ${x - 10} ${Y - 16} ${x} ${Y - 6} C ${x + 10} ${Y - 16} ${x + 18} ${Y - 2} ${x} ${Y + 10}Z`} />
          ))}
        </g>
      );
    case 'sparkle':
      return (
        <g fill="#ffd34d" {...stroke} strokeWidth={3}>
          {[L, R].map((x) => (
            <path key={x} d={`M${x} ${Y - 14} L${x + 4} ${Y - 4} L${x + 14} ${Y} L${x + 4} ${Y + 4} L${x} ${Y + 14} L${x - 4} ${Y + 4} L${x - 14} ${Y} L${x - 4} ${Y - 4}Z`} />
          ))}
        </g>
      );
    case 'surprised':
      return (
        <g>
          {[L, R].map((x) => (
            <g key={x}>
              <circle cx={x} cy={Y} r={11} fill={O} />
              <circle cx={x + 3} cy={Y - 4} r={4} fill="#fff" />
            </g>
          ))}
        </g>
      );
    case 'wink':
      return (
        <g>
          <g className="yu-blink">
            <ellipse cx={L} cy={Y} rx={9} ry={12} fill={O} />
            <circle cx={L + 3} cy={Y - 5} r={4} fill="#fff" />
            <circle cx={L - 3} cy={Y + 5} r={1.8} fill="#fff" />
          </g>
          <path d={`M${R - 10} ${Y + 2} Q${R} ${Y - 8} ${R + 10} ${Y + 2}`} fill="none" {...stroke} strokeWidth={5} />
        </g>
      );
    default:
      // idle & blush: shiny round eyes
      return (
        <g className="yu-blink">
          {[L, R].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={Y} rx={9} ry={12} fill={O} />
              <circle cx={x + 3} cy={Y - 5} r={4} fill="#fff" />
              <circle cx={x - 3} cy={Y + 5} r={1.8} fill="#fff" />
            </g>
          ))}
        </g>
      );
  }
}

function Mouth({ e }: { e: Expression }) {
  const Y = 160;
  switch (e) {
    case 'happy':
    case 'giggle':
      return (
        <g {...stroke} strokeWidth={3.5}>
          <path d={`M88 ${Y - 2} Q100 ${Y + 18} 112 ${Y - 2}Z`} fill="#ff8aa6" />
        </g>
      );
    case 'yum':
      return (
        <g {...stroke} strokeWidth={3.5}>
          <path d={`M90 ${Y} Q100 ${Y + 12} 110 ${Y}`} fill="none" />
          <path d={`M101 ${Y + 6} Q106 ${Y + 15} 111 ${Y + 6}`} fill="#ff8aa6" />
        </g>
      );
    case 'aah':
    case 'brush':
      return (
        <g {...stroke} strokeWidth={3.5}>
          <ellipse cx={100} cy={Y + 6} rx={14} ry={13} fill="#d9607f" />
          {e === 'brush' ? <rect x={90} y={Y - 5} width={20} height={6} rx={3} fill="#fff" stroke="none" /> : null}
          <path d={`M90 ${Y + 13} Q100 ${Y + 6} 110 ${Y + 13} Q100 ${Y + 22} 90 ${Y + 13}Z`} fill="#ffb3c6" stroke="none" />
        </g>
      );
    case 'surprised':
      return <ellipse cx={100} cy={Y + 4} rx={7} ry={9} fill="#ff8aa6" {...stroke} strokeWidth={3.5} />;
    case 'sleepy':
      return <ellipse cx={100} cy={Y + 2} rx={4} ry={5} fill="#ff8aa6" {...stroke} strokeWidth={3} />;
    case 'sour':
      return <path d={`M86 ${Y + 2} q4 -6 8 0 t8 0 t8 0 t8 0`} fill="none" {...stroke} strokeWidth={3.5} />;
    case 'love':
    case 'blush':
      return <path d={`M92 ${Y} Q96 ${Y + 6} 100 ${Y} Q104 ${Y + 6} 108 ${Y}`} fill="none" {...stroke} strokeWidth={3.5} />;
    case 'sparkle':
      return <path d={`M86 ${Y - 2} Q100 ${Y + 16} 114 ${Y - 2}`} fill="none" {...stroke} strokeWidth={4} />;
    case 'cozy':
      return <path d={`M92 ${Y} Q100 ${Y + 8} 108 ${Y}`} fill="none" {...stroke} strokeWidth={3.5} />;
    case 'laugh':
    case 'excited':
      return (
        <g {...stroke} strokeWidth={3.5}>
          <path d={`M85 ${Y - 3} Q100 ${Y + 24} 115 ${Y - 3}Z`} fill="#ff8aa6" />
          <path d={`M93 ${Y + 9} Q100 ${Y + 4} 107 ${Y + 9}`} fill="#ffb3c6" stroke="none" />
        </g>
      );
    case 'yawn':
    case 'sneeze':
      return <ellipse cx={100} cy={Y + 5} rx={9} ry={12} fill="#ff8aa6" {...stroke} strokeWidth={3.5} />;
    case 'hungry':
      return (
        <g>
          <ellipse cx={100} cy={Y + 3} rx={7} ry={6} fill="#ff8aa6" {...stroke} strokeWidth={3} />
          <path d="M106 166 C 104 172 105 176 108 176 C 111 176 111 172 108 166Z" fill="#bfefff" {...stroke} strokeWidth={2} />
        </g>
      );
    case 'sad':
      return <path d={`M90 ${Y + 6} Q100 ${Y - 3} 110 ${Y + 6}`} fill="none" {...stroke} strokeWidth={3.5} />;
    case 'grumpy':
      return <path d={`M92 ${Y + 5} Q100 ${Y} 108 ${Y + 5}`} fill="none" {...stroke} strokeWidth={3.5} />;
    case 'chew':
      return (
        <g {...stroke} strokeWidth={3}>
          <path d={`M88 ${Y} Q94 ${Y + 6} 100 ${Y} Q106 ${Y + 6} 112 ${Y}`} fill="none" />
          <ellipse cx={128} cy={Y - 2} rx={11} ry={9} fill="#ffd9c4" stroke="none" opacity={0.85} />
        </g>
      );
    case 'dizzy':
      return <path d={`M88 ${Y + 2} q6 -6 12 0 t12 0`} fill="none" {...stroke} strokeWidth={3.5} />;
    case 'fainted':
    case 'asleep':
      return <ellipse cx={100} cy={Y + 3} rx={4} ry={3.5} fill="#ff8aa6" {...stroke} strokeWidth={3} />;
    case 'curious':
      return <ellipse cx={104} cy={Y + 3} rx={4.5} ry={5.5} fill="#ff8aa6" {...stroke} strokeWidth={3} />;
    case 'shy':
      return <path d={`M94 ${Y + 1} Q99 ${Y + 6} 104 ${Y + 1}`} fill="none" {...stroke} strokeWidth={3.5} />;
    default:
      return <path d={`M92 ${Y} Q100 ${Y + 9} 108 ${Y}`} fill="none" {...stroke} strokeWidth={3.5} />;
  }
}

function Yumori({ expression = 'idle', size = 160, className = '', alive = true, wave = false, title, look, under, over, hat }: Props) {
  const e = expression;
  const blushStrong = e === 'blush' || e === 'love' || e === 'giggle' || e === 'shy' || e === 'excited' || e === 'laugh';
  const lx = look ? Math.max(-1, Math.min(1, look.x)) * 6 : 0;
  const ly = look ? Math.max(-1, Math.min(1, look.y)) * 4 : 0;
  return (
    <svg
      viewBox="0 0 200 220"
      overflow="visible"
      width={size}
      height={typeof size === 'number' ? (size * 220) / 200 : undefined}
      className={`yumori ${alive ? 'yu-alive' : ''} ${className}`}
      role="img"
      aria-label={title ?? 'Yumori'}
    >
      <ellipse className="yu-shadow" cx="100" cy="210" rx="58" ry="8" fill="#6b4a5a" opacity="0.12" />
      {under}
      <g className="yu-body">
        {/* feet */}
        <g className="yu-foot-l"><ellipse cx="78" cy="200" rx="16" ry="9" fill="#fbe3c8" {...stroke} /></g>
        <g className="yu-foot-r"><ellipse cx="122" cy="200" rx="16" ry="9" fill="#fbe3c8" {...stroke} /></g>
        {/* arms */}
        <g className={wave ? 'yu-wave' : ''} style={{ transformOrigin: '150px 160px' }}>
          <g className="yu-arm-r"><ellipse cx="160" cy="160" rx="11" ry="16" fill="#fff4e3" {...stroke} transform="rotate(-30 160 160)" /></g>
        </g>
        <g className="yu-arm-l"><ellipse cx="40" cy="162" rx="11" ry="16" fill="#fff4e3" {...stroke} transform="rotate(30 40 162)" /></g>
        {/* body (mushroom stem) */}
        <path
          d="M52 112 C 44 140 42 172 56 190 C 70 206 130 206 144 190 C 158 172 156 140 148 112 Z"
          fill="#fff4e3"
          {...stroke}
        />
        <path d="M60 180 C 70 194 130 194 140 180" fill="none" stroke="#f3d9bd" strokeWidth={6} strokeLinecap="round" />
        {/* face */}
        <g className="yu-face">
        <g transform={lx || ly ? `translate(${lx} ${ly})` : undefined} style={{ transition: 'transform 0.35s ease' }}>
          <Eyes e={e} />
        </g>
        <ellipse cx="62" cy="156" rx={blushStrong ? 13 : 10} ry={blushStrong ? 8 : 6} fill="#ff9fbd" opacity={blushStrong ? 0.95 : 0.7} />
        <ellipse cx="138" cy="156" rx={blushStrong ? 13 : 10} ry={blushStrong ? 8 : 6} fill="#ff9fbd" opacity={blushStrong ? 0.95 : 0.7} />
        <g className="yu-mouth"><Mouth e={e} /></g>
        </g>
        {/* mushroom cap hat */}
        <g className="yu-cap">
          <path
            d="M14 104 C 8 60 48 18 100 18 C 152 18 192 60 186 104 C 172 118 28 118 14 104 Z"
            fill="#f9a9c6"
            {...stroke}
          />
          <path d="M24 100 C 60 110 140 110 176 100" fill="none" stroke="#e9879f" strokeWidth={5} strokeLinecap="round" opacity="0.6" />
          <ellipse cx="62" cy="52" rx="14" ry="10" fill="#fff6e9" transform="rotate(-20 62 52)" />
          <ellipse cx="120" cy="40" rx="11" ry="8" fill="#fff6e9" />
          <ellipse cx="156" cy="72" rx="13" ry="10" fill="#fff6e9" transform="rotate(20 156 72)" />
          <ellipse cx="92" cy="80" rx="9" ry="7" fill="#fff6e9" />
          <ellipse cx="36" cy="86" rx="7" ry="5" fill="#fff6e9" />
          <path d="M44 46 C 54 34 68 28 80 26" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity="0.6" />
          {/* tiny sprout */}
          <path d="M100 18 C 100 8 104 4 108 2" fill="none" {...stroke} strokeWidth={3.5} />
          <path d="M107 3 C 114 -2 122 2 120 8 C 114 10 108 8 107 3Z" fill="#9fe3c4" {...stroke} strokeWidth={3} />
          {hat}
        </g>
        {(e === 'sleepy' || e === 'asleep') && (
          <g className="yu-zzz" fill="#8f7bd6" fontFamily="Fredoka, sans-serif" fontWeight={600}>
            <text x="160" y="120" fontSize="20">z</text>
            <text x="174" y="100" fontSize="26">z</text>
          </g>
        )}
        {e === 'sour' && (
          <path d="M150 128 C 146 136 146 142 150 144 C 154 142 154 136 150 128Z" fill="#9ee3e6" {...stroke} strokeWidth={2.5} />
        )}
        {e === 'shy' && (
          <g stroke="#ff8fb1" strokeWidth={2.5} strokeLinecap="round" opacity={0.8}>
            <path d="M52 150 l-6 -4 M56 146 l-4 -6 M144 150 l6 -4 M140 146 l4 -6" />
          </g>
        )}
        {over}
      </g>
    </svg>
  );
}

export default memo(Yumori);
