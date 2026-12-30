import { ArtIcon, STAR_PATH } from '../../assets/art/art';

/** One star picture per scene and mode. As many points as the scene has stars, traced in order. */
export interface Constellation { id: string; art: string; pts: [number, number][]; /** which earlier point the line returns to at the end */ back: number }

export const SKY: Constellation[] = [
  { id: 'forest:day', art: 'mushroom', back: 0, pts: [[-36, 0], [0, -36], [36, 0], [14, 34], [-14, 34]] },
  { id: 'meadow:day', art: 'tulip', back: 1, pts: [[0, 42], [0, 8], [-26, -8], [-20, -36], [20, -36], [26, -8]] },
  { id: 'sky:day', art: 'cloud', back: 0, pts: [[-38, 18], [-36, -6], [-14, -26], [14, -24], [36, -6], [38, 18], [0, 24]] },
  { id: 'night:day', art: 'moon', back: 0, pts: [[4, -40], [-22, -28], [-36, 0], [-22, 28], [6, 40], [36, 22], [6, 14], [-6, -12]] },
  { id: 'kitchen:day', art: 'cupcake', back: 0, pts: [[0, -42], [20, -26], [34, -4], [25, 6], [17, 38], [0, 42], [-17, 38], [-25, 6], [-34, -4], [-20, -26]] },
  { id: 'forest:twilight', art: 'star', back: 0, pts: [[0, -40], [24, 34], [-38, -12], [38, -12], [-24, 34]] },
  { id: 'meadow:twilight', art: 'butterfly', back: 0, pts: [[-36, -28], [0, -4], [36, -28], [26, 28], [0, 8], [-26, 28]] },
  { id: 'sky:twilight', art: 'crown', back: 0, pts: [[-38, -20], [-28, 26], [28, 26], [38, -20], [16, 2], [0, -32], [-16, 2]] },
  { id: 'night:twilight', art: 'teacup', back: 0, pts: [[-32, -20], [22, -20], [40, -10], [36, 10], [18, 12], [12, 30], [-20, 30], [-30, 6]] },
  { id: 'kitchen:twilight', art: 'bunny', back: 0, pts: [[-28, 12], [-18, -10], [-20, -42], [-6, -38], [0, -14], [6, -38], [20, -42], [18, -10], [28, 12], [0, 34]] },
];

/** all lines, as pairs of point numbers */
export const linksOf = (c: Constellation) => [...c.pts.slice(1).map((_, i) => [i, i + 1]), [c.pts.length - 1, c.back]];

export function ConstellationIcon({ c, got, size = 120 }: { c: Constellation; got: boolean; size?: number }) {
  return (
    <svg viewBox="-54 -54 108 108" width={size} height={size} aria-hidden="true" className={`cst ${got ? 'got' : ''}`}>
      {got && <foreignObject x={-38} y={-38} width={76} height={76} opacity={0.42}><ArtIcon id={c.art} size={76} /></foreignObject>}
      {got && linksOf(c).map(([a, b], i) => <line key={i} x1={c.pts[a][0]} y1={c.pts[a][1]} x2={c.pts[b][0]} y2={c.pts[b][1]} stroke="#ffe9a8" strokeWidth={1.8} strokeLinecap="round" />)}
      {c.pts.map(([x, y], i) => <path key={i} d={STAR_PATH} transform={`translate(${x} ${y}) scale(${got ? 0.17 : 0.1})`} fill={got ? '#ffd34d' : '#b9acea'} />)}
    </svg>
  );
}
