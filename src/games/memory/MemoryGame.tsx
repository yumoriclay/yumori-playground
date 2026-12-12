import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { getQuery, navigate } from '../../hooks/useHashRoute';
import { formatTime, useTimer } from '../../hooks/useTimer';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ConfirmModal } from '../../components/Modal';
import StarRow from '../../components/StarRow';
import { ArtIcon } from '../../assets/art/art';
import { IconRefresh } from '../../components/Icons';
import Yumori from '../../components/Yumori';
import type { MemoryLevel } from '../../services/progress';
import { LEVELS, isBetter, makeDeck, rating, type Card } from './logic';
import './memory.css';

function LevelSelect({ onPick }: { onPick: (l: MemoryLevel) => void }) {
  const { t, progress } = useApp();
  return (
    <div className="level-select">
      <Yumori expression="happy" size={110} />
      <h2>{t.memory.chooseLevel}</h2>
      {(Object.keys(LEVELS) as MemoryLevel[]).map((l, i) => {
        const best = progress.memory.best[l];
        return (
          <motion.button
            key={l}
            className={`level-btn lvl-${l}`}
            onClick={() => onPick(l)}
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08 }}
            whileTap={{ scale: 0.96 }}
          >
            <ArtIcon id={LEVELS[l].art} size={48} />
            <span className="level-text">
              <strong>{t.memory[l]}</strong>
              <small>{t.memory.pairs(LEVELS[l].pairs)}</small>
            </span>
            <span className="level-best">
              {best ? (
                <>
                  <StarRow value={best.stars} size={16} animate={false} />
                  <small>{best.moves} · {formatTime(best.time)}</small>
                </>
              ) : (
                <small className="new-tag">{t.explore.new}</small>
              )}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

function Board({ level, onExit, onRestart }: { level: MemoryLevel; onExit: () => void; onRestart: () => void }) {
  const { t, sfx, update, awardStars, progress, track } = useApp();
  const cfg = LEVELS[level];
  const [deck, setDeck] = useState<Card[]>(() => makeDeck(cfg.pairs));
  const [open, setOpen] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState<null | { stars: number; best: boolean }>(null);
  const [feedback, setFeedback] = useState<null | { ok: boolean; k: number }>(null);
  const [shake, setShake] = useState<number[]>([]);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [seconds] = useTimer(started && !won);
  const lock = useRef(false);
  const fbKey = useRef(0);

  // brief peek at the start: all cards wave hello
  const [peek, setPeek] = useState(true);
  useEffect(() => {
    const id = window.setTimeout(() => setPeek(false), 900);
    return () => window.clearTimeout(id);
  }, []);

  const matchedCount = deck.filter((c) => c.matched).length / 2;

  const finish = useCallback(
    (finalMoves: number, time: number) => {
      const stars = rating(cfg.pairs, finalMoves);
      const best = isBetter({ moves: finalMoves, time }, progress.memory.best[level]);
      update((p) => {
        const prev = p.memory.best[level];
        const better = isBetter({ moves: finalMoves, time }, prev);
        return {
          ...p,
          memory: {
            wins: p.memory.wins + 1,
            best: better ? { ...p.memory.best, [level]: { moves: finalMoves, time, stars: Math.max(stars, prev?.stars ?? 0) } } : p.memory.best,
          },
        };
      });
      awardStars(stars);
      track('memory');
      window.setTimeout(() => setWon({ stars, best }), 650);
    },
    [cfg.pairs, level, update, awardStars, progress.memory.best, track],
  );

  const flip = (i: number) => {
    if (lock.current || peek || won) return;
    const c = deck[i];
    if (c.matched || open.includes(i)) return;
    if (!started) setStarted(true);
    sfx('flip');
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;
    const m = moves + 1;
    setMoves(m);
    const [a, b] = next;
    lock.current = true;
    if (deck[a].art === deck[b].art) {
      window.setTimeout(() => {
        sfx('match');
        const nd = deck.map((card, idx) => (idx === a || idx === b ? { ...card, matched: true } : card));
        setDeck(nd);
        setOpen([]);
        setFeedback({ ok: true, k: fbKey.current++ });
        lock.current = false;
        if (nd.every((x) => x.matched)) finish(m, seconds);
      }, 380);
    } else {
      window.setTimeout(() => {
        sfx('miss');
        setShake([a, b]);
        setFeedback({ ok: false, k: fbKey.current++ });
      }, 520);
      window.setTimeout(() => {
        setOpen([]);
        setShake([]);
        lock.current = false;
      }, 1050);
    }
  };

  useEffect(() => {
    if (!feedback) return;
    const id = window.setTimeout(() => setFeedback(null), 900);
    return () => window.clearTimeout(id);
  }, [feedback]);

  const restart = () => {
    sfx('whoosh');
    onRestart();
  };

  const rows = Math.ceil(deck.length / cfg.cols);
  const back = () => (started && !won ? setConfirmLeave(true) : onExit());

  return (
    <div className="game-screen memory">
      <GameHeader title={`${t.games.memory.name} · ${t.memory[level]}`} onBack={back}>
        <span className="stat"><small>{t.common.moves}</small><b>{moves}</b></span>
        <span className="stat"><small>{t.common.time}</small><b>{formatTime(seconds)}</b></span>
        <span className="stat"><small>♥</small><b>{t.memory.pairsLeft(cfg.pairs - matchedCount)}</b></span>
        <button className="icon-btn sm" onClick={restart} aria-label={t.memory.restart}><IconRefresh size={18} /></button>
      </GameHeader>

      <div className="memory-wrap">
        <div className="memory-grid" style={{ ['--cols' as string]: cfg.cols, ['--rows' as string]: rows }}>
          {deck.map((c, i) => {
            const faceUp = c.matched || open.includes(i);
            return (
              <motion.button
                key={c.key}
                className={`mcard ${faceUp ? 'up' : ''} ${c.matched ? 'matched' : ''} ${shake.includes(i) ? 'shake' : ''} ${peek ? 'peek' : ''}`}
                style={{ ['--d' as string]: `${i * 30}ms` }}
                onClick={() => flip(i)}
                aria-label={faceUp ? c.art : 'card'}
                initial={{ scale: 0, rotate: -12 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: i * 0.025, type: 'spring', stiffness: 300, damping: 18 }}
              >
                <span className="mcard-inner">
                  <span className="mcard-face mcard-back">
                    <svg viewBox="0 0 40 40" width="60%" aria-hidden="true">
                      <path d="M6 22 C5 12 12 6 20 6 C28 6 35 12 34 22 C28 25 12 25 6 22Z" fill="#fff" opacity=".85" />
                      <circle cx="14" cy="15" r="2.4" fill="#e7dcff" /><circle cx="24" cy="12" r="2" fill="#e7dcff" />
                      <path d="M14 24 C13 30 15 34 20 34 C25 34 27 30 26 24" fill="#fff" opacity=".85" />
                    </svg>
                  </span>
                  <span className="mcard-face mcard-front">
                    <ArtIcon id={c.art} size="78%" />
                  </span>
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {feedback && (
          <motion.div key={feedback.k} className={`float-feedback ${feedback.ok ? 'ok' : 'no'}`} initial={{ y: 20, opacity: 0, scale: 0.7 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -20, opacity: 0 }}>
            {feedback.ok ? `✿ ${t.memory.match}` : t.memory.tryAgain}
          </motion.div>
        )}
      </AnimatePresence>

      <WinScreen
        open={!!won}
        title={t.memory.winTitle}
        stars={won?.stars}
        earned={won?.stars}
        body={t.memory.winBody(moves, formatTime(seconds))}
        extra={won?.best ? <p className="new-best">★ {t.memory.newBest}</p> : undefined}
        primary={{ label: t.common.playAgain, onClick: restart }}
        secondary={{ label: t.memory.chooseLevel, onClick: onExit }}
      />
      <ConfirmModal
        open={confirmLeave}
        title={t.common.leaveTitle}
        body={t.common.leaveBody}
        confirmLabel={t.common.leave}
        cancelLabel={t.common.stay}
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => { setConfirmLeave(false); onExit(); }}
      />
    </div>
  );
}

export default function MemoryGame() {
  const { t, markPlayed, sfx } = useApp();
  const [level, setLevel] = useState<MemoryLevel | null>(() => {
    const q = getQuery('d');
    return q === 'easy' || q === 'normal' || q === 'hard' ? q : null;
  });
  useEffect(() => {
    if (level) markPlayed('memory');
    // only for a level picked from the game page link
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [round, setRound] = useState(0);
  if (!level) {
    return (
      <div className="game-screen">
        <GameHeader title={t.games.memory.name} onBack={() => navigate('/game/memory')} />
        <LevelSelect
          onPick={(l) => {
            sfx('pop');
            markPlayed('memory');
            setLevel(l);
          }}
        />
      </div>
    );
  }
  return <Board key={`${level}-${round}`} level={level} onExit={() => setLevel(null)} onRestart={() => setRound((r) => r + 1)} />;
}
