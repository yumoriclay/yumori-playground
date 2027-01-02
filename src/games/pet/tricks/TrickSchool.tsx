import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import Yumori from '../../../components/Yumori';
import { ArtIcon } from '../../../assets/art/art';
import { IconBack, IconLock } from '../../../components/Icons';
import { buzz } from '../../../services/buzz';
import TrickStage, { Glyph, type Clothes, type StageHandle } from './TrickStage';
import { GRADES, LEARNED, SHOW_NEEDS, TRICKS, byGesture, gradeOf, learnedIds, type GestureId, type TrickId, type TrickSave } from './trickData';
import './tricks.css';

interface Props {
  tricks: TrickSave;
  clothes: Clothes;
  /** one good practice run; the home adds it to the save */
  onRep: (id: TrickId) => void;
  onShow: (score: number, max: number) => { xp: number; care: number };
  onClose: () => void;
}

/** Trick school: teach Yumori with finger movements, then perform together. */
export default function TrickSchool(p: Props) {
  const { t, sfx } = useApp();
  const T = t.pet.tricks;
  const [show, setShow] = useState(0);
  return (
    <motion.div className={`pet-activity tk ${show ? 'night' : ''}`} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} role="dialog" aria-label={T.title}>
      <header className="pet-act-head">
        <button className="icon-btn sm" onClick={() => { sfx('tap'); if (show) setShow(0); else p.onClose(); }} aria-label={show ? T.toSchool : t.pet.play.back}><IconBack size={18} /></button>
        <h2>{show ? T.stage : T.title}</h2>
        <span className="pet-act-best">{p.tricks.best > 0 ? t.pet.play.best(p.tricks.best) : ''}</span>
      </header>
      {show ? <Show key={show} {...p} onAgain={() => setShow((n) => n + 1)} onSchool={() => setShow(0)} /> : <Lesson {...p} onStage={() => { sfx('start'); setShow(1); }} />}
    </motion.div>
  );
}

// ---------------- lessons ----------------

