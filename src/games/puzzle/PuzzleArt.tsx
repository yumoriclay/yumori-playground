import type { ReactElement } from 'react';
import { Art } from '../../assets/art/art';
import { Place, SCENES } from '../stars/scenes';
import Yumori from '../../components/Yumori';
import type { PuzzleDef } from './puzzles';

/**
 * Square 360×360 puzzle pictures. Five reuse the illustrated scenes of
 * "Find the Little Stars" (without the hidden stars); the portrait is a new
 * composition of the original Yumori artwork.
 */
export const PSIZE = 360;

function Portrait() {
  return (
    <g>
      <defs>
        <radialGradient id="pz-portrait-bg" cx="0.5" cy="0.45" r="0.7">
          <stop offset="0" stopColor="#fff8ef" />
          <stop offset="0.6" stopColor="#ffe0ec" />
          <stop offset="1" stopColor="#e7dcff" />
        </radialGradient>
      </defs>
      <rect width={360} height={360} fill="url(#pz-portrait-bg)" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <g key={i} transform={`translate(${180 + Math.cos(a) * 150} ${180 + Math.sin(a) * 150}) scale(0.42) rotate(${i * 30})`}>
            <Art id={['flower', 'tulip', 'daisy', 'sparkle'][i % 4]} />
          </g>
        );
      })}
      <g transform="translate(20 300) scale(0.8)"><Art id="mushroom" /></g>
      <g transform="translate(330 60) scale(0.6)"><Art id="star" /></g>
      <g transform="translate(40 50) scale(0.55)"><Art id="butterfly" /></g>
      <g transform="translate(78 70) scale(1.02)">
        <Yumori expression="happy" size={200} alive={false} />
      </g>
    </g>
  );
}

export function PuzzlePicture({ id }: { id: PuzzleDef['id'] }): ReactElement {
  if (id === 'portrait') return <Portrait />;
  const s = SCENES.find((x) => x.id === id)!;
  // scenes are 360×480: keep the middle square
  return (
    <g transform="translate(0 -70)">
      {s.bg()}
      {s.back.map((p, i) => <Place key={`b${i}`} p={p} />)}
      {s.front.map((p, i) => <Place key={`f${i}`} p={p} />)}
    </g>
  );
}
