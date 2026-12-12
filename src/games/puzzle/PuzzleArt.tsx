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

const P = ({ a, x, y, s = 1, flip = false }: { a: string; x: number; y: number; s?: number; flip?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}><Art id={a} /></g>
);

function Cafe() {
  return (
    <g>
      <rect width={360} height={360} fill="#fff1e2" />
      {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 40} y={0} width={20} height={170} fill="#ffe0ec" opacity={0.7} />)}
      <rect y={170} width={360} height={190} fill="#f3c98b" />
      {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M0 ${190 + i * 26} H360`} stroke="#e9b26b" strokeWidth={2} opacity={0.5} />)}
      <rect x={40} y={34} width={120} height={90} rx={14} fill="#cfe8ff" stroke="#fff" strokeWidth={8} />
      <P a="cloud" x={100} y={74} s={0.6} />
      <P a="garland" x={260} y={40} s={1.3} />
      <P a="shelf" x={260} y={120} s={1.1} />
      <P a="teacup" x={232} y={100} s={0.35} />
      <P a="honey" x={286} y={100} s={0.35} />
      <rect x={20} y={200} width={320} height={26} rx={10} fill="#e9a6a6" />
      <rect x={30} y={226} width={300} height={70} fill="#ffd6e4" />
      <P a="parfait" x={80} y={180} s={0.7} />
      <P a="cupcake" x={150} y={186} s={0.55} />
      <P a="drinkStrawberry" x={210} y={184} s={0.6} />
      <P a="pancakeStack" x={285} y={186} s={0.62} />
      <P a="kitty" x={70} y={320} s={0.7} />
      <P a="bunny" x={290} y={320} s={0.7} flip />
      <g transform="translate(130 222) scale(0.5)"><Yumori expression="happy" size={200} alive={false} /></g>
    </g>
  );
}

function Room() {
  return (
    <g>
      <rect width={360} height={360} fill="#f6ecff" />
      {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 61) % 360} cy={20 + ((i * 37) % 200)} r={3} fill="#e7dcff" />)}
      <rect y={230} width={360} height={130} fill="#ffe3c8" />
      <P a="window" x={90} y={90} s={1.1} />
      <P a="frame" x={240} y={70} s={0.8} />
      <P a="fairyLights" x={250} y={22} s={1.2} />
      <P a="bookshelf" x={312} y={170} s={1.1} />
      <P a="rugRound" x={170} y={300} s={1.7} />
      <P a="sofa" x={150} y={225} s={1.25} />
      <P a="floorLamp" x={40} y={200} s={1} />
      <P a="plantPot" x={300} y={290} s={0.8} />
      <P a="teddy" x={220} y={214} s={0.5} />
      <P a="toyBox" x={60} y={310} s={0.7} />
      <g transform="translate(115 230) scale(0.45)"><Yumori expression="cozy" size={200} alive={false} /></g>
    </g>
  );
}

function Friends() {
  return (
    <g>
      <defs>
        <linearGradient id="pz-friends-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfe8ff" />
          <stop offset="1" stopColor="#fff3e0" />
        </linearGradient>
      </defs>
      <rect width={360} height={360} fill="url(#pz-friends-sky)" />
      <P a="rainbow" x={180} y={110} s={2.6} />
      <P a="sun" x={50} y={50} s={0.7} />
      <P a="cloud" x={300} y={50} s={0.8} />
      <path d="M0 230 C 90 200 270 200 360 230 L360 360 L0 360Z" fill="#c4f0dc" />
      <path d="M0 290 C 120 270 240 300 360 280 L360 360 L0 360Z" fill="#a9e6c3" />
      <P a="balloon" x={300} y={150} s={0.8} />
      <P a="bunny" x={60} y={250} s={0.9} />
      <P a="frog" x={300} y={270} s={0.85} />
      <P a="duck" x={90} y={320} s={0.75} />
      <P a="bear" x={270} y={330} s={0.75} flip />
      <P a="flower" x={30} y={330} s={0.5} />
      <P a="tulip" x={340} y={330} s={0.5} />
      <P a="butterfly" x={120} y={170} s={0.5} />
      <g transform="translate(110 150) scale(0.7)"><Yumori expression="giggle" size={200} alive={false} /></g>
    </g>
  );
}

export function PuzzlePicture({ id }: { id: PuzzleDef['id'] }): ReactElement {
  if (id === 'portrait') return <Portrait />;
  if (id === 'cafe') return <Cafe />;
  if (id === 'room') return <Room />;
  if (id === 'friends') return <Friends />;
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
