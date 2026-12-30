import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import Yumori from '../../components/Yumori';
import Celebration from '../../components/Celebration';
import { ArtIcon } from '../../assets/art/art';
import { todayKey } from '../../services/progress';
import { buzz } from '../../services/buzz';
import { DESIGNS, layerColor } from './designs';
import { LH, LayerSkin, PlateArt, SceneArt, TopperArt, fullLook } from './deco';
import { Jelly } from './jelly';

/** Cake orders: a guest asks for flavours from bottom to top. */
const FLAVOURS = [
  { id: 'strawberry', art: 'strawberry' }, { id: 'chocolate', art: 'cookie' }, { id: 'matcha', art: 'matcha' },
  { id: 'blueberry', art: 'blueberry' }, { id: 'lemon', art: 'lemonCandy' },
].map((f) => ({ ...f, d: DESIGNS.find((d) => d.id === f.id)! }));
const GUESTS = ['bunny', 'bear', 'kitty', 'fox', 'frog', 'duck', 'hedgehog', 'owl'];
const BASE_Y = 70;
const HEARTS = 3;
const paint = (f: number, kind = 'cake') => (f < 0 ? '#ffe7c4' : layerColor(FLAVOURS[f].d, kind, 0));
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
/** more flavours and taller cakes as more guests are served */
export const orderFor = (served: number) => {
  const kinds = Math.min(FLAVOURS.length, 3 + Math.floor(served / 3));
  const out: number[] = [];
  for (let i = 0; i < Math.min(7, 3 + Math.floor(served / 2)); i++) out.push(pick(Array.from({ length: kinds }, (_, k) => k).filter((k) => k !== out[i - 1])));
  return out;
};
interface L { x: number; w: number; f: number }