function Lesson({ tricks, clothes, onRep, onStage }: Props & { onStage: () => void }) {
  const { t, sfx } = useApp();
  const T = t.pet.tricks;
  const stage = useRef<StageHandle>(null);
  const known = learnedIds(tricks);
  const open = (id: TrickId) => known.length >= TRICKS.find((k) => k.id === id)!.needs || !!tricks.reps[id];
  const [sel, setSel] = useState<TrickId>(() => TRICKS.find((k) => open(k.id) && !gradeOf(tricks.reps[k.id]))?.id ?? 'jump');
  const [msg, setMsg] = useState('');
  const [guide, setGuide] = useState(true);
  const queued = useRef<GestureId | null>(null);
  const timer = useRef(0);
  const act = useRef<(g: GestureId | null) => void>(() => undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const def = TRICKS.find((k) => k.id === sel)!;
  const reps = tricks.reps[sel] ?? 0;
  const grade = gradeOf(reps);
  const next = GRADES[grade];

  act.current = (g) => {
    const s = stage.current;
    if (!s) return;
    if (s.left() > 0.25) {
      // remembered, and done as soon as this trick is over
      if (g) {
        queued.current = g;
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => { const q = queued.current; queued.current = null; act.current(q); }, s.left() * 1000 - 200);
      }
      return;
    }
    const id = g && byGesture(g);
    if (!id || (id !== sel && !known.includes(id))) {
      setMsg(T.follow);
      setGuide(true);
      s.face('curious');
      sfx('wrong');
      return;
    }
    const had = tricks.reps[id] ?? 0;
    const now = had + 1;
    const how = now === 1 ? 0 : now < LEARNED ? 1 : 2;
    const len = s.play(id, how, gradeOf(now));
    buzz(14);
    setGuide(false);
    setMsg('');
    onRep(id);
    if (gradeOf(now) > gradeOf(had)) {
      window.setTimeout(() => {
        if (!stage.current) return;
        sfx('tada');
        stage.current.burst('★', 6);
        setMsg(gradeOf(now) === 1 ? T.learned(T.names[id]) : T.graded(T.names[id], T.grades[gradeOf(now)]));
      }, len * 1000);
    } else setMsg(now < LEARNED ? T.tries[now - 1] : T.praise[now % T.praise.length]);
  };

  return (
    <>
      <p className="tk-msg" aria-live="polite">{msg || T.tips[def.gesture]}</p>
      <TrickStage ref={stage} clothes={clothes} guide={guide ? def.gesture : null} label={T.stageLabel} onGesture={(g) => act.current(g)} />
      <div className="tk-now">
        <Glyph id={def.gesture} size={38} />
        <div>
          <strong>{T.names[sel]} {grade > 0 && <em>{T.grades[grade]}</em>}</strong>
          <small>{T.tips[def.gesture]}</small>
          <span className="tk-bar"><i style={{ width: `${next ? Math.min(100, (reps / next) * 100) : 100}%` }} /></span>
        </div>
        <button className="btn btn-small btn-soft" onClick={() => { sfx('tap'); setMsg(''); setGuide((v) => !v); }} aria-pressed={guide}>{T.showMe}</button>
      </div>
      <div className="tk-list" role="radiogroup" aria-label={T.title}>
        {TRICKS.map((k) => {
          const can = open(k.id);
          const gr = gradeOf(tricks.reps[k.id]);
          return (
            <button key={k.id} role="radio" aria-checked={sel === k.id} className={`tk-card ${sel === k.id ? 'on' : ''} ${can ? '' : 'locked'}`}
              onClick={() => { if (!can) { sfx('wrong'); setMsg(T.locked(k.needs)); return; } sfx('select'); setSel(k.id); setMsg(''); setGuide(true); }}>
              {can ? <Glyph id={k.gesture} /> : <IconLock size={22} />}
              <span>{T.names[k.id]}</span>
              <small aria-hidden="true">{can ? [0, 1, 2].map((i) => <i key={i} className={i < gr ? 'on' : ''}>★</i>) : `${known.length}/${k.needs}`}</small>
            </button>
          );
        })}
      </div>
      <button className="btn btn-primary tk-go" disabled={known.length < SHOW_NEEDS} onClick={onStage}>{known.length < SHOW_NEEDS ? T.needMore(SHOW_NEEDS - known.length) : T.goStage}</button>
    </>
  );
}

// ---------------- the show ----------------

const CROWD = ['bunny', 'bear', 'kitty', 'fox', 'frog', 'hedgehog'];
const TURNS = 8;
const WAIT = 6500;
const FREE = 9000;
const ENCORE = 4;

type Phase = 'open' | 'hello' | 'ask' | 'act' | 'free' | 'bow' | 'done';

