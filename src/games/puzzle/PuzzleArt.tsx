import type { ReactElement } from 'react';
import { Art } from '../../assets/art/art';
import Yumori from '../../components/Yumori';
import type { PuzzleDef } from './puzzles';
import { PICTURES, type Item } from './pictures';

export const PSIZE = 360;

/** where a layer sits (SVG attribute, so saved photos keep it) */
export const placeAt = (p: Item) => `translate(${p.x} ${p.y}) rotate(${p.rot ?? 0}) scale(${(p.flip ? -1 : 1) * (p.s ?? 1)} ${p.s ?? 1})`;

/** the still picture that is cut into pieces */
export function PuzzlePicture({ id }: { id: PuzzleDef['id'] }): ReactElement {
  const pic = PICTURES[id];
  return (
    <g>
      {pic.bg()}
      {pic.items.map((p) => (
        <g key={p.k} transform={placeAt(p)} opacity={p.o ?? 1}>
          {p.node ? p.node() : p.yumori ? <Yumori expression={p.yumori} size={200} alive={false} /> : <Art id={p.art!} />}
        </g>
      ))}
    </g>
  );
}
