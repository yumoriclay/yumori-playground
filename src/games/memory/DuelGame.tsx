import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ConfirmModal } from '../../components/Modal';
import Yumori, { type Expression } from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { todayKey } from '../../services/progress';
import { CardBack, backOf } from './backs';
import { deckById, makeDeck } from './logic';
import { Brain, MOODS, SIZES, worth, type Mood } from './duelLogic';

export type DuelKind = 'yumori' | 'friend';
interface Player { name: string; art: string }
interface Setup { kind: DuelKind; size: number; mood: Mood; players: [Player, Player] }
const FACES = ['bunny', 'kitty', 'bear', 'fox', 'frog', 'duck'];
const MOOD_FACE: Record<Mood, Expression> = { sleepy: 'sleepy', cheery: 'happy', focused: 'wink' };

export default function DuelGame({ kind, onBack }: { kind: DuelKind; onBack: () => void }) {
  const { sfx, markPlayed } = useApp();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [round, setRound] = useState(0);
  if (!setup) return <DuelSetup kind={kind} onBack={onBack} onStart={(s) => { sfx('start'); markPlayed('memory'); setSetup(s); }} />;
  return <DuelBoard key={round} setup={setup} starter={(round % 2) as 0 | 1} onExit={() => setSetup(null)} onAgain={() => { sfx('start'); setRound((r) => r + 1); }} />;
}

function DuelSetup({ kind, onBack, onStart }: { kind: DuelKind; onBack: () => void; onStart: (s: Setup) => void }) {
  const { t, sfx, progress, update } = useApp();
  const T = t.memory.duel;
  const saved = progress.memory.duel;
  const [size, setSize] = useState(8);
  const [mood, setMood] = useState<Mood>('cheery');
  const [names, setNames] = useState<string[]>(saved?.names ?? ['', '']);
  const [faces, setFaces] = useState<string[]>(saved?.faces ?? ['bunny', 'kitty']);
  const start = () => {
    if (kind === 'friend') {
      const clean = names.map((n) => n.trim());
      update((p) => ({ ...p, memory: { ...p.memory, duel: { ...p.memory.duel, names: clean, faces } } }));
      onStart({ kind, size, mood, players: [{ name: clean[0] || T.player(1), art: faces[0] }, { name: clean[1] || T.player(2), art: faces[1] }] });
    } else onStart({ kind, size, mood, players: [{ name: T.you, art: 'heart' }, { name: 'Yumori', art: 'yumoriMini' }] });
  };
  return (
    <div className="game-screen">
      <GameHeader title={kind === 'yumori' ? T.vsTitle : T.twoTitle} onBack={onBack} />
      <div className="duel-setup">
        <p className="duel-how">{T.how}</p>
        {kind === 'yumori' ? (
          <div className="duel-moods" role="radiogroup" aria-label={T.moodTitle}>
            {(Object.keys(MOODS) as Mood[]).map((m) => (
              <button key={m} role="radio" aria-checked={mood === m} className={`card duel-mood ${mood === m ? 'on' : ''}`} onClick={() => { sfx('select'); setMood(m); }}>
                <Yumori expression={MOOD_FACE[m]} size={62} />
                <span><b>{T.moods[m].name}</b><small>{T.moods[m].desc}</small></span>
                <em>+{MOODS[m].stars} ★{saved?.wins?.[m] ? <small>{T.wins(saved.wins[m]!)}</small> : null}</em>
              </button>
            ))}
          </div>
        ) : [0, 1].map((k) => (
          <div key={k} className={`card duel-player p${k}`}>
            <input value={names[k]} maxLength={12} placeholder={T.player(k + 1)} aria-label={T.nameLabel(k + 1)} autoComplete="off" onChange={(e) => setNames(names.map((n, i) => (i === k ? e.target.value : n)))} />
            <div className="duel-faces" role="radiogroup" aria-label={T.faceLabel(k + 1)}>
              {FACES.map((f) => <button key={f} role="radio" aria-checked={faces[k] === f} aria-label={t.memory.duel.faces[f]} disabled={faces[1 - k] === f} className={faces[k] === f ? 'on' : ''} onClick={() => { sfx('pop'); setFaces(faces.map((x, i) => (i === k ? f : x))); }}><ArtIcon id={f} size={34} /></button>)}
            </div>
          </div>
        ))}
        <div className="segmented duel-size" role="group" aria-label={t.memory.chooseLevel}>
          {Object.keys(SIZES).map(Number).map((n) => <button key={n} className={size === n ? 'on' : ''} aria-pressed={size === n} onClick={() => { sfx('select'); setSize(n); }}>{t.memory.pairs(n)}</button>)}
        </div>
        <button className="btn btn-primary" onClick={start}>{T.start}</button>
      </div>
    </div>
  );
}

