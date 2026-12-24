import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { audio } from '../../services/audio';
import { playBack } from '../../services/songVoices';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ConfirmModal } from '../../components/Modal';
import Yumori, { type Expression } from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { Sky } from '../catcher/skyData';
import { OutfitLayers } from '../dress/outfit';
import { harmonyAt } from './arrange';
import { BandPlayer, strike, type Band } from './player';
import { MARCHERS, bandOf, lookOf, stageSky } from './rhythmData';
import {
  CLEAR_RANKS, WINDOW, chartOf, leadIn, rankOf, songBeats, starsOf, swung,
  type ChartNote, type RhythmLevel, type Song,
} from './songs';
import '../catcher/catcher.css';
import './rhythm.css';

export const TRAVEL: Record<RhythmLevel, number> = { easy: 2.1, normal: 1.65, hard: 1.3 };
/** combo needed for Parade time (double points + marching friends) */
const PARADE_AT = 20;
const KEYS: Record<string, 0 | 1 | 2> = { d: 0, f: 1, j: 2, arrowleft: 0, arrowdown: 1, arrowright: 2, '1': 0, '2': 1, '3': 2 };

type Judge = 'perfect' | 'good' | 'miss';
interface Result { score: number; acc: number; combo: number; rank: string; perfect: number; good: number; miss: number; earned: number; best: boolean; fc: boolean; firstClear: boolean; practice: boolean; parades: number }

/** all falling notes, rendered once per run; positions are moved by the game loop */
const NotesLayer = memo(function NotesLayer({ chart, refs, shape, band }: { chart: ChartNote[]; refs: React.MutableRefObject<(HTMLDivElement | null)[]>; shape: string; band: Band }) {
  return (
    <>
      {chart.map((n, i) => (
        <div key={i} ref={(el) => { refs.current[i] = el; }} className={`rp-note lane-${n.lane} ${shape === 'candy' ? '' : 'pic'}`} style={{ left: `${n.lane * 33.333}%` }}>
          {n.hold > 0 && <i />}
          <span>{shape !== 'candy' && <ArtIcon id={shape === 'band' ? band[n.lane] : shape} size={34} />}</span>
        </div>
      ))}
    </>
  );
});

