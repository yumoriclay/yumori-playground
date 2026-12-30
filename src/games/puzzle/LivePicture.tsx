import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { Art } from '../../assets/art/art';
import GameHeader from '../../components/GameHeader';
import Yumori, { type Expression } from '../../components/Yumori';
import { saveSvgPhoto } from '../../services/photo';
import { buzz } from '../../services/buzz';
import { PICTURES, type Add, type Fx, type Item } from './pictures';
import { PSIZE, placeAt } from './PuzzleArt';
import type { PuzzleDef } from './puzzles';

/* how every kind of thing moves by itself */
const KIND: Record<string, string> = {};
const kinds: [string, string][] = [
  ['sway', 'treeRound treeSakura pine bush flower tulip daisy bluebell sunflower plantPot'],
  ['drift', 'cloud'],
  ['float', 'balloon'],
  ['flutter', 'butterfly bee bird'],
  ['swing', 'paperLantern garland fairyLights'],
  ['twinkle', 'star sparkle starRainbow starHeart'],
  ['glow', 'sun moon'],
  ['breathe', 'bunny frog duck bear kitty fox owl hedgehog starDeer yumoriMini teddy mushroom mushroomLav cupcake pudding strawberry dango onigiri peach lemonCandy teacup honey milk cookie parfait drinkStrawberry pancakeStack'],
];
for (const [k, list] of kinds) for (const a of list.split(' ')) KIND[a] = k;

const ANIMAL = new Set('bunny frog duck bear kitty fox owl hedgehog starDeer yumoriMini teddy bird'.split(' '));
const FACES: Expression[] = ['giggle', 'love', 'surprised', 'wink', 'laugh', 'sparkle'];

const v = (o: Record<string, string>) => o as CSSProperties;

function Effect({ fx }: { fx: Fx }) {
  const n = (count: number, draw: (i: number, r: number) => React.ReactElement) => Array.from({ length: count }, (_, i) => draw(i, ((i * 67) % 97) / 97));
  switch (fx) {
    case 'rain': return <g className="lp-fx">{n(16, (i, r) => <path key={i} className="lp-rain" style={v({ '--d': `${(i % 8) * 0.13}s` })} d={`M${6 + r * 150} 40 v9`} stroke="#8cc4ee" strokeWidth={3} strokeLinecap="round" />)}</g>;
    case 'petals': return <g className="lp-fx">{n(12, (i, r) => <ellipse key={i} className="lp-fall" style={v({ '--d': `${i * 0.22}s` })} cx={240 + r * 110} cy={150} rx={4.5} ry={3} fill={i % 2 ? '#ffb7cf' : '#ffd6e4'} />)}</g>;
    case 'confetti': return <g className="lp-fx">{n(18, (i, r) => <rect key={i} className="lp-fall long" style={v({ '--d': `${i * 0.09}s` })} x={r * 350} y={-8} width={7} height={5} rx={1.5} fill={['#ff8fb1', '#ffd34d', '#8fd9c4', '#b79bff'][i % 4]} />)}</g>;
    case 'hearts': return <g className="lp-fx">{n(9, (i, r) => <path key={i} className="lp-rise" style={v({ '--d': `${i * 0.28}s` })} transform={`translate(${60 + r * 240} 270)`} d="M0 6 C-10 -2 -6 -10 0 -5 C6 -10 10 -2 0 6Z" fill={i % 2 ? '#ff8fb1' : '#ffb7cf'} />)}</g>;
    case 'shooting': return <g className="lp-fx">{n(3, (i) => <path key={i} className="lp-shoot" style={v({ '--d': `${i * 1.1}s` })} d={`M${70 + i * 80} ${20 + i * 26} l-34 -14`} stroke="#fff3b8" strokeWidth={3.5} strokeLinecap="round" />)}</g>;
    case 'fireflies': return <g className="lp-fx">{n(14, (i, r) => <g key={i} transform={`translate(${14 + r * 330} ${150 + ((i * 53) % 190)})`}><g className="lp-firefly" style={v({ '--d': `${(i % 7) * -0.6}s` })}><circle r={8} fill="#fff3a0" fillOpacity={0.3} /><circle r={2.8} fill="#fff8c4" /></g></g>)}</g>;
    default: return (
      <g className="lp-fx">
        <defs><radialGradient id="lp-dim" gradientUnits="userSpaceOnUse" cx={44} cy={160} r={250}><stop offset="0" stopColor="#ffe9a8" stopOpacity={0.35} /><stop offset="0.35" stopColor="#5d4f9e" stopOpacity={0.3} /><stop offset="1" stopColor="#43397a" stopOpacity={0.62} /></radialGradient></defs>
        <rect className="lp-dim" width={PSIZE} height={PSIZE} fill="url(#lp-dim)" />
        {n(9, (i) => <circle key={i} className="lp-bulb" style={v({ '--d': `${i * -0.35}s` })} cx={196 + i * 13.5} cy={22 + Math.sin(i * 1.4) * 6} r={5} fill="#fff3a0" fillOpacity={0.75} />)}
      </g>
    );
  }
}

