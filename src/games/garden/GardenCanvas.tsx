import { forwardRef, memo, type PointerEvent as RPE, type ReactNode } from 'react';
import { Art } from '../../assets/art/art';
import type { GardenItem, SkyId, WeatherId } from '../../services/progress';
import { FLOATS, GH, GW, SWAYS } from './items';

const SKY: Record<SkyId, { top: string; bottom: string; hill1: string; hill2: string; hill3: string }> = {
  day: { top: '#cfe8ff', bottom: '#fff6e6', hill1: '#d8f5e7', hill2: '#bfefd8', hill3: '#a9e6c3' },
  sunset: { top: '#ffc2d6', bottom: '#ffe8c2', hill1: '#e6efc8', hill2: '#c9e8c0', hill3: '#b3ddb5' },
  night: { top: '#4f4390', bottom: '#b8a6e8', hill1: '#8a9ad0', hill2: '#7fb3c8', hill3: '#8fcab8' },
};

/** soft weather drifting over the garden; positions are fixed so pictures stay the same */
function Weather({ kind, moving }: { kind: WeatherId; moving: boolean }) {
  if (kind === 'clear') return null;
  const count = kind === 'fireflies' ? 14 : 22;
  return (
    <g className={`g-weather wx-${kind} ${moving ? 'moving' : ''}`} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => {
        const x = (i * 83 + 17) % GW;
        const y = kind === 'fireflies' ? 200 + ((i * 59) % 260) : (i * 131) % GH;
        const delay = `${-((i * 0.73) % 6).toFixed(2)}s`;
        const style = { animationDelay: delay, animationDuration: `${(kind === 'snow' ? 7 : kind === 'petals' ? 6 : 3.5) + (i % 4)}s` };
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className="wx-p" style={style}>
              {kind === 'petals' && <ellipse rx={4.2} ry={2.6} fill={i % 3 ? '#ffc7da' : '#ffe0ec'} stroke="#f59ab9" strokeWidth={0.6} transform={`rotate(${(i * 47) % 180})`} />}
              {kind === 'snow' && <circle r={i % 3 === 0 ? 3 : 2} fill="#fff" opacity={0.92} />}
              {kind === 'fireflies' && (
                <>
                  <circle r={6} fill="#fff6a8" opacity={0.35} />
                  <circle r={2.2} fill="#fff9c4" />
                </>
              )}
            </g>
          </g>
        );
      })}
    </g>
  );
}

interface Props {
  items: GardenItem[];
  sky: SkyId;
  weather?: WeatherId;
  /** uids that are doing a little bloom / hop right now */
  poked?: Set<string>;
  onItemTap?: (item: GardenItem) => void;
  selected?: string | null;
  animated?: boolean;
  className?: string;
  idPrefix?: string;
  onItemDown?: (e: RPE<SVGGElement>, item: GardenItem) => void;
  onBgDown?: (e: RPE<SVGSVGElement>) => void;
  onMove?: (e: RPE<SVGSVGElement>) => void;
  onUp?: (e: RPE<SVGSVGElement>) => void;
  /** living layers: in the sky behind the hills, on the grass behind the items, and in front */
  skyLayer?: ReactNode;
  ground?: ReactNode;
  front?: ReactNode;
}

const GardenCanvas = forwardRef<SVGSVGElement, Props>(function GardenCanvas(
  { items, sky, weather = 'clear', poked, onItemTap, selected, animated, className = '', idPrefix = 'g', onItemDown, onBgDown, onMove, onUp, skyLayer, ground, front },
  ref,
) {
  const c = SKY[sky];
  const gid = `${idPrefix}-sky`;
  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${GW} ${GH}`}
      xmlns="http://www.w3.org/2000/svg"
      className={`garden-svg ${animated ? 'animated' : ''} ${className}`}
      onPointerDown={onBgDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.top} />
          <stop offset="1" stopColor={c.bottom} />
        </linearGradient>
      </defs>
      <rect width={GW} height={GH} fill={`url(#${gid})`} />
      {sky === 'night' ? (
        Array.from({ length: 24 }, (_, i) => <circle key={i} cx={(i * 67) % GW} cy={(i * 41) % 210} r={i % 4 === 0 ? 1.8 : 1} fill="#fff" opacity={0.7} />)
      ) : (
        <circle cx={sky === 'day' ? 300 : 80} cy={sky === 'day' ? 64 : 200} r={sky === 'day' ? 30 : 40} fill={sky === 'day' ? '#fff0a8' : '#ffb98a'} opacity={0.75} />
      )}
      {skyLayer}
      <path d="M0 250 C 80 205 160 225 220 240 C 280 255 320 215 360 225 L360 480 L0 480Z" fill={c.hill1} />
      <path d="M0 300 C 90 272 170 310 250 292 C 300 282 330 292 360 284 L360 480 L0 480Z" fill={c.hill2} />
      <path d="M0 380 C 100 360 200 392 360 370 L360 480 L0 480Z" fill={c.hill3} />
      {ground}
      {items.map((it, i) => {
        const sel = selected === it.uid;
        const anim = animated ? (SWAYS.has(it.type) ? 'sway' : FLOATS.has(it.type) ? 'float' : '') : '';
        return (
          <g
            key={it.uid}
            data-uid={it.uid}
            transform={`translate(${it.x} ${it.y})`}
            onPointerDown={onItemDown ? (e) => onItemDown(e, it) : onItemTap ? () => onItemTap(it) : undefined}
            className={`g-item ${sel ? 'selected' : ''} ${poked?.has(it.uid) ? 'poked' : ''}`}
            style={{ cursor: onItemDown ? 'grab' : onItemTap ? 'pointer' : undefined, ['--i' as string]: Math.min(i, 30) }}
          >
            {sel && <circle r={54 * it.s} className="sel-ring" />}
            <g transform={`scale(${it.flip ? -it.s : it.s} ${it.s})`}>
              <g className="g-poke">
              <g className={anim} style={anim ? { animationDelay: `${(it.x % 7) * 0.3}s` } : undefined}>
                <Art id={it.type} />
              </g>
              </g>
            </g>
            {(onItemDown || onItemTap) && <circle r={Math.max(26, 42 * it.s)} fill="transparent" />}
          </g>
        );
      })}
      <Weather kind={weather} moving={!!animated || !!onItemDown} />
      {front}
    </svg>
  );
});

export default memo(GardenCanvas);
