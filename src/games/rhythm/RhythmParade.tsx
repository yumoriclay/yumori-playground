import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { getQuery, navigate } from '../../hooks/useHashRoute';
import { audio } from '../../services/audio';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ConfirmModal } from '../../components/Modal';
import Yumori, { type Expression } from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { IconLock } from '../../components/Icons';
import {
  CLEAR_RANKS, LEAD_IN_BEATS, SONGS, WINDOW, chartOf, melodyOf, rankOf, songBeats, songUnlocked, starsOf,
  type ChartNote, type RhythmLevel, type Song,
} from './songs';
import './rhythm.css';

const TRAVEL: Record<RhythmLevel, number> = { easy: 2.1, normal: 1.65, hard: 1.3 };
const LANE_ART = ['drum', 'handbell', 'xylophone'];
/** combo needed for Parade time (double points + marching friends) */
const PARADE_AT = 20;
const MARCHERS = ['bunny', 'frog', 'duck', 'bear', 'kitty', 'bee'];
const KEYS: Record<string, 0 | 1 | 2> = { d: 0, f: 1, j: 2, arrowleft: 0, arrowdown: 1, arrowright: 2, '1': 0, '2': 1, '3': 2 };

type Judge = 'perfect' | 'good' | 'miss';
interface Result { score: number; acc: number; combo: number; rank: string; perfect: number; good: number; miss: number; earned: number; best: boolean; fc: boolean; firstClear: boolean; practice: boolean; parades: number }

/** all falling notes, rendered once per run; positions are moved by the game loop */
const NotesLayer = memo(function NotesLayer({ chart, refs }: { chart: ChartNote[]; refs: React.MutableRefObject<(HTMLDivElement | null)[]> }) {
  return (
    <>
      {chart.map((n, i) => (
        <div key={i} ref={(el) => { refs.current[i] = el; }} className={`rp-note lane-${n.lane} ${n.midi === 0 ? 'beat' : ''}`} style={{ left: `${n.lane * 33.333}%` }}>
          <span />
        </div>
      ))}
    </>
  );
});

