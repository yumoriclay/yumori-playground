import { forwardRef, memo, type CSSProperties, type PointerEvent as RPE, type ReactNode } from 'react';
import { KIND } from '../../components/alive';
import { Art } from '../../assets/art/art';
import type { GardenItem } from '../../services/progress';
import { FLOOR_Y, GLOWS, RH, RW, THEMES } from './roomData';

interface Props {
  items: GardenItem[];
  theme: string;
  night?: boolean;
  selected?: string | null;
  idPrefix?: string;
  className?: string;
  /** a visited room: things sway, and Yumori stands between them */
  live?: boolean;
  actor?: ReactNode;
  /** Yumori is drawn before the thing at this place in the list */
  actorAt?: number;
  /** a thing that is in Yumori's arms right now */
  away?: string | null;
  children?: ReactNode;
  onItemDown?: (e: RPE<SVGGElement>, item: GardenItem) => void;
  onBgDown?: (e: RPE<SVGSVGElement>) => void;
  onMove?: (e: RPE<SVGSVGElement>) => void;
  onUp?: (e: RPE<SVGSVGElement>) => void;
}

/** furniture stays put; only soft things move by themselves */
const MOVES = new Set(['sway', 'float', 'swing', 'twinkle']);

const RoomCanvas = forwardRef<SVGSVGElement, Props>(function RoomCanvas({ items, theme, night, selected, idPrefix = 'r', className = '', onItemDown, onBgDown, onMove, onUp, live, actor, actorAt = 0, away, children }, ref) {
  const th = THEMES.find((x) => x.id === theme) ?? THEMES[0];
  const pid = `${idPrefix}-wallpat`;
  const drawn = items.map((it, n) => (
        <g
          key={it.uid}
          transform={`translate(${it.x} ${it.y})`}
          className={`g-item ${selected === it.uid ? 'selected' : ''}`}
          onPointerDown={onItemDown ? (e) => onItemDown(e, it) : undefined}
          style={{ cursor: onItemDown ? (live ? 'pointer' : 'grab') : undefined }}
          opacity={away === it.uid ? 0 : undefined}
          data-type={live ? it.type : undefined}
        >
          {selected === it.uid && <circle r={54 * it.s} className="sel-ring" />}
          <g transform={`scale(${it.flip ? -it.s : it.s} ${it.s})`}>
            {live ? <g data-live={it.uid}><g className={`lp-${MOVES.has(KIND[it.type]) ? KIND[it.type] : 'still'}`} style={{ '--w': `${-(n * 0.83) % 5}s` } as CSSProperties}><Art id={it.type} /></g></g> : <Art id={it.type} />}
          </g>
          {onItemDown && <circle r={Math.max(24, 40 * it.s)} fill="transparent" />}
        </g>
  ));
  if (actor) drawn.splice(Math.max(0, Math.min(items.length, actorAt)), 0, actor as (typeof drawn)[number]);
  return (
    <svg ref={ref} viewBox={`0 0 ${RW} ${RH}`} className={`room-svg ${className}`} onPointerDown={onBgDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id={pid} width="36" height="36" patternUnits="userSpaceOnUse">
          <rect width="36" height="36" fill={th.wall} />
          <circle cx="9" cy="9" r="2.4" fill={th.wall2} />
          <circle cx="27" cy="27" r="2.4" fill={th.wall2} />
        </pattern>
        <radialGradient id={`${idPrefix}-glow`}>
          <stop offset="0" stopColor="#fff2b0" stopOpacity="0.9" />
          <stop offset="0.45" stopColor="#ffd98a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={RW} height={FLOOR_Y} fill={`url(#${pid})`} />
      <rect y={FLOOR_Y - 10} width={RW} height={12} fill={th.wall2} />
      <rect y={FLOOR_Y} width={RW} height={RH - FLOOR_Y} fill={th.floor} />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M0 ${FLOOR_Y + 14 + i * 28} H${RW}`} stroke={th.floor2} strokeWidth={2} opacity={0.6} />
      ))}
      {theme === 'night' && Array.from({ length: 16 }, (_, i) => <circle key={i} cx={(i * 71) % RW} cy={(i * 37) % 200 + 10} r={1.4} fill="#fff" opacity={0.6} />)}
      {drawn}
      {night && (
        <g pointerEvents="none" className="room-night">
          <rect width={RW} height={RH} fill="#241a4f" opacity={0.5} />
          {items.filter((it) => GLOWS[it.type]).map((it) => (
            <circle key={`glow-${it.uid}`} className="room-glow" cx={it.x} cy={it.y - 10 * it.s} r={GLOWS[it.type] * it.s} fill={`url(#${idPrefix}-glow)`} style={{ mixBlendMode: 'screen' }} />
          ))}
        </g>
      )}
      {children}
    </svg>
  );
});

export default memo(RoomCanvas);