export default function RhythmPlay({ song, level, practice, onExit }: { song: Song; level: RhythmLevel; practice: boolean; onExit: (again?: boolean) => void }) {
  const { t, sfx, voice, progress, update, awardStars, claimReward, track } = useApp();
  const chart = useMemo(() => chartOf(song, level), [song, level]);
  const look = useMemo(() => lookOf(progress), [progress]);
  const band = useMemo(() => bandOf(look), [look]);
  const sky = stageSky(look);
  const outfit = useMemo(() => (progress.dress.favorite ? OutfitLayers(progress.dress.favorite.items) : {}), [progress.dress.favorite]);
  const noteEls = useRef<(HTMLDivElement | null)[]>([]);
  const trackRef = useRef<HTMLDivElement>(null);
  const beamRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const padRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const st = useRef({
    t0: 0,
    judged: new Array<Judge | null>(chart.length).fill(null),
    first: 0,
    /** long bell note being held */
    held: null as null | { i: number; end: number; tick: number },
    counted: -1,
    score: 0, combo: 0, maxCombo: 0, perfect: 0, good: 0, miss: 0,
    ended: false,
    parades: 0,
  });
  const [hud, setHud] = useState({ score: 0, combo: 0, progress: 0 });
  const [judge, setJudge] = useState<{ j: Judge; k: number } | null>(null);
  const [face, setFace] = useState<Expression>('happy');
  const [parade, setParade] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [leave, setLeave] = useState(false);
  const [bonus, setBonus] = useState(0);
  const spb = 60 / song.bpm;
  const lead = leadIn(song);
  const [count, setCount] = useState(0);

  const songTime = () => audio.now() - audio.latency - st.current.t0;

  const finish = useCallback(() => {
    const s = st.current;
    if (s.ended) return;
    s.ended = true;
    audio.duckMusic(false);
    setCount(0);
    const total = chart.length;
    const acc = total ? (s.perfect + s.good * 0.5) / total : 0;
    const rank = rankOf(acc, s.miss);
    setParade(false);
    if (practice) {
      // practice runs are just for fun: no records, stars or unlocks
      sfx('tada');
      setResult({ score: s.score, acc, combo: s.maxCombo, rank, perfect: s.perfect, good: s.good, miss: s.miss, earned: 0, best: false, fc: s.miss === 0, firstClear: false, practice: true, parades: s.parades });
      return;
    }
    const cleared = CLEAR_RANKS.includes(rank);
    const fc = s.miss === 0;
    const key = `${song.id}:${level}`;
    const prev = progress.rhythm.best[key];
    const best = !prev || s.score > prev.score;
    const firstClear = cleared && !progress.rhythm.cleared.includes(song.id);
    let earned = starsOf(rank) + (firstClear ? 2 : 0);
    update((p) => ({
      ...p,
      rhythm: {
        ...p.rhythm,
        parades: (p.rhythm.parades ?? 0) + s.parades,
        best: best ? { ...p.rhythm.best, [key]: { score: s.score, acc, combo: s.maxCombo, rank } } : p.rhythm.best,
        cleared: cleared && !p.rhythm.cleared.includes(song.id) ? [...p.rhythm.cleared, song.id] : p.rhythm.cleared,
        fullCombos: p.rhythm.fullCombos + (fc ? 1 : 0),
      },
    }));
    if (earned) awardStars(earned);
    if (fc && claimReward(`rhythm:fc:${key}`, 3)) earned += 3;
    track('rhythm');
    sfx(cleared ? 'tada' : 'gameover');
    setResult({ score: s.score, acc, combo: s.maxCombo, rank, perfect: s.perfect, good: s.good, miss: s.miss, earned, best, fc, firstClear, practice: false, parades: s.parades });
  }, [chart.length, song.id, level, progress.rhythm, update, awardStars, claimReward, track, sfx, practice]);

  const mark = useCallback((i: number, j: Judge) => {
    const s = st.current;
    s.judged[i] = j;
    const el = noteEls.current[i];
    const long = chart[i].hold > 0 && j !== 'miss';
    if (el) {
      el.classList.add(j === 'miss' ? 'gone-miss' : long ? 'holding' : 'gone-hit');
      if (!long) window.setTimeout(() => { el.style.display = 'none'; }, 320);
    }
    if (j === 'miss') {
      if (s.combo >= PARADE_AT) setParade(false);
      if (s.combo >= 5) sfx('missNote');
      s.combo = 0;
      s.miss++;
      setFace('surprised');
    } else {
      s.combo++;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      if (j === 'perfect') s.perfect++;
      else s.good++;
      const mult = s.combo >= PARADE_AT ? 2 : 1;
      s.score += ((j === 'perfect' ? 100 : 50) + Math.min(50, Math.floor(s.combo / 10) * 10)) * mult;
      if (s.combo === PARADE_AT) {
        s.parades++;
        setParade(true);
        window.setTimeout(() => sfx('special'), 80);
      }
      const n = chart[i];
      strike(band[n.lane], n.midi, j === 'perfect' ? 1 : 0.7, Math.max(0.3, n.hold * spb), n.hit);
      if (long) s.held = { i, end: n.time + n.hold * spb, tick: n.time + spb / 2 };
      if (s.combo > 0 && s.combo % 10 === 0) {
        sfx('combo');
        if (s.combo % 30 === 0) voice('excited');
      }
      setFace(s.combo >= 20 ? 'sparkle' : j === 'perfect' ? 'happy' : 'giggle');
    }
    setJudge({ j, k: Math.random() });
    setHud((h) => ({ ...h, score: s.score, combo: s.combo }));
  }, [chart, sfx, voice, band, spb]);

  /** let go of a long note: at the end it is a bonus, early is simply the end of the ringing */
  const release = useCallback((lane: number, full = false) => {
    const s = st.current;
    if (lane !== 1 || !s.held) return;
    const { i } = s.held;
    s.held = null;
    const el = noteEls.current[i];
    if (el) {
      el.classList.remove('holding');
      el.classList.add('gone-hit');
      window.setTimeout(() => { el.style.display = 'none'; }, 320);
    }
    if (full) {
      s.score += 60;
      setHud((h) => ({ ...h, score: s.score }));
      setBonus((k) => k + 1);
    }
  }, []);

  const hit = useCallback((lane: 0 | 1 | 2) => {
    const s = st.current;
    if (s.ended || result) return;
    const pad = padRefs.current[lane];
    if (pad) {
      pad.classList.remove('hit');
      void pad.offsetWidth;
      pad.classList.add('hit');
    }
    const beam = beamRefs.current[lane];
    if (beam) {
      beam.classList.remove('lit');
      void beam.offsetWidth;
      beam.classList.add('lit');
    }
    const now = songTime();
    let best = -1, bestD = Infinity;
    for (let i = s.first; i < chart.length; i++) {
      const n = chart[i];
      if (n.time - now > WINDOW.miss) break;
      if (s.judged[i] || n.lane !== lane) continue;
      const d = Math.abs(n.time - now);
      if (d < bestD) { best = i; bestD = d; }
    }
    if (best < 0) {
      // nothing to catch: the instrument still plays, always in tune with the song
      const tones = harmonyAt(song, now / spb - lead, lane === 1 ? 79 : 74);
      strike(band[lane], tones[Math.floor(Math.random() * tones.length)], 0.5, 0.3, Math.random() < 0.5 ? 'low' : 'high');
      return;
    }
    mark(best, bestD <= WINDOW.perfect ? 'perfect' : bestD <= WINDOW.good ? 'good' : 'miss');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart, mark, result, song, spb, lead, band]);

  // start + game loop (music scheduling, note motion, missed notes)
  useEffect(() => {
    const s = st.current;
    audio.duckMusic(true);
    audio.songStart(song.bpm);
    s.t0 = audio.now() + 0.6;
    const endTime = (songBeats(song) + lead) * spb + 0.9;
    let raf = 0;
    const tapped = new Set(chart.filter((n) => n.lane).map((n) => swung(song, n.beat)));
    const drummed = new Set(chart.filter((n) => !n.lane).map((n) => swung(song, n.beat)));
    // the band leaves out what the player is asked to play
    const player = new BandPlayer(song, band, {
      leadGain: 0.55,
      skip: (e) => (e.voice === 'lead' ? tapped.has(e.beat) : ['kick', 'snare', 'clap', 'taiko', 'rim', 'tom'].includes(e.voice) && drummed.has(e.beat)),
    });
    player.t0 = s.t0 + lead * spb;

    const loop = () => {
      if (s.ended) return;
      const now = songTime();
      player.pump();
      const beatNow = Math.floor((audio.now() + 0.05 - s.t0) / spb);
      if (beatNow >= 0 && beatNow <= lead && beatNow !== s.counted) {
        s.counted = beatNow;
        setCount(lead - beatNow);
        const o = audio.songOut();
        if (o && beatNow < lead) playBack(o, 'tick', 0, Math.max(audio.now(), s.t0 + beatNow * spb), 0.1, beatNow ? 0.8 : 1.2);
      }
      const h = trackRef.current?.clientHeight ?? 400;
      const hitY = h - 70;
      const travel = TRAVEL[level];
      for (let i = s.first; i < chart.length; i++) {
        const n = chart[i];
        const dt = n.time - now;
        if (dt > travel + 0.2) break;
        if (!s.judged[i] && dt < -WINDOW.miss) {
          mark(i, 'miss');
          continue;
        }
        const el = noteEls.current[i];
        if (el && !s.judged[i]) {
          if (el.style.display !== 'block') {
            el.style.display = 'block';
            const tail = el.querySelector('i');
            if (tail) tail.style.height = `${((n.hold * spb) / travel) * hitY}px`;
          }
          el.style.transform = `translate3d(0, ${hitY - (dt / travel) * hitY}px, 0)`;
        }
      }
      if (s.held) {
        const { i, end } = s.held;
        const el = noteEls.current[i];
        if (el) {
          el.style.transform = `translate3d(0, ${hitY}px, 0)`;
          const tail = el.querySelector('i');
          if (tail) tail.style.height = `${(Math.max(0, end - now) / travel) * hitY}px`;
        }
        if (now >= end) release(1, true);
        else if (now >= s.held.tick) {
          s.held.tick += spb / 2;
          s.score += 5;
          strike(band[1], chart[i].midi, 0.28, 0.2);
        }
      }
      while (s.first < chart.length && s.judged[s.first]) s.first++;
      if (Math.random() < 0.08) setHud((hud) => ({ ...hud, progress: Math.min(1, now / endTime) }));
      if (now > endTime) {
        finish();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const onHide = () => {
      if (document.hidden && !s.ended) {
        s.ended = true;
        audio.duckMusic(false);
        onExit();
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      cancelAnimationFrame(raf);
      audio.songStop();
      document.removeEventListener('visibilitychange', onHide);
      audio.duckMusic(false);
      s.ended = true;
    };
    // the run starts once; everything it needs is stable for this run
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const lane = KEYS[e.key.toLowerCase()];
      if (lane === undefined) return;
      e.preventDefault();
      hit(lane);
    };
    const onUp = (e: KeyboardEvent) => release(KEYS[e.key.toLowerCase()] ?? -1);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onUp);
    };
  }, [hit, release]);

  return (
    <div className={`game-screen rp-game song-${song.id} ${parade ? 'parade-on' : ''}`} style={{ ['--beat' as string]: `${spb}s` }}>
      <GameHeader title={t.games.rhythm.name} onBack={() => (result ? onExit() : setLeave(true))}>
        <span className="stat"><small>{t.rhythm.score}</small><b>{hud.score}</b></span>
        <span className="stat"><small>{t.rhythm.combo}</small><b>{hud.combo}</b></span>
        {practice && <span className="stat rp-practice-tag"><b>{t.rhythm.practiceTag}</b></span>}
      </GameHeader>
      <div className="rp-progress"><span style={{ width: `${hud.progress * 100}%` }} /></div>

      <div
        className={`rp-stage ${sky ? 'with-sky' : ''}`}
        ref={trackRef}
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          hit(Math.max(0, Math.min(2, Math.floor(((e.clientX - r.left) / r.width) * 3))) as 0 | 1 | 2);
        }}
        onPointerUp={() => release(1)}
        onPointerCancel={() => release(1)}
      >
        {sky && <Sky id={sky} />}
        <div className="rp-lights" aria-hidden><i /><i /></div>
        <div className="rp-lanes" aria-hidden>
          {[0, 1, 2].map((l) => <span key={l} ref={(el) => { beamRefs.current[l] = el; }} className={`lane-${l}`} />)}
        </div>
        <div className="rp-yumori"><Yumori expression={face} size={86} {...outfit} /></div>
        <AnimatePresence>
          {parade && (
            <motion.div className="rp-parade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden>
              <span className="rp-parade-banner">✦ {t.rhythm.paradeTime} ×2 ✦</span>
              <div className="rp-marchers">
                {(MARCHERS[look.march] ?? MARCHERS.friends).map((m, i) => (
                  <span key={m} style={{ animationDelay: `${i * -1.1}s` }}><ArtIcon id={m} size={34} /></span>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <NotesLayer chart={chart} refs={noteEls} shape={look.note} band={band} />
        <div className="rp-hitline">{[0, 1, 2].map((l) => <span key={l} className={`lane-${l}`} />)}</div>
        <AnimatePresence>
          {count > 0 && (
            <motion.div key={count} className="rp-count" initial={{ scale: 1.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ duration: 0.15 }}>{count}</motion.div>
          )}
        </AnimatePresence>
        {bonus > 0 && <div key={bonus} className="rp-bonus" aria-hidden>{t.rhythm.held} +60</div>}
        <AnimatePresence>
          {judge && (
            <motion.div key={judge.k} className={`rp-judge ${judge.j}`} initial={{ scale: 0.5, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0 } }} transition={{ duration: 0.18 }}>
              {t.rhythm.judge[judge.j]}
              {judge.j !== 'miss' && hud.combo > 2 && <small>{t.rhythm.comboN(hud.combo)}</small>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="rp-pads">
        {[0, 1, 2].map((l) => (
          <button
            key={l}
            ref={(el) => { padRefs.current[l] = el; }}
            className={`rp-pad lane-${l}`}
            onPointerDown={(e) => { e.preventDefault(); hit(l as 0 | 1 | 2); }}
            onPointerUp={() => release(l)}
            onPointerCancel={() => release(l)}
            onContextMenu={(e) => e.preventDefault()}
            aria-label={t.rhythm.instruments[band[l]]}
          >
            <ArtIcon id={band[l]} size={56} />
            <kbd>{['D', 'F', 'J'][l]}</kbd>
          </button>
        ))}
      </div>

      <WinScreen
        open={!!result}
        title={result?.practice ? t.rhythm.practiceDone : result && CLEAR_RANKS.includes(result.rank) ? t.rhythm.cleared : t.rhythm.tryAgain}
        stars={result ? starsOf(result.rank) : 0}
        earned={result?.earned}
        expression={result?.fc ? 'sparkle' : 'happy'}
        body={result ? t.rhythm.resultBody(result.perfect, result.good, result.miss, Math.round(result.acc * 100)) : undefined}
        extra={result && (
          <div className="rp-result">
            <span className={`rp-rank rank-${result.rank}`}>{result.rank}</span>
            <span>{t.rhythm.score}: <b>{result.score}</b>{result.best && <em className="new-best"> {t.catcher.newRecord}</em>}</span>
            <span>{t.rhythm.maxCombo}: <b>{result.combo}</b>{result.fc && <em className="new-best"> {t.rhythm.fullCombo}</em>}</span>
            {result.parades > 0 && <span>{t.rhythm.paradeLine(result.parades)}</span>}
            {result.practice && <span className="muted-text">{t.rhythm.practiceNote}</span>}
            {result.firstClear && <span className="rp-unlock"><ArtIcon id={song.instrument} size={30} /> {t.rhythm.gotInstrument(t.rhythm.instruments[song.instrument])}</span>}
          </div>
        )}
        primary={{ label: t.common.playAgain, onClick: () => onExit(true) }}
        secondary={{ label: t.common.menu, onClick: () => onExit() }}
      />
      <ConfirmModal open={leave} title={t.common.leaveTitle} body={t.common.leaveBody} confirmLabel={t.common.leave} cancelLabel={t.common.stay} onCancel={() => setLeave(false)} onConfirm={() => onExit()} />
    </div>
  );
}