function Play({ song, level, practice, onExit }: { song: Song; level: RhythmLevel; practice: boolean; onExit: (again?: boolean) => void }) {
  const { t, sfx, voice, progress, update, awardStars, claimReward, track } = useApp();
  const chart = useMemo(() => chartOf(song, level), [song, level]);
  const noteEls = useRef<(HTMLDivElement | null)[]>([]);
  const trackRef = useRef<HTMLDivElement>(null);
  const padRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const st = useRef({
    t0: 0,
    judged: new Array<Judge | null>(chart.length).fill(null),
    first: 0,
    nextEighth: -LEAD_IN_BEATS * 2,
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
  const spb = 60 / song.bpm;
  const melody = useMemo(() => melodyOf(song), [song]);
  const chartBeats = useMemo(() => new Set(chart.filter((n) => n.midi).map((n) => n.beat)), [chart]);

  const songTime = () => audio.now() - audio.latency - st.current.t0;

  const finish = useCallback(() => {
    const s = st.current;
    if (s.ended) return;
    s.ended = true;
    audio.duckMusic(false);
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
    if (el) el.classList.add(j === 'miss' ? 'gone-miss' : 'gone-hit');
    if (j === 'miss') {
      if (s.combo >= PARADE_AT) setParade(false);
      s.combo = 0;
      s.miss++;
      sfx('missNote');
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
      if (n.midi) audio.songNote('lead', n.midi, audio.now(), 0.25, j === 'perfect' ? 1.1 : 0.8);
      else audio.songNote('clap', 0, audio.now(), 0.1, 1);
      if (s.combo > 0 && s.combo % 10 === 0) {
        sfx('combo');
        if (s.combo % 30 === 0) voice('excited');
      }
      setFace(s.combo >= 20 ? 'sparkle' : j === 'perfect' ? 'happy' : 'giggle');
    }
    setJudge({ j, k: Math.random() });
    setHud((h) => ({ ...h, score: s.score, combo: s.combo }));
  }, [chart, sfx, voice]);

  const hit = useCallback((lane: 0 | 1 | 2) => {
    const s = st.current;
    if (s.ended || result) return;
    const pad = padRefs.current[lane];
    if (pad) {
      pad.classList.remove('hit');
      void pad.offsetWidth;
      pad.classList.add('hit');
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
      audio.songNote('hat', 0, audio.now(), 0.04, 0.6);
      return;
    }
    mark(best, bestD <= WINDOW.perfect ? 'perfect' : bestD <= WINDOW.good ? 'good' : 'miss');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart, mark, result]);

  // start + game loop (music scheduling, note motion, missed notes)
  useEffect(() => {
    const s = st.current;
    audio.duckMusic(true);
    s.t0 = audio.now() + 0.6;
    const total = songBeats(song);
    const endTime = (chart.length ? chart[chart.length - 1].time : (total + LEAD_IN_BEATS) * spb) + 1.6;
    let raf = 0;
    const melodyAt = new Map<number, typeof melody>();
    melody.forEach((n) => melodyAt.set(n.beat, [...(melodyAt.get(n.beat) ?? []), n]));

    const scheduleTo = (until: number) => {
      // eighth-note grid, beat 0 = first melody beat; negative = count-in
      while (true) {
        const e = s.nextEighth;
        const beat = e / 2;
        const when = s.t0 + (beat + LEAD_IN_BEATS) * spb;
        if (when > until || beat >= total) break;
        s.nextEighth++;
        if (beat < 0) {
          if (beat % 1 === 0) audio.songNote('hat', 0, when, 0.04, beat === -LEAD_IN_BEATS ? 1.6 : 1.1);
          continue;
        }
        const bar = Math.floor(beat / 4), inBar = beat % 4;
        if (inBar === 0) song.chord[bar].forEach((m) => audio.songNote('chord', m + 12, when, spb * 3.8));
        if (inBar === 0 || inBar === 2) audio.songNote('bass', song.bass[bar], when, spb * 1.6);
        if (song.drums === 'march') {
          if (inBar === 0 || inBar === 2) audio.songNote('kick', 0, when);
          if (inBar === 1 || inBar === 3) audio.songNote('clap', 0, when, 0.1, 0.7);
          audio.songNote('hat', 0, when, 0.04, beat % 1 ? 0.5 : 0.8);
        } else if (song.drums === 'soft') {
          if (inBar === 0) audio.songNote('kick', 0, when, 0.12, 0.6);
          if (beat % 1 === 0) audio.songNote('hat', 0, when, 0.04, 0.5);
        } else {
          if (inBar === 0 || inBar === 1.5 || inBar === 2) audio.songNote('kick', 0, when);
          if (inBar === 1 || inBar === 3) audio.songNote('clap', 0, when, 0.1, 0.8);
          audio.songNote('hat', 0, when, 0.04, 0.7);
        }
        // melody notes the player isn't asked to tap are played for them (softly)
        for (const n of melodyAt.get(beat) ?? []) if (!chartBeats.has(n.beat)) audio.songNote('lead', n.midi, when, n.len * spb, 0.55);
      }
    };

    const loop = () => {
      if (s.ended) return;
      const now = songTime();
      scheduleTo(audio.now() + 0.25);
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
          el.style.transform = `translate3d(0, ${hitY - (dt / travel) * hitY}px, 0)`;
          el.style.opacity = '1';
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
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hit]);

  return (
    <div className={`game-screen rp-game song-${song.id} ${parade ? 'parade-on' : ''}`} style={{ ['--beat' as string]: `${spb}s` }}>
      <GameHeader title={t.games.rhythm.name} onBack={() => (result ? onExit() : setLeave(true))}>
        <span className="stat"><small>{t.rhythm.score}</small><b>{hud.score}</b></span>
        <span className="stat"><small>{t.rhythm.combo}</small><b>{hud.combo}</b></span>
        {practice && <span className="stat rp-practice-tag"><b>{t.rhythm.practiceTag}</b></span>}
      </GameHeader>
      <div className="rp-progress"><span style={{ width: `${hud.progress * 100}%` }} /></div>

      <div className="rp-stage" ref={trackRef}>
        <div className="rp-lanes" aria-hidden>
          <span /><span /><span />
        </div>
        <div className="rp-yumori"><Yumori expression={face} size={86} /></div>
        <AnimatePresence>
          {parade && (
            <motion.div className="rp-parade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden>
              <span className="rp-parade-banner">✦ {t.rhythm.paradeTime} ×2 ✦</span>
              <div className="rp-marchers">
                {MARCHERS.map((m, i) => (
                  <span key={m} style={{ animationDelay: `${i * -1.1}s` }}><ArtIcon id={m} size={34} /></span>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <NotesLayer chart={chart} refs={noteEls} />
        <div className="rp-hitline" />
        <AnimatePresence>
          {judge && (
            <motion.div key={judge.k} className={`rp-judge ${judge.j}`} initial={{ scale: 0.5, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.18 }}>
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
            aria-label={t.rhythm.pad(l + 1)}
          >
            <ArtIcon id={LANE_ART[l]} size={40} />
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

export default function RhythmParade() {
  const { t, progress, sfx, markPlayed } = useApp();
  const q = getQuery('d') as RhythmLevel | null;
  const [level, setLevel] = useState<RhythmLevel>(q && TRAVEL[q] ? q : 'normal');
  const [songIdx, setSongIdx] = useState(() => {
    let i = 0;
    while (i + 1 < SONGS.length && songUnlocked(progress.rhythm.cleared, i + 1)) i++;
    return i;
  });
  const [run, setRun] = useState(0);
  const [practice, setPractice] = useState(false);
  const song = SONGS[songIdx];
  // practice: the same song a little slower, just for fun
  const playSong = useMemo(() => (practice ? { ...song, bpm: Math.round(song.bpm * 0.8) } : song), [song, practice]);

  const start = () => {
    sfx('start');
    markPlayed('rhythm');
    setRun((r) => r + 1);
  };

  if (run) {
    return <Play key={run} song={playSong} level={level} practice={practice} onExit={(again) => (again ? start() : setRun(0))} />;
  }

  return (
    <div className="game-screen">
      <GameHeader title={t.games.rhythm.name} onBack={() => navigate('/game/rhythm')} />
      <div className="pz-menu">
        <div className="pz-menu-head">
          <Yumori expression="excited" size={84} />
          <div>
            <h2>{t.rhythm.choose}</h2>
            <p className="muted-text">{t.rhythm.keysHint}</p>
          </div>
        </div>
        <div className="segmented wide" role="radiogroup" aria-label={t.hub.difficulty}>
          {(Object.keys(TRAVEL) as RhythmLevel[]).map((l) => (
            <button key={l} role="radio" aria-checked={level === l} className={level === l ? 'on' : ''} onClick={() => { sfx('switch'); setLevel(l); }}>
              {t.hub.levels[l]}
            </button>
          ))}
        </div>
        <div className="rp-songs">
          {SONGS.map((s, i) => {
            const open = songUnlocked(progress.rhythm.cleared, i);
            const b = progress.rhythm.best[`${s.id}:${level}`];
            return (
              <motion.button
                key={s.id}
                className={`rp-song ${songIdx === i ? 'on' : ''} ${open ? '' : 'locked'}`}
                style={{ background: s.color }}
                onClick={() => {
                  if (!open) return sfx('wrong');
                  sfx('select');
                  setSongIdx(i);
                }}
                aria-pressed={songIdx === i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
              >
                <ArtIcon id={s.art} size={48} />
                <span className="rp-song-text">
                  <strong>{t.rhythm.songs[s.id]}</strong>
                  <small>{open ? `${s.bpm} BPM · ${b ? `${t.explore.best}: ${b.rank} · ${b.score}` : t.hub.notYet}` : <><IconLock size={12} /> {t.rhythm.unlockHint}</>}</small>
                </span>
                {progress.rhythm.cleared.includes(s.id) && <span className="rp-check">✓</span>}
              </motion.button>
            );
          })}
        </div>
        <label className="rp-practice">
          <input type="checkbox" checked={practice} onChange={(e) => { sfx('switch'); setPractice(e.target.checked); }} />
          <span>
            <strong>{t.rhythm.practice}</strong>
            <small>{t.rhythm.practiceHint}</small>
          </span>
        </label>
        <button className="btn btn-primary btn-big" onClick={start}>
          {t.common.play} ▸
        </button>
      </div>
    </div>
  );
}