interface Props {
  id: PuzzleDef['id'];
  /** ring around a hidden surprise */
  point: number | null;
  onSecret: (i: number) => void;
  svgRef?: React.Ref<SVGSVGElement>;
}

/** The finished picture, alive: everything moves, everything answers a touch. */
function LivePicture({ id, point, onSecret, svgRef }: Props) {
  const { t, sfx, voice } = useApp();
  const calm = !!useReducedMotion();
  const pic = PICTURES[id];
  const [opened, setOpened] = useState<number[]>([]);
  const [face, setFace] = useState<Expression | null>(null);
  const last = useRef(0);

  useEffect(() => {
    if (!face) return;
    const h = window.setTimeout(() => setFace(null), 2600);
    return () => window.clearTimeout(h);
  }, [face]);

  const react = (el: Element, art: string) => {
    if (calm) return;
    const k = KIND[art];
    const f: Keyframe[] = k === 'sway' ? [{ transform: 'none' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'none' }]
      : k === 'twinkle' ? [{ transform: 'none' }, { transform: 'rotate(180deg) scale(1.5)' }, { transform: 'rotate(360deg)' }]
      : k === 'swing' ? [{ transform: 'none' }, { transform: 'rotate(12deg)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(5deg)' }, { transform: 'none' }]
      : k === 'flutter' || k === 'float' ? [{ transform: 'none' }, { transform: 'translate(12px,-34px) rotate(14deg)' }, { transform: 'translate(-10px,-22px) rotate(-10deg)' }, { transform: 'none' }]
      : ANIMAL.has(art) || art === 'yumori' ? [{ transform: 'none' }, { transform: 'scale(1.14,.84)', offset: 0.18 }, { transform: 'translateY(-24px) scale(.94,1.08)', offset: 0.48 }, { transform: 'scale(1.1,.9)', offset: 0.78 }, { transform: 'none' }]
      : [{ transform: 'none' }, { transform: 'scale(1.1,.88)' }, { transform: 'scale(.94,1.1)' }, { transform: 'none' }];
    el.animate(f, { duration: k === 'sway' || k === 'swing' ? 900 : 620, easing: 'ease-in-out' });
  };

  const tap = (el: Element, item: Item | Add, key: string) => {
    const now = performance.now();
    if (now - last.current < 120) return;
    last.current = now;
    const art = item.art ?? 'yumori';
    react(el, art);
    const i = pic.secrets.findIndex((s) => s.on === key);
    if (i >= 0 && !opened.includes(i)) {
      setOpened((o) => [...o, i]);
      if (pic.secrets[i].mood) setFace(pic.secrets[i].mood!);
      buzz(25);
      onSecret(i);
      return;
    }
    buzz(8);
    if (art === 'yumori') {
      setFace(FACES[Math.floor(Math.random() * FACES.length)]);
      voice('happy');
    } else if (KIND[art] === 'twinkle') sfx('twinkle');
    else if (KIND[art] === 'sway') sfx('rustle');
    else sfx(ANIMAL.has(art) ? 'boing' : 'pop', { pitch: 0.92 + Math.random() * 0.25 });
  };

  const adds = opened.flatMap((i) => (pic.secrets[i].add ?? []).map((a, k) => ({ a, key: `s${i}-${k}`, d: k, before: a.before ?? (a.from === 'peek' ? pic.secrets[i].on : undefined) })));
  const drawAdd = ({ a, key, d }: (typeof adds)[number]) => (
    <g key={key} transform={placeAt({ ...a, k: key })}>
      <g className={`lp-in ${a.from}`} style={v({ '--d': `${d * 0.16}s` })}>
        <g className="lp-tap" onPointerDown={(e) => tap(e.currentTarget, a, key)}>
          <g className={`lp-${KIND[a.art] ?? 'still'}`} style={v({ '--w': `${-d * 0.7}s` })}><Art id={a.art} /></g>
        </g>
      </g>
    </g>
  );

  const target = point === null ? undefined : pic.items.find((p) => p.k === pic.secrets[point].on);
  const spot = target && (target.node ? { x: 100, y: 78 } : target.yumori ? { x: target.x + 100 * (target.s ?? 1), y: target.y + 110 * (target.s ?? 1) } : { x: target.x, y: target.y });

  return (
    <svg ref={svgRef} viewBox={`0 0 ${PSIZE} ${PSIZE}`} className="lp-svg" role="img" aria-label={t.puzzle.pictures[id]}>
      {pic.bg()}
      {pic.items.map((p, i) => (
        <Fragment key={p.k}>
          {adds.filter((x) => x.before === p.k).map(drawAdd)}
          <g transform={placeAt(p)} opacity={p.o ?? 1}>
            <g className={`lp-tap ${p.node ? 'flat' : ''}`} data-k={p.k} onPointerDown={(e) => { if (!p.node || pic.secrets.some((s) => s.on === p.k)) tap(e.currentTarget, p, p.k); }}>
              {!p.node && !p.yumori && <circle r={24 / (p.s ?? 1)} fill="#fff" fillOpacity={0} />}
              {p.node ? p.node() : p.yumori ? (
                <Yumori expression={face ?? p.yumori} size={200} alive={!calm} />
              ) : (
                <g className={`lp-${KIND[p.art!] ?? 'still'}`} style={v({ '--w': `${-(i * 0.83) % 5}s` })}><Art id={p.art!} /></g>
              )}
            </g>
          </g>
        </Fragment>
      ))}
      {pic.ripples && <g transform={`translate(${pic.ripples[0]} ${pic.ripples[1]})`} className="lp-fx">{[0, 1].map((i) => <ellipse key={i} className="lp-ripple" style={v({ '--d': `${i * 1.5}s` })} rx={34} ry={11} fill="none" stroke="#fff" strokeWidth={2} opacity={0} />)}</g>}
      {pic.steam?.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`} className="lp-fx">{[-5, 5].map((dx, k) => <path key={k} className="lp-steam" style={v({ '--d': `${k * 1.1 + i * 0.5}s` })} d={`M${dx} 0 q-4 -6 0 -11 q4 -5 0 -11`} fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" opacity={0} />)}</g>)}
      {adds.filter((x) => !x.before).map(drawAdd)}
      {opened.map((i) => pic.secrets[i].fx && <Effect key={`fx${i}`} fx={pic.secrets[i].fx!} />)}
      {spot && <circle className="lp-point" cx={spot.x} cy={Math.max(26, spot.y)} r={34} fill="none" stroke="#ffd34d" strokeWidth={5} strokeDasharray="8 8" pointerEvents="none" />}
    </svg>
  );
}

/** Living picture with its surprise counter, riddles and photo button. */
export function LiveScene({ id, action }: { id: PuzzleDef['id']; action: { label: string; onClick: () => void } }) {
  const { t, sfx, progress, update, claimReward, pushToast } = useApp();
  const T = t.puzzle.live;
  const found = progress.puzzle.secrets?.[id] ?? [];
  const next = [0, 1, 2].find((i) => !found.includes(i)) ?? null;
  const [say, setSay] = useState<{ k: number; text: string }>({ k: 0, text: found.length === 3 ? T.allDone : T.intro });
  const [hint, setHint] = useState<{ i: number; step: number } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [saving, setSaving] = useState(false);

  const onSecret = (i: number) => {
    setHint(null);
    setSay({ k: Date.now(), text: T.secrets[id][i].found });
    sfx('found');
    if (found.includes(i)) return;
    const all = found.length === 2;
    update((p) => {
      const mine = p.puzzle.secrets?.[id] ?? [];
      return mine.includes(i) ? p : { ...p, puzzle: { ...p.puzzle, secrets: { ...p.puzzle.secrets, [id]: [...mine, i] } } };
    });
    if (all) {
      window.setTimeout(() => sfx('tada'), 500);
      if (claimReward(`puzzleSecret:${id}`, 2)) pushToast({ kind: 'stars', text: T.allReward, art: 'puzzlePiece' });
    }
  };

  const askHint = () => {
    if (next === null) return;
    sfx('hint');
    // first the riddle, then a ring around the place
    const step = hint?.i === next ? 2 : 1;
    setHint({ i: next, step });
    setSay({ k: Date.now(), text: T.secrets[id][next].hint });
  };

  const photo = async () => {
    if (!svg.current || saving) return;
    setSaving(true);
    sfx('confirm');
    const copy = svg.current.cloneNode(true) as SVGSVGElement;
    // passing effects would freeze in odd places
    copy.querySelectorAll('.lp-point, .lp-rise, .lp-rain, .lp-fall, .lp-shoot').forEach((e) => e.remove());
    try { await saveSvgPhoto(copy, { w: PSIZE, h: PSIZE, name: t.puzzle.pictures[id], fallback: `yumori-${id}` }); }
    catch { pushToast({ kind: 'info', text: T.photoFail }); }
    setSaving(false);
  };

  return (
    <div className="lp-scene">
      <motion.div className="lp-frame" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
        <LivePicture id={id} point={hint?.step === 2 ? hint.i : null} onSecret={onSecret} svgRef={svg} />
      </motion.div>
      <div className="lp-panel">
        <div className="lp-dots" aria-label={T.count(found.length)}>
          {[0, 1, 2].map((i) => <span key={i} className={i < found.length ? 'on' : ''}>★</span>)}
          <b>{T.count(found.length)}</b>
        </div>
        <AnimatePresence mode="wait">
          <motion.p key={say.k} className="lp-say" role="status" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>{say.text}</motion.p>
        </AnimatePresence>
        <div className="lp-buttons">
          {next !== null && <button className="btn btn-soft btn-small" onClick={askHint}>💡 {hint?.i === next ? T.showMe : T.hint}</button>}
          <button className="btn btn-soft btn-small" onClick={photo} disabled={saving}>📷 {T.photo}</button>
        </div>
        <button className="btn btn-primary" onClick={() => { sfx('tap'); action.onClick(); }}>{action.label}</button>
      </div>
    </div>
  );
}

/** opened from the gallery */
export default function LiveViewer({ id, onBack, onPlay }: { id: PuzzleDef['id']; onBack: () => void; onPlay: () => void }) {
  const { t } = useApp();
  return (
    <div className="game-screen puzzle-game">
      <GameHeader title={t.puzzle.pictures[id]} onBack={onBack} />
      <LiveScene id={id} action={{ label: t.puzzle.live.play, onClick: onPlay }} />
    </div>
  );
}