function DuelBoard({ setup, starter, onExit, onAgain }: { setup: Setup; starter: 0 | 1; onExit: () => void; onAgain: () => void }) {
  const { t, sfx, voice, progress, update, awardStars, claimReward, track } = useApp();
  const T = t.memory.duel;
  const { kind, size, mood, players } = setup;
  const solo = kind === 'yumori';
  const deck = deckById(progress.memory.deck);
  const [cards, setCards] = useState(() => makeDeck(size, progress.memory.deck));
  const [open, setOpen] = useState<number[]>([]);
  const [bad, setBad] = useState<number[]>([]);
  const [turn, setTurn] = useState<0 | 1>(starter);
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const [owner, setOwner] = useState<Record<number, 0 | 1>>({});
  const [says, setSays] = useState(T.turn[solo ? (starter ? 'yumori' : 'you') : 'name'](players[starter].name));
  const [face, setFace] = useState<Expression>('happy');
  const [leave, setLeave] = useState(false);
  const [won, setWon] = useState<null | { winner: 0 | 1; earned: number }>(null);
  /** bumps when the board is calm and someone may move */
  const [beat, setBeat] = useState(0);
  const busy = useRef(true);
  const run = useRef(0);
  const paid = useRef(false);
  const brain = useRef(new Brain(mood));
  const timers = useRef<number[]>([]);
  const later = useCallback((f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); }, []);
  useEffect(() => { const list = timers; const id = window.setTimeout(() => { busy.current = false; setBeat(1); }, 800); return () => { window.clearTimeout(id); list.current.forEach(window.clearTimeout); }; }, []);
  const bot = solo && turn === 1;

  const finish = (s: [number, number]) => {
    if (paid.current) return;
    paid.current = true;
    const winner: 0 | 1 = s[0] > s[1] ? 0 : 1;
    let earned = 0;
    if (solo) { earned = winner === 0 ? MOODS[mood].stars : 1; awardStars(earned); }
    else if (claimReward(`memoryTwo:${todayKey()}`, 2)) earned = 2;
    update((p) => {
      const d = p.memory.duel ?? {};
      return { ...p, memory: { ...p.memory, wins: p.memory.wins + (solo && winner === 1 ? 0 : 1), duel: solo ? (winner === 0 ? { ...d, wins: { ...d.wins, [mood]: (d.wins?.[mood] ?? 0) + 1 } } : d) : { ...d, two: (d.two ?? 0) + 1 } } };
    });
    track('memory');
    setFace(solo ? (winner === 0 ? 'surprised' : 'excited') : 'sparkle');
    setSays(T.over);
    later(() => { if (solo) voice(winner === 0 ? 'surprise' : 'laugh'); setWon({ winner, earned }); }, 900);
  };

  const flip = (i: number) => {
    const c = cards[i];
    if (c.matched || open.includes(i) || open.length > 1) return;
    sfx('flip');
    if (solo) brain.current.see(c);
    if (!open.length) { setOpen([i]); return; }
    const a = open[0];
    setOpen([a, i]);
    busy.current = true;
    if (solo) brain.current.fade();
    if (cards[a].art === c.art) {
      later(() => {
        run.current += 1;
        const s: [number, number] = [...score]; s[turn] += worth(c);
        sfx('match');
        if (c.golden) later(() => sfx('bonus'), 200); else if (run.current > 1) later(() => sfx('combo'), 160);
        const next = cards.map((x, k) => (k === a || k === i ? { ...x, matched: true } : x));
        setCards(next); setScore(s); setOwner((o) => ({ ...o, [a]: turn, [i]: turn })); setOpen([]);
        if (next.every((x) => x.matched)) { finish(s); return; }
        setSays(c.golden ? T.golden : bot ? T.yumoriHit[run.current % T.yumoriHit.length] : T.again(players[turn].name, solo));
        setFace(bot ? 'giggle' : solo ? 'surprised' : 'happy');
        later(() => { busy.current = false; setBeat((b) => b + 1); }, 650);
      }, 480);
    } else {
      later(() => { sfx('miss'); setBad([a, i]); setSays(bot ? T.yumoriMiss[beat % T.yumoriMiss.length] : T.miss); setFace(bot ? 'shy' : 'curious'); }, 560);
      later(() => {
        run.current = 0;
        const n: 0 | 1 = turn ? 0 : 1;
        setOpen([]); setBad([]); setTurn(n);
        sfx('switch');
        setSays(T.turn[solo ? (n ? 'yumori' : 'you') : 'name'](players[n].name));
        setFace(solo && n ? 'curious' : 'happy');
        later(() => { busy.current = false; setBeat((b) => b + 1); }, 420);
      }, 1500);
    }
  };

  // Yumori's own moves: a little think, a card, another think, another card
  const flipNow = useRef(flip);
  flipNow.current = flip;
  useEffect(() => {
    if (!bot || !beat || won || leave || busy.current || open.length > 1) return;
    const id = window.setTimeout(() => flipNow.current(open.length ? brain.current.second(cards, open[0]) : brain.current.first(cards)), open.length ? 850 : 750);
    return () => window.clearTimeout(id);
  }, [bot, beat, open, won, leave, cards]);

  const cols = SIZES[size];
  const lead = won?.winner ?? 0;
  return (
    <div className="game-screen memory">
      <GameHeader title={solo ? T.vsTitle : T.twoTitle} onBack={() => (won ? onExit() : setLeave(true))} />
      <div className="duel-score">
        {players.map((p, k) => (
          <div key={k} className={`duel-side p${k} ${turn === k && !won ? 'on' : ''}`} aria-current={turn === k}>
            {solo && k === 1 ? <Yumori expression={face} size={44} /> : <ArtIcon id={p.art} size={38} />}
            <span>{p.name}</span>
            <motion.b key={score[k]} initial={{ scale: 1.7 }} animate={{ scale: 1 }}>{score[k]}</motion.b>
          </div>
        ))}
      </div>
      <p className={`duel-says p${turn}`} aria-live="polite">{says}</p>
      <div className="memory-wrap adv-wrap">
        <div className={`memory-grid adv-grid duel-grid ${bot ? 'wait' : ''}`} style={{ ['--cols' as string]: cols, ['--rows' as string]: (size * 2) / cols, ['--b1' as string]: deck.back[0], ['--b2' as string]: deck.back[1] }}>
          {cards.map((c, i) => {
            const up = c.matched || open.includes(i);
            return (
              <motion.button key={c.key} className={`mcard ${up ? 'up' : ''} ${c.matched ? `matched own${owner[i]}` : ''} ${c.golden && up ? 'golden' : ''} ${bad.includes(i) ? 'shake' : ''}`} aria-label={up ? c.art : t.memory.cardLabel(i + 1)}
                onClick={() => { if (!bot && !busy.current && !won) flip(i); }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.02, type: 'spring', stiffness: 300, damping: 18 }}>
                <span className="mcard-inner">
                  <span className="mcard-face mcard-back"><CardBack id={backOf(progress)} /></span>
                  <span className="mcard-face mcard-front"><ArtIcon id={c.art} size="78%" /></span>
                </span>
                <AnimatePresence>{c.matched && <motion.span className="duel-tag" initial={{ scale: 0 }} animate={{ scale: 1 }}>{solo && owner[i] === 1 ? <ArtIcon id="yumoriMini" size={20} /> : <ArtIcon id={players[owner[i] ?? 0].art} size={20} />}</motion.span>}</AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      </div>
      <WinScreen
        open={!!won}
        expression={solo ? (lead === 0 ? 'love' : 'giggle') : 'sparkle'}
        title={solo ? (lead === 0 ? T.youWin : T.yumoriWins) : T.nameWins(players[lead].name)}
        body={solo ? (lead === 0 ? T.youWinBody : T.yumoriWinsBody) : T.nameWinsBody(players[1 - lead].name)}
        earned={won?.earned}
        extra={<p className="duel-final"><ArtIcon id={players[0].art} size={34} /><b>{score[0]} – {score[1]}</b><ArtIcon id={players[1].art} size={34} /></p>}
        primary={{ label: T.rematch, onClick: onAgain }}
        secondary={{ label: T.change, onClick: onExit }}
      />
      <ConfirmModal open={leave} title={t.common.leaveTitle} body={t.common.leaveBody} confirmLabel={t.common.leave} cancelLabel={t.common.stay} onCancel={() => setLeave(false)} onConfirm={onExit} />
    </div>
  );
}
