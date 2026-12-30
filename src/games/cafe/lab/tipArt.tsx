import { useId } from 'react';
import { ING } from '../cafeRecipes';
import { LIQUID, POWDER } from '../kitchen/pour';
import { H, W, blend } from './CakeArt';

const O = '#6b4a5a';
/** a clear bowl whose right rim sits at (0,0), so it can only ever pour over that rim */
const bowl = (r: number) => `M${-2 * r} 0 C ${-1.97 * r} ${r * 0.7} ${-1.55 * r} ${r * 0.98} ${-r} ${r * 0.98} C ${-0.45 * r} ${r * 0.98} ${-0.03 * r} ${r * 0.7} 0 0`;

function Body({ r, color, id }: { r: number; color: string; id: string }) {
  return (
    <g className="tip-rot">
      <ellipse cx={-r} cy={0} rx={r} ry={r * 0.2} fill="#fff" stroke={O} strokeWidth={2.4} />
      <path d={`${bowl(r)} Z`} fill="#eaf2ff" opacity={0.8} />
      <clipPath id={id}><path d={`${bowl(r)} Z`} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <g className="tip-level">
          <rect x={-r * 4} y={1} width={r * 6} height={r * 4} fill={color} />
          <rect x={-r * 4} y={1} width={r * 6} height={3} fill="#fff" opacity={0.6} />
        </g>
      </g>
      <path d={bowl(r)} fill="none" stroke={O} strokeWidth={2.6} strokeLinecap="round" />
      <g className="tip-paw" transform={`translate(${-2 * r} ${r * 0.18})`}><ellipse rx={11} ry={9.5} fill="#fff5e8" stroke={O} strokeWidth={2.2} /><ellipse cx={-2} cy={-3} rx={4.5} ry={2.2} fill="#fff" /></g>
    </g>
  );
}

const fall = (h: number) => `M0 0 C 6 3 9 ${Math.min(16, h * 0.3)} 9 ${h}`;

/** held over a cup: tips when `pour`, contents always level */
export function TipVessel({ x, y, to, r = 32, color, pour }: { x: number; y: number; to: number; r?: number; color: string; pour: boolean }) {
  const id = `tv${useId()}`;
  const h = Math.max(6, to - y);
  return (
    <g transform={`translate(${x} ${y})`} className={`tip-vessel ${pour ? 'pour' : ''}`}>
      {pour && <g className="tip-head"><path d={fall(h)} fill="none" stroke={blend(color, '#5a2f2a', 0.3)} strokeWidth={9} strokeLinecap="round" /><path d={fall(h)} fill="none" stroke={color} strokeWidth={6.5} strokeLinecap="round" /></g>}
      <g className="tip-move"><Body r={r} color={color} id={id} /></g>
    </g>
  );
}

export const isPourable = (id: string) => LIQUID.has(id) || POWDER.has(id);

/** one spoonful or cup of something tipped into the bowl below */
export function TipIn({ id, x }: { id: string; x: number }) {
  const uid = `ti${useId()}`;
  const color = ING[id]?.tint ?? ING[id]?.color ?? '#ffffff';
  const powder = POWDER.has(id), y = 58, h = 54;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bench-svg tip-in" aria-hidden>
      <g transform={`translate(${x} ${y})`}>
        <g className="tip-tail"><g className="tip-head">
          {powder
            ? [-5, 0, 5].map((k, i) => <path key={k} d={fall(h)} transform={`translate(${k} 0)`} fill="none" stroke={i === 1 ? color : blend(color, '#b98a7a', 0.18)} strokeWidth={4.5} strokeLinecap="round" strokeDasharray={`1 ${8 + i * 2}`} className="tip-grain" />)
            : <><path d={fall(h)} fill="none" stroke={blend(color, '#5a2f2a', 0.3)} strokeWidth={10} strokeLinecap="round" /><path d={fall(h)} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" /></>}
        </g></g>
        <g className="tip-move"><Body r={22} color={color} id={uid} /></g>
      </g>
    </svg>
  );
}
