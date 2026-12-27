import { memo, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { animate, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ConfirmModal } from '../../components/Modal';
import { Art, ArtIcon } from '../../assets/art/art';
import { IconBulb } from '../../components/Icons';
import { Backdrop } from './Backdrop';
import { HidingSpot, HUES } from './CaseArt';
import { ACT, CASE_HINTS, caseRating, makeCase, type Clue, type Spot } from './caseData';
import type { SeekLocation } from './seekData';

type Phase = 'search' | 'hide' | 'guess' | 'won';
const SOUND = { house: 'open', cabinet: 'open', drawer: 'slide', chest: 'open', gift: 'pop', bush: 'rustle', curtain: 'rustle', stone: 'slide', cushion: 'rustle', cloud: 'whoosh', pot: 'pickup', basket: 'pickup', cloche: 'bell', umbrella: 'rustle', tree: 'rustle', jar: 'rustle' } as const;
/** harmless little surprises in spots without a clue */
const SURPRISE = ['butterfly', 'snail', 'ribbon', 'mushroom', 'cookie', 'flower'];

interface SpotProps {
  spot: Spot; name: string; open: boolean; inside: string | null; live: boolean; tell: boolean; picked: boolean; crossed: boolean; calm: boolean;
  onOpen: (id: number) => void; onTap: (id: number) => void;
}

/** A spot follows the finger; past half-way it opens by itself, otherwise it closes again. */
const SpotView = memo(function SpotView({ spot, name, open, inside, live, tell, picked, crossed, calm, onOpen, onTap }: SpotProps) {
  const [p, setP] = useState(0);
  const [dir, setDir] = useState(spot.x > 180 ? -1 : 1);
  const [sway, setSway] = useState(0);
  const now = useRef(0);
  const drag = useRef<null | { x: number; y: number; lx: number; k: number; from: number; far: number; run: number }>(null);
  const anim = useRef<{ stop: () => void } | null>(null);
  const act = ACT[spot.kind];
  const set = (v: number) => { now.current = v; setP(v); };
  const go = (to: number) => {
    anim.current?.stop();
    if (calm) { set(to); setSway(0); return; }
    anim.current = animate(now.current, to, { type: 'spring', stiffness: 260, damping: to ? 17 : 26, onUpdate: (v) => set(Math.max(0, Math.min(1.12, v))) });
    setSway(0);
  };
  useEffect(() => { go(open ? 1 : 0); return () => anim.current?.stop(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const down = (e: PointerEvent<SVGGElement>) => {
    if (drag.current || (e.pointerType === 'mouse' && e.button)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const k = 1 / (e.currentTarget.ownerSVGElement?.getScreenCTM()?.a || 1);
    drag.current = { x: e.clientX, y: e.clientY, lx: e.clientX, k, from: now.current, far: 0, run: 0 };
    if (live && !open) anim.current?.stop();
  };
  const move = (e: PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    const dx = (e.clientX - g.x) * g.k, dy = (e.clientY - g.y) * g.k;
    g.far = Math.max(g.far, Math.hypot(dx, dy));
    if (!live || open || g.far < 6) return;
    if (act === 'shake') {
      const step = (e.clientX - g.lx) * g.k;
      g.lx = e.clientX;
      g.run += Math.abs(step);
      setSway(Math.max(-11, Math.min(11, dx * 0.5)));
      // a thing falls out only at the end; the shaking itself shows how close it is
      if (g.from + g.run / 190 >= 1) onOpen(spot.id);
      return;
    }
    if (act === 'slide' && Math.abs(dx) > 4) setDir(Math.sign(dx));
    set(Math.min(1, (act === 'slide' ? Math.abs(dx) : Math.hypot(dx, dy)) / 52));
  };
  const up = (cancel: boolean) => {
    const g = drag.current;
    drag.current = null;
    if (!g) return;
    if (!cancel && g.far < 8) { onTap(spot.id); if (!open) go(0); return; }
    if (open || !live) return;
    if (!cancel && act !== 'shake' && now.current > 0.45) onOpen(spot.id);
    else go(0);
  };
  const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(spot.id); } };
  return (
    <g transform={`translate(${spot.x} ${spot.y})`} data-spot={spot.id} data-open={open || undefined} className="case-spot" role="button" tabIndex={0} aria-label={name} aria-pressed={picked}
      onPointerDown={down} onPointerMove={move} onPointerUp={() => up(false)} onPointerCancel={() => up(true)} onKeyDown={key}>
      <ellipse cy={42} rx={40} ry={6} fill="#6b4a5a" opacity={0.13} />
      {picked && <circle r={53} className="case-pick" />}
      <g className={tell ? 'case-tell' : undefined} opacity={crossed && !open ? 0.45 : 1}>
        <g transform={`rotate(${sway})`} style={{ transformOrigin: '0 40px' }}>
          <HidingSpot kind={spot.kind} hue={spot.hue} p={p} dir={dir} inside={inside && <g transform="scale(.4)"><Art id={inside} /></g>} />
        </g>
      </g>
      {tell && <g className="case-glint" fill="#fff6b0" stroke="#f3c24f" strokeWidth={1}><path d="M30 -38 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z" /></g>}
      {crossed && <path d="M-20 -20 L20 20 M20 -20 L-20 20" className="case-x" />}
      <circle r={48} fill="transparent" />
    </g>
  );
});

export default function CaseRound({ loc, onExit, onNext }: { loc: SeekLocation; onExit: () => void; onNext: () => void }) {
  const { t, sfx, voice, update, awardStars, track, progress } = useApp();
  const T = t.seek.case;
  const calm = !!useReducedMotion();
  const [solvedBefore] = useState(() => progress.seek.cases?.[loc.id] ?? 0);
  const [c] = useState(() => makeCase(loc, solvedBefore));
  const [phase, setPhase] = useState<Phase>('search');
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const [got, setGot] = useState<Set<number>>(() => new Set());
  const [crossed, setCrossed] = useState<Set<number>>(() => new Set());
  const [pick, setPick] = useState<number | null>(null);
  const [tell, setTell] = useState<number | null>(null);
  const [wrong, setWrong] = useState(0);
  const [hints, setHints] = useState(0);
  const [says, setSays] = useState(T.start);
  const [won, setWon] = useState<null | { stars: number; earned: number }>(null);
  const [leave, setLeave] = useState(false);
  const paid = useRef(false);
  const n = c.clues.length;

  const clueAt = useMemo(() => new Map(c.clues.map((x, i) => [x.at, i])), [c]);
  const surprise = useMemo(() => {
    // never the same picture as a lost thing or a landmark
    const pool = SURPRISE.filter((a) => !c.clues.some((x) => x.item === a) && !c.marks.some((m) => m.art === a));
    return new Map(c.spots.map((s) => [s.id, pool.length && Math.random() < 0.65 ? pool[Math.floor(Math.random() * pool.length)] : null]));
  }, [c]);
  const nameOf = (s: Spot) => T.name(T.kinds[s.kind], T.hues[s.hue]);
  const say = (q: Clue) => {
    switch (q.t) {
      case 'act': return T.act[q.act];
      case 'mat': return T.mat[q.mat];
      case 'hue': return T.hue(T.hues[q.hue]);
      case 'side': return q.left ? T.left : T.right;
      case 'row': return q.top ? T.top : T.bottom;
      case 'near': return T.near;
      case 'not': return T.not(nameOf(q.spot));
    }
  };

  // now and then, a spot that still holds a clue gives itself away
  useEffect(() => {
    if (phase !== 'search') return;
    const id = window.setInterval(() => {
      const left = c.clues.filter((x) => !open.has(x.at));
      if (!left.length || document.hidden) return;
      setTell(left[Math.floor(Math.random() * left.length)].at);
      window.setTimeout(() => setTell(null), 1300);
    }, 6500);
    return () => window.clearInterval(id);
  }, [phase, open, c]);

  // every clue found: Yumori hides again and the deduction starts
  useEffect(() => {
    if (phase !== 'search' || got.size < n) return;
    const a = window.setTimeout(() => { setPhase('hide'); setOpen(new Set()); setTell(null); setSays(T.hiding); voice('laugh'); sfx('whoosh'); }, 1300);
    return () => window.clearTimeout(a);
  }, [got, n, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (phase !== 'hide') return;
    const b = window.setTimeout(() => { setPhase('guess'); setSays(c.liar ? T.guessLiar : T.guess); sfx('order'); }, 2200);
    return () => window.clearTimeout(b);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const reveal = (id: number) => {
    if (phase !== 'search' || open.has(id)) return;
    const s = c.spots[id];
    sfx(SOUND[s.kind]);
    setOpen((o) => new Set(o).add(id));
    const k = clueAt.get(id);
    if (k !== undefined) { setSays(T.gotItem); window.setTimeout(() => sfx('sparkle'), 180); } else setSays(surprise.get(id) ? T.surprise[id % T.surprise.length] : T.empty[id % T.empty.length]);
  };
  const collect = (id: number) => {
    const k = clueAt.get(id);
    if (k === undefined || got.has(k)) return;
    sfx('found');
    setGot((g) => new Set(g).add(k));
    setSays(got.size + 1 === n ? T.allClues : T.newClue(n - got.size - 1));
  };
  const tap = (id: number) => {
    if (phase === 'search') { if (open.has(id)) collect(id); else reveal(id); return; }
    if (phase !== 'guess' || open.has(id)) return;
    sfx('select');
    setPick((x) => (x === id ? null : id));
  };
  const cross = () => {
    if (pick === null) return;
    sfx('switch');
    setCrossed((x) => { const y = new Set(x); if (!y.delete(pick)) y.add(pick); return y; });
  };
  const peek = () => {
    if (pick === null || phase !== 'guess') return;
    const s = c.spots[pick];
    sfx(SOUND[s.kind]);
    setOpen((o) => new Set(o).add(s.id));
    setPick(null);
    if (s.id !== c.answer) {
      setWrong((w) => w + 1);
      setCrossed((x) => new Set(x).add(s.id));
      setSays(T.notHere[wrong % T.notHere.length]);
      window.setTimeout(() => { sfx('miss'); voice('laugh'); }, 260);
      return;
    }
    setPhase('won');
    setSays(T.foundYou);
    window.setTimeout(() => { sfx('special'); voice('surprise'); }, 260);
    if (paid.current) return;
    paid.current = true;
    const stars = caseRating(wrong, hints);
    const earned = stars + (solvedBefore ? 0 : 2);
    update((p) => ({ ...p, seek: {
      ...p.seek,
      cases: { ...p.seek.cases, [loc.id]: (p.seek.cases?.[loc.id] ?? 0) + 1 },
      sharp: (p.seek.sharp ?? 0) + (wrong + hints === 0 ? 1 : 0),
      yumoriFound: p.seek.yumoriFound + 1,
      found: [...new Set([...p.seek.found, ...c.clues.map((x) => x.item)])],
    } }));
    awardStars(earned);
    track('hidden', n + 1);
    window.setTimeout(() => setWon({ stars, earned }), 1900);
  };
  const hint = () => {
    if (hints >= CASE_HINTS || (phase !== 'search' && phase !== 'guess')) return;
    if (phase === 'search') {
      const left = c.clues.filter((x) => !open.has(x.at));
      if (!left.length) return;
      const at = left[0].at;
      setTell(at);
      setSays(T.hintAt(nameOf(c.spots[at])));
    } else {
      const no = c.spots.filter((s) => s.id !== c.answer && !crossed.has(s.id)).slice(0, 3);
      if (!no.length) return;
      setCrossed((x) => new Set([...x, ...no.map((s) => s.id)]));
      if (pick !== null && no.some((s) => s.id === pick)) setPick(null);
      setSays(T.hintCross(no.length));
    }
    sfx('hint');
    setHints((h) => h + 1);
  };
  // stable callbacks keep the untouched spots from redrawing while one is dragged
  const api = useRef({ reveal, tap });
  api.current = { reveal, tap };
  const onOpen = useRef((id: number) => api.current.reveal(id)).current;
  const onTap = useRef((id: number) => api.current.tap(id)).current;

  const p = pick === null ? null : c.spots[pick];
  const idx = progress.seek.cases?.[loc.id] ?? 0;
  return (
    <div className="game-screen seek-game">
      <GameHeader title={T.title} onBack={() => (phase === 'won' ? onExit() : setLeave(true))}>
        <span className="stat"><small>{T.caseNo}</small><b>{solvedBefore + 1}</b></span>
        <span className="stat"><small>{T.clues}</small><b>{got.size}/{n}</b></span>
        <button className="btn btn-soft btn-small hint-btn" onClick={hint} disabled={hints >= CASE_HINTS || phase === 'hide' || phase === 'won'} aria-label={t.stars.hint}>
          <IconBulb size={16} /> {CASE_HINTS - hints}
        </button>
      </GameHeader>

      <div className={`seek-scene case-scene ${c.liar ? 'four' : ''}`}>
        <svg viewBox="0 0 360 480">
          <Backdrop loc={loc} />
          {(loc.id === 'village' || loc.id === 'garden') && <g fill="none" stroke={loc.id === 'village' ? '#93d3b2' : '#7fcaa0'} strokeWidth={2.6} strokeLinecap="round">{[[118, 262], [238, 268], [28, 300], [330, 330], [180, 372], [118, 402], [240, 452], [20, 372], [338, 374], [118, 468]].map(([x, y], i) => <path key={i} d={`M${x - 6} ${y - 7} q2 5 4 7 M${x} ${y - 11} V${y} M${x + 6} ${y - 7} q-2 5 -4 7`} />)}</g>}
          {c.marks.map((m) => <g key={m.art} transform={`translate(${m.x} ${m.y}) scale(.7)`} data-mark={m.art}><Art id={m.art} /></g>)}
          {c.spots.map((s) => {
            const k = clueAt.get(s.id);
            const inside = phase === 'guess' || phase === 'won' ? (s.id === c.answer ? 'yumoriMini' : surprise.get(s.id) ?? null) : k !== undefined ? (got.has(k) ? null : c.clues[k].item) : surprise.get(s.id) ?? null;
            return <SpotView key={s.id} spot={s} name={nameOf(s)} open={open.has(s.id)} inside={inside} live={phase === 'search'} tell={tell === s.id} picked={pick === s.id} crossed={crossed.has(s.id)} calm={calm} onOpen={onOpen} onTap={onTap} />;
          })}
          {phase === 'won' && <g transform={`translate(${c.spots[c.answer].x} ${c.spots[c.answer].y})`} pointerEvents="none"><g className="case-jump"><circle r={50} fill="#fff6b0" opacity={0.75} /><Art id="yumoriMini" /></g></g>}
        </svg>
        {phase === 'hide' && <div className="case-dark" aria-hidden="true"><ArtIcon id="yumoriMini" size={96} /><b>{T.hihi}</b></div>}
      </div>

      <div className="case-bar" aria-live="polite">
        {p ? (
          <>
            <span className="case-what"><i style={{ background: HUES[p.hue][0] }} /><span><b>{nameOf(p)}</b><small>{T.how[ACT[p.kind]]}</small></span></span>
            <button className="btn btn-soft btn-small" onClick={cross}>{crossed.has(p.id) ? T.uncross : T.cross}</button>
            <button className="btn btn-primary btn-small" onClick={peek}>{T.peek}</button>
          </>
        ) : <p>{says}</p>}
      </div>

      <ul className="case-notes">
        {c.clues.map((x, i) => {
          const has = got.has(i);
          return (
            <li key={i} className={has ? 'got' : ''} data-clue={i}>
              <span className="case-who"><ArtIcon id={has ? x.who : x.item} size={30} /></span>
              <span>{has ? <><small>{T.who[x.who]}: </small><b>“{say(x.clue)}”</b></> : <small>{T.missing}</small>}</span>
              {has && x.clue.t === 'near' && <ArtIcon id={x.clue.mark.art} size={34} />}
            </li>
          );
        })}
      </ul>
      {c.liar && <p className="case-liar">{T.liar}</p>}

      <WinScreen
        open={!!won}
        title={T.winTitle}
        body={wrong + hints === 0 ? T.winSharp : T.winBody(wrong)}
        stars={won?.stars}
        earned={won?.earned}
        expression="giggle"
        primary={{ label: T.next(idx + 1), onClick: onNext }}
        secondary={{ label: t.common.menu, onClick: onExit }}
      />
      <ConfirmModal open={leave} title={t.common.leaveTitle} body={t.common.leaveBody} confirmLabel={t.common.leave} cancelLabel={t.common.stay} onCancel={() => setLeave(false)} onConfirm={onExit} />
    </div>
  );
}
