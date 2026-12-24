import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { getQuery, navigate } from '../../hooks/useHashRoute';
import { audio } from '../../services/audio';
import GameHeader from '../../components/GameHeader';
import Yumori from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { IconLock } from '../../components/Icons';
import RhythmPlay, { TRAVEL } from './RhythmPlay';
import RhythmStudio from './RhythmStudio';
import { BandPlayer } from './player';
import { bandOf, lookOf } from './rhythmData';
import { SONGS, chartOf, sectionBeat, songSeconds, songUnlocked, type RhythmLevel, type Song } from './songs';
import './rhythm.css';

const PREVIEW_BEATS = 32;

/** plays the chorus of a song while the player is choosing */
function usePreview() {
  const [playing, setPlaying] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (timer.current === null) return;
    window.clearInterval(timer.current);
    timer.current = null;
    audio.songStop();
    audio.duckMusic(false);
    setPlaying(null);
  }, []);

  const play = useCallback((song: Song, band: ReturnType<typeof bandOf>) => {
    if (timer.current !== null) window.clearInterval(timer.current);
    audio.songStop();
    const from = sectionBeat(song, song.hook);
    const player = new BandPlayer(song, band, { from, to: from + PREVIEW_BEATS });
    audio.duckMusic(true);
    setPlaying(song.id);
    // wait for the previous song to fade before the new one starts
    const startAt = audio.now() + 0.25;
    player.t0 = startAt + 0.1 - from * (60 / song.bpm);
    const endAt = startAt + (PREVIEW_BEATS * 60) / song.bpm + 0.6;
    let begun = false;
    timer.current = window.setInterval(() => {
      if (!begun) {
        if (audio.now() < startAt - 0.05) return;
        begun = true;
        audio.songStart(song.bpm);
      }
      player.pump(0.3);
      if (audio.now() > endAt || document.hidden) stop();
    }, 60);
  }, [stop]);

  useEffect(() => stop, [stop]);
  return { playing, play, stop };
}

export default function RhythmParade() {
  const { t, progress, settings, sfx, markPlayed, pushToast } = useApp();
  const q = getQuery('d') as RhythmLevel | null;
  const [level, setLevel] = useState<RhythmLevel>(q && TRAVEL[q] ? q : 'normal');
  const [songId, setSongId] = useState<string>(SONGS[0].id);
  const [run, setRun] = useState(0);
  const [practice, setPractice] = useState(false);
  const { playing, play, stop } = usePreview();
  const song = SONGS.find((s) => s.id === songId)!;
  const band = useMemo(() => bandOf(lookOf(progress)), [progress]);
  // practice: the same song a little slower, just for fun
  const playSong = useMemo(() => (practice ? { ...song, bpm: Math.round(song.bpm * 0.8) } : song), [song, practice]);
  /** how busy each song is at this level, 1 to 3 */
  const busy = useMemo(() => Object.fromEntries(SONGS.map((s) => {
    const perSec = chartOf(s, level).length / songSeconds(s);
    return [s.id, perSec < 1.8 ? 1 : perSec < 2.4 ? 2 : 3];
  })), [level]);

  const start = () => {
    stop();
    sfx('start');
    markPlayed('rhythm');
    setRun((r) => r + 1);
  };

  if (run) {
    return <RhythmPlay key={run} song={playSong} level={level} practice={practice} onExit={(again) => (again ? start() : setRun(0))} />;
  }

  const secs = Math.round(songSeconds(playSong));
  return (
    <div className="game-screen">
      <GameHeader title={t.games.rhythm.name} onBack={() => navigate('/game/rhythm')} />
      <div className="pz-menu rp-menu">
        <div className="pz-menu-head">
          <Yumori expression={playing ? 'giggle' : 'excited'} size={84} />
          <div>
            <h2>{t.rhythm.choose}</h2>
            <p className="muted-text">{t.rhythm.chooseHint}</p>
          </div>
        </div>
        {!settings.sfx && <p className="rp-muted" role="status">{t.rhythm.soundOff}</p>}

        <div className="rp-grid" role="radiogroup" aria-label={t.rhythm.choose}>
          {SONGS.map((s, i) => {
            const open = songUnlocked(progress.rhythm.cleared, s);
            const b = progress.rhythm.best[`${s.id}:${level}`];
            return (
              <motion.button
                key={s.id}
                role="radio"
                aria-checked={songId === s.id}
                className={`rp-song ${songId === s.id ? 'on' : ''} ${open ? '' : 'locked'} ${playing === s.id ? 'playing' : ''}`}
                style={{ background: s.color }}
                onClick={() => {
                  if (!open) {
                    sfx('wrong');
                    pushToast({ kind: 'info', text: t.rhythm.needSongs(s.need - progress.rhythm.cleared.length), art: s.art });
                    return;
                  }
                  setSongId(s.id);
                  if (playing === s.id) stop();
                  else play(s, band);
                }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <span className="rp-song-top">
                  <ArtIcon id={s.art} size={50} />
                  {open ? <span className="rp-eq" aria-hidden>{playing === s.id ? <><i /><i /><i /></> : '▶'}</span> : <IconLock size={18} />}
                </span>
                <strong>{t.rhythm.songs[s.id]}</strong>
                <small>{t.rhythm.moods[s.id]}</small>
                <small className="rp-song-meta">
                  {open ? <><span aria-label={t.hub.difficulty}>{'♪'.repeat(busy[s.id])}</span> {b ? `${b.rank} · ${b.score}` : t.hub.notYet}</> : t.rhythm.needShort(s.need)}
                </small>
                {progress.rhythm.cleared.includes(s.id) && <span className="rp-check">✓</span>}
              </motion.button>
            );
          })}
        </div>

        <div className="rp-go card">
          <div className="rp-now">
            <ArtIcon id={song.art} size={40} />
            <span><b>{t.rhythm.songs[song.id]}</b><small>{playSong.bpm} BPM · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</small></span>
          </div>
          <div className="segmented wide" role="radiogroup" aria-label={t.hub.difficulty}>
            {(Object.keys(TRAVEL) as RhythmLevel[]).map((l) => (
              <button key={l} role="radio" aria-checked={level === l} className={level === l ? 'on' : ''} onClick={() => { sfx('switch'); setLevel(l); }}>
                {t.hub.levels[l]}
              </button>
            ))}
          </div>
          <label className="rp-practice">
            <input type="checkbox" checked={practice} onChange={(e) => { sfx('switch'); setPractice(e.target.checked); }} />
            <span>
              <strong>{t.rhythm.practice}</strong>
              <small>{t.rhythm.practiceHint}</small>
            </span>
          </label>
          <button className="btn btn-primary btn-big" onClick={start}>{t.common.play} ▸</button>
        </div>

        <RhythmStudio onTry={stop} />
      </div>
    </div>
  );
}
