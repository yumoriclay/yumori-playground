import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ConfirmModal } from '../../components/Modal';
import Yumori, { type Expression } from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { IconRefresh } from '../../components/Icons';
import { BackThumb } from './CardStudio';
import { CardBack, backOf } from './backs';
import { deckById } from './logic';
import { FRIENDS, STAGES, advStars, chapterOf, makeStage, pickGust, sizeOf, swap, thaw, type Stage } from './advLogic';

const Ice = () => (
  <svg className="adv-ice" viewBox="0 0 60 80" preserveAspectRatio="none" aria-hidden="true">
    <rect x={1} y={1} width={58} height={78} rx={9} fill="#cdeeff" fillOpacity={0.82} stroke="#fff" strokeWidth={3} />
    <path d="M8 26 L26 8 M8 42 L42 8" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.85} />
    <path d="M30 80 L34 60 L24 48 L36 38 M34 60 L48 54 M60 34 L50 30" stroke="#8cc9ee" strokeWidth={2} fill="none" strokeLinecap="round" />
    <path d="M6 0 l4 11 4 -11 M22 0 l3 8 3 -8 M42 0 l4 13 4 -13" fill="#fff" />
  </svg>
);

export default function AdvBoard({ stage, onExit, onRestart, onNext }: { stage: Stage; onExit: () => void; onRestart: () => void; onNext: () => void }) {
  const { t, sfx, voice, update, awardStars, claimReward, track, progress } = useApp();
  const T = t.memory.adv;
  const size = sizeOf(stage);
  const deck = deckById(progress.memory.deck);
  const [cards, setCards] = useState(() => makeStage(stage, deck.cards));
  const [open, setOpen] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [bad, setBad] = useState<number[]>([]);
  const [gust, setGust] = useState<number[]>([]);
  const [wet, setWet] = useState<number[]>([]);
  const [nudge, setNudge] = useState<number | null>(null);
  const [mood, setMood] = useState<Expression>('happy');
  const [says, setSays] = useState<string>(T.go);
  const [won, setWon] = useState<null | { stars: number; earned: number; prize: boolean }>(null);
  const [leave, setLeave] = useState(false);
  const [ready, setReady] = useState(false);
  const lock = useRef(false);
  const paid = useRef(false);
  const streak = useRef(0);
  const timers = useRef<number[]>([]);
  const later = useCallback((f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); }, []);
  useEffect(() => { const list = timers; const id = window.setTimeout(() => setReady(true), 900); return () => { window.clearTimeout(id); list.current.forEach(window.clearTimeout); }; }, []);

  const left = cards.filter((c) => !c.matched).length / size;
  const until = stage.gust ? stage.gust - (moves % stage.gust) : 0;
  const tell = (m: Expression, s: string) => { setMood(m); setSays(s); };

  const finish = (m: number) => {
    if (paid.current) return;
    paid.current = true;
    const stars = advStars(stage, m);
    const prize = stage.n % 5 === 0 && !progress.memory.adv?.[stage.n];
    const first = claimReward(`memoryAdv:${stage.n}`, 2);
    update((p) => ({ ...p, memory: { ...p.memory, wins: p.memory.wins + 1, adv: { ...p.memory.adv, [stage.n]: Math.max(stars, p.memory.adv?.[stage.n] ?? 0) } } }));
    awardStars(stars);
    track('memory');
    tell('sparkle', T.done);
    later(() => { if (prize) sfx('unlock'); setWon({ stars, earned: stars + (first ? 2 : 0), prize }); }, 750);
  };

  /** the wind may blow after a move, once the cards have settled */
  const settle = (list: typeof cards, m: number) => {
    const pair = stage.gust && m % stage.gust === 0 ? pickGust(list) : null;
    if (!pair) { lock.current = false; return; }
    const keys = pair.map((i) => list[i].key);
    setGust(keys);
    sfx('whoosh');
    tell('surprised', T.gustNow);
    later(() => { sfx('slide'); setCards(swap(list, pair)); }, 650);
    later(() => { setGust([]); lock.current = false; tell('wink', T.gustDone); }, 1750);
  };

  const flip = (i: number) => {
    const c = cards[i];
    if (lock.current || !ready || won || c.matched || open.includes(c.key)) return;
    if (c.ice) { sfx('miss'); setNudge(c.key); later(() => setNudge(null), 420); tell('surprised', T.frozen); return; }
    sfx('flip');
    const now = [...open, c.key];
    setOpen(now);
    const first = cards.find((x) => x.key === now[0])!;
    const same = c.set === first.set;
    if (same && now.length < size) { if (now.length > 1) { sfx('sparkle'); tell('happy', T.oneMore); } return; }
    const m = moves + 1;
    setMoves(m);
    lock.current = true;
    if (!same) {
      streak.current = 0;
      later(() => { sfx('miss'); setBad(now); tell('surprised', T.miss[m % T.miss.length]); }, 520);
      later(() => { setOpen([]); setBad([]); settle(cards, m); }, 1100);
      return;
    }
    later(() => {
      streak.current += 1;
      const hit = cards.flatMap((x, k) => (now.includes(x.key) ? [k] : []));
      const res = thaw(cards.map((x, k) => (hit.includes(k) ? { ...x, matched: true } : x)), hit, stage.cols);
      sfx('match');
      if (streak.current >= 2) later(() => sfx('combo'), 160);
      setOpen([]);
      setCards(res.cards);
      if (res.melted.length) { setWet(res.melted.map((k) => res.cards[k].key)); later(() => sfx('sparkle'), 260); later(() => setWet([]), 800); }
      if (res.cards.every((x) => x.matched)) { voice('happy'); finish(m); return; }
      tell(streak.current >= 2 ? 'giggle' : 'happy', res.sun ? T.sun : res.melted.length ? T.thawed : streak.current >= 2 ? t.memory.combo(streak.current) : T.hit[m % T.hit.length]);
      settle(res.cards, m);
    }, 380);
  };

  const rows = Math.ceil(cards.length / stage.cols);
  const prizeId = `adv-${chapterOf(stage.n)}`;
  const inPlay = stage.rules.includes('pairs') ? FRIENDS.filter((p) => cards.some((c) => c.art === p[0])) : [];
  return (
    <div className="game-screen memory">
      <GameHeader title={T.stage(stage.n)} onBack={() => (moves && !won ? setLeave(true) : onExit())}>
        <span className="stat"><small>{t.common.moves}</small><b>{moves}</b></span>
        <span className="stat"><small>★★★</small><b>≤ {stage.par[0]}</b></span>
        <span className="stat"><small>♥</small><b>{t.memory.pairsLeft(left)}</b></span>
        <button className="icon-btn sm" onClick={() => { sfx('whoosh'); onRestart(); }} aria-label={t.memory.restart}><IconRefresh size={18} /></button>
      </GameHeader>

      <div className={`adv-talk ${gust.length ? 'gusty' : ''}`}>
        <Yumori expression={mood} size={54} />
        <p aria-live="polite">{says}</p>
        {stage.gust && <span className="adv-gust" aria-label={T.gustIn(until)}><ArtIcon id="cloud" size={26} /><b>{until}</b></span>}
      </div>
      {inPlay.length > 0 && <div className="adv-friends small" aria-label={T.friends}>{inPlay.map(([a, b]) => { const ok = cards.some((c) => c.art === a && c.matched); return <span key={a} className={ok ? 'ok' : ''}><ArtIcon id={a} size={20} /><ArtIcon id={b} size={20} /></span>; })}</div>}

      <div className="memory-wrap adv-wrap">
        <div className={`memory-grid adv-grid land-${chapterOf(stage.n)}`} style={{ ['--cols' as string]: stage.cols, ['--rows' as string]: rows, ['--b1' as string]: deck.back[0], ['--b2' as string]: deck.back[1] }}>
          {cards.map((c, i) => {
            const up = c.matched || open.includes(c.key);
            return (
              <motion.button
                key={c.key}
                layout="position"
                data-key={c.key}
                className={`mcard ${up ? 'up' : ''} ${c.matched ? 'matched' : ''} ${bad.includes(c.key) || nudge === c.key ? 'shake' : ''} ${c.ice ? 'iced' : ''} ${gust.includes(c.key) ? 'blown' : ''} ${ready ? '' : 'peek'}`}
                style={{ ['--d' as string]: `${i * 30}ms`, zIndex: gust.includes(c.key) ? 3 : undefined }}
                onClick={() => flip(i)}
                aria-label={up ? c.art : c.ice ? T.iceCard : t.memory.cardLabel(i + 1)}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ scale: { delay: i * 0.025, type: 'spring', stiffness: 300, damping: 18 }, layout: { duration: 0.75, ease: [0.45, 0, 0.3, 1] } }}
              >
                <span className="mcard-inner">
                  <span className="mcard-face mcard-back"><CardBack id={backOf(progress)} /></span>
                  <span className={`mcard-face mcard-front ${c.shadow && !c.matched ? 'shade' : ''}`}><ArtIcon id={c.art} size="78%" /></span>
                </span>
                <AnimatePresence>{c.ice && <motion.span className="adv-ice-wrap" exit={{ opacity: 0, scale: 1.25 }} transition={{ duration: 0.45 }}><Ice /></motion.span>}</AnimatePresence>
                {wet.includes(c.key) && <span className="adv-drip" aria-hidden="true">✦</span>}
              </motion.button>
            );
          })}
        </div>
        <AnimatePresence>
          {gust.length > 0 && <motion.svg className="adv-wind" viewBox="0 0 300 200" aria-hidden="true" initial={{ x: '-60%', opacity: 0 }} animate={{ x: '60%', opacity: [0, 1, 1, 0] }} exit={{ opacity: 0 }} transition={{ duration: 1.5, ease: 'easeInOut' }}><path d="M0 60 H190 q34 0 30 -26 q-6 -20 -26 -10 M20 100 H250 q34 2 30 28 q-8 20 -28 8 M0 140 H130 q26 2 22 22 q-6 14 -20 6" /></motion.svg>}
        </AnimatePresence>
      </div>

      <WinScreen
        open={!!won}
        title={stage.n === STAGES.length ? T.lastTitle : T.winTitle(stage.n)}
        stars={won?.stars}
        earned={won?.earned}
        body={T.winBody(moves)}
        extra={won?.prize ? <div className="adv-won"><BackThumb id={prizeId} size={54} /><b>{T.gotBack(t.memory.backs[prizeId])}</b></div> : won && won.stars < 3 ? <p className="muted-text">{T.goal(stage.par[0])}</p> : undefined}
        primary={stage.n < STAGES.length ? { label: T.stage(stage.n + 1), onClick: onNext } : { label: T.toMap, onClick: onExit }}
        secondary={{ label: stage.n < STAGES.length ? T.toMap : t.common.playAgain, onClick: stage.n < STAGES.length ? onExit : onRestart }}
      />
      <ConfirmModal open={leave} title={t.common.leaveTitle} body={t.common.leaveBody} confirmLabel={t.common.leave} cancelLabel={t.common.stay} onCancel={() => setLeave(false)} onConfirm={onExit} />
    </div>
  );
}