function Show({ tricks, clothes, onShow, onAgain, onSchool }: Props & { onAgain: () => void; onSchool: () => void }) {
  const { t, sfx, voice } = useApp();
  const T = t.pet.tricks;
  const stage = useRef<StageHandle>(null);
  const [known] = useState(() => learnedIds(tricks));
  // with few tricks the encore is shorter, so the best result stays possible
  const MAX = TURNS * 3 + Math.min(ENCORE, known.length) * 2;
  const [phase, setPhase] = useState<Phase>('open');
  const [turn, setTurn] = useState(0);
  const [want, setWant] = useState<{ id: TrickId; who: number } | null>(null);
  const [score, setScore] = useState(0);
  const [msg, setMsg] = useState<{ s: string; n: number; good: boolean } | null>(null);
  const [hop, setHop] = useState<{ n: number; who: number | 'all' }>({ n: 0, who: -1 });
  const [encore, setEncore] = useState<TrickId[]>([]);
  const [reward, setReward] = useState<{ xp: number; care: number } | null>(null);
  const S = useRef({ phase: 'open' as Phase, turn: 0, want: null as { id: TrickId; who: number } | null, since: 0, score: 0, row: 0, encore: [] as TrickId[], recent: [] as TrickId[], queue: null as GestureId | null });
  const timers = useRef<number[]>([]);
  const wait = useRef(0);
  const fns = useRef({ onShow, sfx, voice });
  fns.current = { onShow, sfx, voice };
  const later = (fn: () => void, ms: number) => { const id = window.setTimeout(fn, ms); timers.current.push(id); return id; };
  const say = (s: string, good = true) => setMsg((m) => ({ s, n: (m?.n ?? 0) + 1, good }));
  const go = (p: Phase) => { S.current.phase = p; setPhase(p); };
  const add = (n: number) => { S.current.score += n; setScore(S.current.score); };

  const ask = () => {
    const s = S.current;
    if (s.turn >= TURNS) {
      setWant(s.want = null);
      go('free');
      s.recent = [];
      say(T.encore);
      wait.current = later(finale, FREE);
      return;
    }
    s.turn++;
    setTurn(s.turn);
    const pool = known.filter((k) => k !== s.want?.id);
    const who = (Math.floor(Math.random() * 5) + 1 + (s.want?.who ?? 0)) % CROWD.length;
    s.want = { id: pool[Math.floor(Math.random() * pool.length)], who };
    s.since = performance.now();
    setWant(s.want);
    go('ask');
    fns.current.sfx('pop');
    wait.current = later(() => {
      // too slow: no harm done, the crowd giggles along
      s.row = 0;
      go('act');
      setWant(null);
      stage.current?.face('shy');
      fns.current.voice('shy');
      say(T.late, false);
      later(ask, 1300);
    }, WAIT);
  };

  const finale = () => {
    const s = S.current;
    if (s.phase === 'bow' || s.phase === 'done') return;
    window.clearTimeout(wait.current);
    go('bow');
    later(() => {
      stage.current?.play('bow', 2, 3);
      setHop((h) => ({ n: h.n + 1, who: 'all' }));
      fns.current.sfx('clapBig');
      say(T.thanks);
    }, 500);
    later(() => { go('done'); setReward(fns.current.onShow(s.score, MAX)); fns.current.sfx('win'); }, 3900);
  };

  const perform = (g: GestureId | null) => {
    const s = S.current;
    if (!g) { if (s.phase === 'ask' || s.phase === 'free') say(T.unclear, false); return; }
    const id = byGesture(g);
    if (s.phase === 'ask' && s.want) {
      if (!known.includes(id)) { say(T.unclear, false); return; }
      window.clearTimeout(wait.current);
      const right = id === s.want.id;
      const quick = performance.now() - s.since < 2800;
      const fresh = !s.recent.includes(id);
      const len = stage.current?.play(id, 2, gradeOf(tricks.reps[id])) ?? 1;
      s.recent = [id, ...s.recent].slice(0, 2);
      buzz(12);
      go('act');
      const who = s.want.who;
      setWant(null);
      later(() => {
        if (right) {
          s.row++;
          add(quick ? 3 : 2);
          say(s.row >= 3 ? T.row(s.row) : quick ? T.quick : T.right);
          setHop((h) => ({ n: h.n + 1, who: s.row >= 3 ? 'all' : who }));
          fns.current.sfx('clap');
        } else {
          s.row = 0;
          if (fresh) add(1);
          say(fresh ? T.surprise : T.other, fresh);
          fns.current.sfx(fresh ? 'sparkle' : 'miss');
        }
      }, len * 1000 - 250);
      later(ask, len * 1000 + 650);
      return;
    }
    if (s.phase === 'free') {
      if (!known.includes(id)) { say(T.unclear, false); return; }
      const left = stage.current?.left() ?? 0;
      if (left > 0.25) { s.queue = g; later(() => { const q = s.queue; s.queue = null; if (q) perform(q); }, left * 1000 - 220); return; }
      stage.current?.play(id, 2, gradeOf(tricks.reps[id]));
      buzz(12);
      if (s.encore.includes(id)) return;
      s.encore = [...s.encore, id];
      setEncore(s.encore);
      add(2);
      setHop((h) => ({ n: h.n + 1, who: 'all' }));
      // everybody has seen enough: on to the bow, after this trick is over
      if (s.encore.length >= Math.min(ENCORE, known.length)) { window.clearTimeout(wait.current); wait.current = later(finale, (stage.current?.left() ?? 1) * 1000 + 300); }
    }
  };

  useEffect(() => {
    later(() => { go('hello'); fns.current.sfx('whoosh'); }, 500);
    later(() => { say(T.welcome); stage.current?.play('cheer', 2); }, 1300);
    later(ask, 3200);
    const all = timers.current;
    return () => all.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const asked = want && TRICKS.find((k) => k.id === want.id)!;
  return (
    <div className="tk-show">
      <div className="tk-top">
        <span>{phase === 'free' || phase === 'bow' ? T.encoreShort : `${Math.max(1, turn)}/${TURNS}`}</span>
        <span className="tk-joy"><i style={{ width: `${Math.min(100, (score / MAX) * 100)}%` }} /></span>
        <strong>{score}</strong>
      </div>
      <TrickStage ref={stage} clothes={clothes} guide={null} label={T.stageLabel} onGesture={perform}>
        <div className="tk-lights" aria-hidden="true">{[0, 1, 2, 3, 4, 5, 6].map((i) => <i key={i} />)}</div>
        <div className={`tk-curtain l ${phase === 'open' || phase === 'done' ? '' : 'open'}`} aria-hidden="true" />
        <div className={`tk-curtain r ${phase === 'open' || phase === 'done' ? '' : 'open'}`} aria-hidden="true" />
        <AnimatePresence>
          {msg && phase !== 'done' && <motion.p key={msg.n} className={`tk-say ${msg.good ? '' : 'soft'}`} initial={{ opacity: 0, scale: 0.7, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} aria-live="polite">{msg.s}</motion.p>}
        </AnimatePresence>
        {phase === 'bow' && <div className="tk-flowers" aria-hidden="true">{['rose', 'tulip', 'daisy', 'flower', 'heart', 'tulip', 'flower', 'daisy', 'heart'].map((a, i) => <span key={i} style={{ left: `${8 + i * 10.5}%`, animationDelay: `${0.5 + (i * 0.37) % 1.3}s`, '--to': `${(i % 3) * 7 - 6}px` } as React.CSSProperties}><ArtIcon id={a === 'rose' ? 'flower' : a} size={30} /></span>)}</div>}
      </TrickStage>
      <div className="tk-ask">
        {asked && phase === 'ask' ? (
          <motion.div key={turn} className="tk-wish" initial={{ opacity: 0, y: 12, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }}>
            <Glyph id={asked.gesture} size={40} />
            <strong>{T.names[asked.id]}</strong>
            <span className="tk-time"><i style={{ animationDuration: `${WAIT}ms` }} /></span>
          </motion.div>
        ) : phase === 'free' ? (
          <div className="tk-wish free">
            <div className="tk-enc">{known.map((id) => <span key={id} className={encore.includes(id) ? 'on' : ''}><Glyph id={TRICKS.find((k) => k.id === id)!.gesture} size={28} /></span>)}</div>
            <span className="tk-time"><i style={{ animationDuration: `${FREE}ms` }} /></span>
          </div>
        ) : null}
      </div>
      <div className="tk-crowd" aria-hidden="true">
        {CROWD.map((a, i) => <span key={`${a}${hop.who === i || hop.who === 'all' ? hop.n : ''}`} className={`${hop.who === i || hop.who === 'all' ? 'hop' : ''} ${want?.who === i ? 'asking' : ''}`} style={{ animationDelay: `${(i % 3) * 0.06}s` }}><ArtIcon id={a} size={58} /></span>)}
      </div>
      {phase === 'done' && reward && (
        <motion.div className="tk-result" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }}>
          <Yumori expression="sparkle" size={104} under={clothes.under} over={clothes.over} hat={clothes.hat} />
          <h3>{T.results[score >= MAX * 0.75 ? 2 : score >= MAX * 0.4 ? 1 : 0]}</h3>
          <p className="pet-act-score">{t.pet.play.score(score)}</p>
          <p className="pet-act-reward">{t.pet.play.reward(reward.xp, reward.care)}</p>
          <div className="pet-act-actions">
            <button className="btn btn-primary" onClick={() => { sfx('start'); onAgain(); }}>{T.again}</button>
            <button className="btn btn-soft" onClick={() => { sfx('tap'); onSchool(); }}>{T.toSchool}</button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