export default function OrderGame({ onExit }: { onExit: (again?: boolean) => void }) {
  const { t, sfx, voice, update, awardStars, track, progress, claimReward } = useApp();
  const O = t.stack.order;
  const look = fullLook(progress.stack.look);
  const calm = !!useReducedMotion();
  const field = useRef<HTMLDivElement>(null);
  const tower = useRef<HTMLDivElement>(null);
  const mover = useRef<HTMLDivElement>(null);
  const jelly = useRef<Jelly | null>(null);
  jelly.current ??= new Jelly(calm, look.kind);
  const [W, setW] = useState(0);
  const [served, setServed] = useState(0);
  const [guest, setGuest] = useState(() => pick(GUESTS));
  const [order, setOrder] = useState(() => orderFor(0));
  const [layers, setLayers] = useState<L[]>([]);
  const [flavour, setFlavour] = useState(0);
  const [hearts, setHearts] = useState(HEARTS);
  const [phase, setPhase] = useState<'play' | 'serve' | 'away' | 'end'>('play');
  const [say, setSay] = useState(O.hi[0]);
  const [spark, setSpark] = useState(0);
  const [chunks, setChunks] = useState<(L & { id: number; y: number; dir: number })[]>([]);
  const [over, setOver] = useState<{ best: boolean; earned: number; notes: string[] } | null>(null);
  const m = useRef({ x: 0, dir: 1, w: 0, run: false, wait: 0, f: 0, want: 0, kinds: 3, speed: 0, laid: 0, perfect: true, id: 0 });
  const timers = useRef<number[]>([]);
  const later = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); };
  useEffect(() => { const l = timers; return () => l.current.forEach(window.clearTimeout); }, []);

  const setF = (f: number) => { m.current.f = f; setFlavour(f); };
  /** another flavour; the one that is needed never stays away for more than a turn */
  const turnFlavour = useCallback(() => {
    const s = m.current;
    const others = Array.from({ length: s.kinds }, (_, k) => k).filter((k) => k !== s.f);
    const f = s.f !== s.want && s.wait >= 1 ? s.want : pick(others);
    s.wait = f === s.want ? 0 : s.wait + 1;
    setF(f);
  }, []);
  const ready = (width: number, w: number, want: number) => {
    const s = m.current;
    s.w = w; s.want = want; s.dir = Math.random() < 0.5 ? 1 : -1; s.x = s.dir === 1 ? 0 : width - w; s.run = true;
    if (mover.current) mover.current.style.opacity = '1';
    turnFlavour();
  };
  const begin = (width: number, n: number, o: number[]) => {
    const w = width * 0.5;
    setLayers([{ x: (width - w) / 2, w, f: -1 }]);
    m.current.perfect = true;
    m.current.kinds = Math.max(...o, Math.min(FLAVOURS.length, 3 + Math.floor(n / 3)) - 1) + 1;
    m.current.speed = width * Math.min(0.86, 0.4 + n * 0.035);
    setPhase('play');
    ready(width, w, o[0]);
  };
  useLayoutEffect(() => {
    const w = field.current!.clientWidth;
    setW(w);
    begin(w, 0, order);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => { if (tower.current) jelly.current!.bind([...tower.current.querySelectorAll<HTMLElement>('[data-jl]')]); }, [layers]);

  useEffect(() => {
    if (!W) return;
    let raf = 0, last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = m.current, j = jelly.current!;
      j.frame(dt);
      if (s.run) {
        s.x += s.dir * s.speed * dt;
        if (s.x + s.w > W) { s.x = W - s.w; s.dir = -1; turnFlavour(); } else if (s.x < 0) { s.x = 0; s.dir = 1; turnFlavour(); }
        if (mover.current) mover.current.style.transform = `translate(${s.x + j.top.x}px, ${j.top.y - (j.calm ? 0 : 12)}px)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [W, calm, turnFlavour]);

  const finish = () => {
    const best = served > (progress.stack.orders?.best ?? 0);
    let earned = served ? Math.min(8, 1 + Math.floor(served / 2)) : 0;
    const notes: string[] = [];
    if (served >= 3 && claimReward(`stackOrder:${todayKey()}`, 2)) { earned += 2; notes.push(O.daily); }
    update((p) => ({ ...p, stack: { ...p.stack, plays: p.stack.plays + 1, orders: { best: Math.max(p.stack.orders?.best ?? 0, served), served: (p.stack.orders?.served ?? 0) + served } } }));
    if (earned) awardStars(earned);
    if (m.current.laid) track('stack', m.current.laid);
    setPhase('end');
    later(() => { sfx(best ? 'record' : 'gameover'); setOver({ best, earned, notes }); }, 1100);
  };

  const drop = () => {
    const s = m.current, j = jelly.current!;
    if (!s.run || phase !== 'play') return;
    const top = layers[layers.length - 1];
    const k = layers.length;
    const left = Math.max(s.x, top.x), right = Math.min(s.x + s.w, top.x + top.w), side = s.x < top.x ? -1 : 1;
    const missed = right - left <= 4;
    if (missed || s.f !== s.want) {
      // it bounces off; the cake itself stays
      const tag = { x: s.x, w: s.w, f: s.f, y: k * LH, dir: side, id: ++s.id };
      setChunks((c) => [...c.slice(-4), tag]);
      setSay(pick(missed ? O.miss : O.wrong));
      sfx(missed ? 'thud' : 'wrong');
      buzz(35);
      j.shove(side * (missed ? 130 : 70)); j.thump(3);
      s.perfect = false;
      s.run = false;
      if (mover.current) mover.current.style.opacity = '0';
      setHearts(hearts - 1);
      if (hearts <= 1) { voice('surprise'); finish(); return; }
      later(() => ready(W, top.w, s.want), 500);
      return;
    }
    const perfect = Math.abs(s.x - top.x) <= Math.max(5, W * 0.015);
    // never thinner than a slice you can still aim at
    const w = perfect ? top.w : Math.max(W * 0.15, right - left);
    const x = perfect ? top.x : Math.max(top.x, Math.min(top.x + top.w - w, left));
    if (!perfect) {
      s.perfect = false;
      setChunks((c) => [...c.slice(-4), { x: side < 0 ? s.x : right, w: Math.max(6, s.w - (right - left)), f: s.f, y: k * LH, dir: side, id: ++s.id }]);
    } else setSpark(k);
    j.land(k, perfect ? 0 : side * 0.6);
    buzz(perfect ? 18 : 8);
    sfx(j.feel.sound);
    if (perfect) sfx('perfect', { pitch: 1 + k * 0.05 });
    s.laid += 1;
    setLayers([...layers, { x, w, f: s.f }]);
    if (k < order.length) { ready(W, w, order[k]); return; }
    // finished: the guest is delighted and the next one comes in
    s.run = false;
    setPhase('serve');
    const n = served + 1;
    setServed(n);
    const heal = s.perfect;
    if (heal) setHearts((h) => Math.min(HEARTS, h + 1));
    setSay(heal ? O.perfect : pick(O.yay));
    later(() => { j.thump(7); sfx('tada'); voice('yum'); }, 380);
    later(() => { setPhase('away'); sfx('whoosh'); }, 1900);
    later(() => {
      const o = orderFor(n);
      setOrder(o);
      setGuest((g) => pick(GUESTS.filter((q) => q !== g)));
      setSay(pick(O.hi));
      setSpark(0);
      sfx('bell');
      begin(W, n, o);
    }, 2500);
  };
  const dropRef = useRef(drop);
  dropRef.current = drop;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && !(e.target as HTMLElement)?.closest?.('button')) { e.preventDefault(); dropRef.current(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const face = (f: number) => (f < 0 ? null : <span className="so-badge"><ArtIcon id={FLAVOURS[f].art} size={22} /></span>);
  const body = (l: { w: number; f: number }, k: number) => <><LayerSkin w={l.w} k={k} fill={paint(l.f, look.kind)} kind={look.kind} shape={look.shape} cream={look.cream} stripe={l.f < 0 ? '#fff' : FLAVOURS[l.f].d.cream} sprinkles={look.sprinkle} />{face(l.f)}</>;
  const top = layers[layers.length - 1];
  const happy = phase === 'serve' || phase === 'away';

  return (
    <div className="game-screen stack-game">
      <GameHeader title={O.name} onBack={() => onExit()}>
        <span className="stat"><small>{O.served}</small><b>{served}</b></span>
        <span className="stat so-hearts" role="img" aria-label={O.hearts(hearts)}>{Array.from({ length: HEARTS }, (_, i) => (i < hearts ? <b key={i}>♥</b> : <i key={i}>♥</i>))}</span>
      </GameHeader>
      {happy && <Celebration key={served} count={16} />}
      <div className="stk-wrap">
        <div className={`stk-field zone-kitchen scene-${look.scene}`} ref={field} onPointerDown={(e) => { e.preventDefault(); drop(); }} role="button" tabIndex={0} aria-label={`${O.desc} ${O.hint}`}>
          <div className="stk-sky" aria-hidden="true"><div className="stk-sky-layer sky-kitchen on" /></div>
          {W > 0 && look.scene !== 'kitchen' && <svg className="stk-scene" viewBox="0 0 360 480" width={W} height={(W * 480) / 360} aria-hidden="true"><SceneArt id={look.scene} /></svg>}
          <motion.div className="so-cake" animate={{ x: phase === 'away' ? '110%' : 0 }} initial={false} transition={phase === 'away' ? { duration: 0.5, ease: 'easeIn' } : { duration: 0 }}>
            <div className="stk-tower" ref={tower}>
              {W > 0 && <svg className="stk-plate-art" style={{ left: W * 0.16, bottom: BASE_Y - 18 }} width={W * 0.68} height={24} viewBox={`0 0 ${W * 0.68} 24`} aria-hidden="true"><PlateArt id={look.plate} w={W * 0.68} /></svg>}
              {layers.map((l, i) => (
                <div key={`${served}-${i}`} data-jl className={`stk-layer ${i ? '' : 'base'}`} style={{ left: l.x, width: l.w, bottom: BASE_Y + i * LH }}>
                  {body(l, i)}
                  {i === spark && i > 0 && !calm && <span className="stk-spark"><i /><i /><i /><i /><i /><i /></span>}
                </div>
              ))}
              {happy && top && (
                <motion.svg className="stk-topper" viewBox="-32 -56 64 60" width={64} height={60} style={{ left: top.x + top.w / 2 - 32, bottom: BASE_Y + layers.length * LH - 5 }} initial={{ y: -110, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 13, delay: 0.15 }} aria-hidden="true">
                  <TopperArt id={look.topper} color="#ff8fa8" />
                </motion.svg>
              )}
            </div>
          </motion.div>
          {phase === 'play' && W > 0 && (
            <div ref={mover} className="stk-layer moving" style={{ left: 0, width: m.current.w, bottom: BASE_Y + layers.length * LH }} data-f={flavour}>{body({ w: m.current.w, f: flavour }, layers.length)}</div>
          )}
          <AnimatePresence>
            {chunks.map((c) => (
              <motion.div key={c.id} className="stk-layer chunk" style={{ left: c.x, width: c.w, bottom: BASE_Y + c.y }} initial={{ y: 0, rotate: 0, opacity: 1 }} animate={{ y: [0, -26, 420], rotate: c.dir * 70, x: c.dir * 60, opacity: [1, 1, 0] }} transition={{ duration: 1.1, times: [0, 0.2, 1] }}>{body(c, 1)}</motion.div>
            ))}
          </AnimatePresence>
          <div className="so-card" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.div key={guest} initial={{ x: -80, opacity: 0 }} animate={{ x: 0, opacity: 1, y: happy && !calm ? [0, -12, 0, -12, 0] : 0 }} exit={{ x: -80, opacity: 0 }} transition={{ duration: happy ? 0.8 : 0.3 }}><ArtIcon id={guest} size={60} /></motion.div>
            </AnimatePresence>
            <div>
              <p>{say}</p>
              <div className="so-list">{order.map((f, i) => <span key={i} data-f={f} className={i < layers.length - 1 ? 'ok' : i === layers.length - 1 && phase === 'play' ? 'now' : ''} style={{ background: paint(f, look.kind) }}><ArtIcon id={FLAVOURS[f].art} size={24} /></span>)}</div>
            </div>
          </div>
          {served === 0 && layers.length < 3 && phase === 'play' && <div className="stk-tap so-hint">{O.hint}</div>}
          <div className="stk-yumori"><Yumori expression={happy ? 'love' : phase === 'end' ? 'surprised' : 'happy'} size={74} alive={false} /></div>
        </div>
      </div>
      <WinScreen
        open={!!over} title={over?.best ? t.catcher.newRecord : O.done} body={O.result(served, m.current.laid)} earned={over?.earned}
        extra={over?.notes.length ? <ul className="stk-extras">{over.notes.map((x) => <li key={x}>{x}</li>)}</ul> : undefined}
        expression={over?.best ? 'sparkle' : 'giggle'}
        primary={{ label: t.common.playAgain, onClick: () => onExit(true) }} secondary={{ label: t.common.menu, onClick: () => onExit() }}
      />
    </div>
  );
}
