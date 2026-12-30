import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import Yumori from '../../components/Yumori';
import { IconLock } from '../../components/Icons';
import '../catcher/catcher.css'; // shared item grid (.sc-baskets, .sc-best)
import './stack.css';
import CakeStudio from './CakeStudio';
import { LH, LayerSkin, MittIcon, PlateArt, SceneArt, SHOW_LAYERS, TopperArt, TowerArt, fullLook } from './deco';
import { saveSvgPhoto } from '../../services/photo';
import { DESIGNS, layerColor } from './designs';
import { Jelly } from './jelly';
import OrderGame from './OrderGame';
import { buzz } from '../../services/buzz';
import Celebration from '../../components/Celebration';
import { ArtIcon } from '../../assets/art/art';
import { todayKey } from '../../services/progress';
export const CHALLENGES = [
  { id: 'tiny', goal: 10, width: 0.36, speed: 1, needBest: 8 },
  { id: 'speedy', goal: 12, width: 0.6, speed: 1.6, needBest: 0 },
  { id: 'perfect5', goal: 5, width: 0.6, speed: 1.1, needBest: 0 },
  { id: 'windy', goal: 12, width: 0.6, speed: 1.05, needBest: 0 },
  { id: 'tower25', goal: 25, width: 0.62, speed: 1, needBest: 0 },
] as const;

/** the sky changes as the tower climbs */
export const ZONES = [
  { id: 'kitchen', at: 0 },
  { id: 'clouds', at: 12 },
  { id: 'sunset', at: 25 },
  { id: 'space', at: 40 },
] as const;
const zoneFor = (h: number) => [...ZONES].reverse().find((z) => h >= z.at)!.id;

/** today's tower goal for Classic: the same for everyone, 12–20 layers */
export const dailyGoal = (day = todayKey()) => 12 + ([...day].reduce((a, c) => a * 7 + c.charCodeAt(0), 3) % 9);
const MAX_BERRIES = 3;
type ChallengeId = (typeof CHALLENGES)[number]['id'];
type Mode = 'classic' | 'order' | ChallengeId;

/** items that help in Classic: they ride on a layer, landing it catches them */
const HELPERS = ['cream', 'clock', 'glove'] as const;
type Helper = (typeof HELPERS)[number];
const NO_HELPERS: Record<Helper, boolean> = { cream: false, clock: false, glove: false };
const CLOCK_SECS = 6;
const HelperIcon = ({ id, size }: { id: Helper; size: number }) => (id === 'glove' ? <MittIcon size={size} /> : <ArtIcon id={id} size={size} />);

interface Layer {
  x: number; // left (px)
  w: number;
  k: number;
}

interface Chunk {
  id: number;
  x: number;
  y: number;
  w: number;
  k: number;
  dir: number;
}

function Game({ mode, design, onExit }: { mode: Mode; design: string; onExit: (again?: boolean) => void }) {
  const { t, sfx, voice, update, awardStars, track, progress, claimReward, pushToast } = useApp();
  const look = fullLook(progress.stack.look);
  const calm = !!useReducedMotion();
  const jelly = useRef<Jelly | null>(null);
  jelly.current ??= new Jelly(calm, look.kind);
  const towerRef = useRef<HTMLDivElement>(null);
  const bestBefore = useRef(progress.stack.best);
  const showResult = useRef<(() => void) | null>(null);
  const [spark, setSpark] = useState(0);
  const photoRef = useRef<SVGSVGElement>(null);
  const [finale, setFinale] = useState(false);
  const [rider, setRider] = useState<Helper | null>(null);
  const [held, setHeld] = useState(NO_HELPERS);
  const [slow, setSlow] = useState(0);
  const helperAt = useRef(4 + Math.floor(Math.random() * 3));
  const slowUntil = useRef(0);
  const fieldRef = useRef<HTMLDivElement>(null);
  const moverRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(0);
  const [H, setH] = useState(0);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [streak, setStreak] = useState(0);
  const [flash, setFlash] = useState<{ k: number; text: string } | null>(null);
  const [over, setOver] = useState<null | { height: number; best: boolean; earned: number; cleared: boolean; bestStreak: number }>(null);
  const [falling, setFalling] = useState(false);
  const [party, setParty] = useState(0);
  const [berryOn, setBerryOn] = useState(false);
  const [extras, setExtras] = useState<string[]>([]);
  const berries = useRef({ got: 0, next: 5 + Math.floor(Math.random() * 3) });
  const ch = CHALLENGES.find((c) => c.id === mode);
  const d = DESIGNS.find((x) => x.id === design) ?? DESIGNS[0];
  const mv = useRef({ x: 0, dir: 1, w: 0, speed: 0, running: false, bestStreak: 0, streak: 0, ended: false });
  const chunkId = useRef(0);

  useLayoutEffect(() => {
    const el = fieldRef.current!;
    const w = el.clientWidth;
    setW(w);
    setH(el.clientHeight);
    const baseW = w * (ch?.width ?? 0.6);
    setLayers([{ x: (w - baseW) / 2, w: baseW, k: 0 }]);
    mv.current.w = baseW;
    mv.current.x = 0;
    mv.current.speed = w * 0.42 * (ch?.speed ?? 1);
    mv.current.running = true;
  }, [ch]);

  useLayoutEffect(() => {
    if (towerRef.current) jelly.current!.bind([...towerRef.current.querySelectorAll<HTMLElement>('[data-jl]')]);
  }, [layers]);

  // slider loop (moves the next layer back and forth)
  useEffect(() => {
    if (!W) return;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const m = mv.current;
      const j = jelly.current!;
      j.frame(dt);
      if (m.running) {
        // windy: gusts push the layer faster and slower
        const gust = mode === 'windy' ? 0.45 + 0.95 * (0.5 + 0.5 * Math.sin(now / 330)) : 1;
        // slow clock: half speed for a few seconds
        const calm = now < slowUntil.current ? 0.5 : 1;
        m.x += m.dir * m.speed * gust * calm * dt;
        if (m.x + m.w > W) {
          m.x = W - m.w;
          m.dir = -1;
        } else if (m.x < 0) {
          m.x = 0;
          m.dir = 1;
        }
        if (moverRef.current) moverRef.current.style.transform = `translate(${m.x + j.top.x}px, ${j.top.y - (j.calm ? 0 : 12)}px)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [W, mode, calm]);

  const end = useCallback(
    (height: number, cleared: boolean) => {
      const m = mv.current;
      if (m.ended) return;
      m.ended = true;
      m.running = false;
      slowUntil.current = 0;
      setSlow(0);
      setFinale(true);
      const prevBest = progress.stack.best;
      const best = mode === 'classic' && height > prevBest;
      let earned = Math.floor(height / 5) + (m.bestStreak >= 3 ? 1 : 0) + (best && prevBest > 0 ? 1 : 0) + (height > 0 ? 1 : 0);
      if (cleared && claimReward(`stack:ch:${mode}`, 3)) earned += 3;
      const notes: string[] = [];
      const got = berries.current.got;
      if (got) {
        earned += got;
        notes.push(t.stack.berriesNote(got));
      }
      if (mode === 'classic' && height >= dailyGoal() && claimReward(`stackDaily:${todayKey()}`, 2)) {
        earned += 2;
        notes.push(t.stack.dailyNote);
      }
      if (height >= ZONES[1].at) notes.push(t.stack.reached(t.stack.zones[zoneFor(height)]));
      setExtras(notes);
      update((p) => ({
        ...p,
        stack: {
          ...p.stack,
          best: mode === 'classic' ? Math.max(p.stack.best, height) : p.stack.best,
          bestStreak: Math.max(p.stack.bestStreak, m.bestStreak),
          plays: p.stack.plays + 1,
          berries: (p.stack.berries ?? 0) + got,
          tallest: Math.max(p.stack.tallest ?? 0, height),
          challenges: cleared && !p.stack.challenges.includes(mode) ? [...p.stack.challenges, mode] : p.stack.challenges,
        },
      }));
      awardStars(earned);
      track('stack', height);
      // the camera steps back to admire the whole tower; a tap skips ahead
      const long = height >= 6 && !calm;
      const good = cleared || best;
      showResult.current = () => { showResult.current = null; setOver({ height, best, earned, cleared, bestStreak: m.bestStreak }); };
      window.setTimeout(() => sfx(good ? 'record' : 'gameover'), long ? 2100 : 500);
      if (long) {
        window.setTimeout(() => sfx('whoosh'), 500);
        window.setTimeout(() => { jelly.current?.thump(9); jelly.current?.shove(170); if (good) setParty((x) => x + 1); }, 2050);
      }
      window.setTimeout(() => showResult.current?.(), long ? 3900 : 1300);
    },
    [awardStars, calm, claimReward, mode, progress.stack.best, sfx, t, track, update],
  );

  const drop = useCallback(() => {
    const m = mv.current;
    const j = jelly.current!;
    if (!m.running || m.ended || !layers.length) return;
    const top = layers[layers.length - 1];
    const x = m.x, w = m.w;
    const left = Math.max(x, top.x);
    const right = Math.min(x + w, top.x + top.w);
    const overlap = right - left;
    const k = layers.length;
    const yFromBottom = k * LH;
    if (overlap <= 4 && held.glove) {
      // the oven glove catches the layer: try again from the edge
      setHeld((h) => ({ ...h, glove: false }));
      m.streak = 0;
      setStreak(0);
      m.dir = x < top.x ? 1 : -1;
      m.x = m.dir === 1 ? 0 : W - m.w;
      sfx('boing');
      j.shove(-m.dir * 120);
      voice('happy');
      setFlash({ k, text: t.stack.helperUsed.glove });
      return;
    }
    if (overlap <= 4) {
      // missed: the layer tumbles down
      m.running = false;
      setChunks((c) => [...c, { id: ++chunkId.current, x, y: yFromBottom, w, k, dir: x < top.x ? -1 : 1 }]);
      setFalling(true);
      setBerryOn(false);
      setRider(null);
      sfx('collapse');
      buzz(40);
      j.shove(x < top.x ? -260 : 260);
      voice('surprise');
      end(layers.length - 1, false);
      return;
    }
    const offset = Math.abs(x - top.x);
    const perfect = offset <= Math.max(4, W * 0.012);
    let nx = left, nw = overlap;
    j.land(k, perfect ? 0 : ((x < top.x ? -1 : 1) * Math.min(1, 0.25 + (w - overlap) / 50)));
    buzz(perfect ? 18 : 8);
    if (perfect) setSpark(k);
    if (perfect) {
      nx = top.x;
      nw = top.w;
      m.streak += 1;
      m.bestStreak = Math.max(m.bestStreak, m.streak);
      // a perfect streak lets the cake grow back a little
      if (m.streak % 3 === 0) {
        const base = W * (ch?.width ?? 0.6);
        const grow = Math.min(base - nw, 10);
        nx -= grow / 2;
        nw += grow;
      }
      if (look.kind !== 'cake') sfx(j.feel.sound);
      sfx('perfect', { pitch: 1 + Math.min(0.6, m.streak * 0.06) });
      if (m.streak >= 3) sfx('combo');
      setFlash({ k, text: m.streak >= 2 ? `${t.stack.perfect} ×${m.streak}` : t.stack.perfect });
    } else {
      m.streak = 0;
      sfx(j.feel.sound);
      const cutX = x < top.x ? x : right;
      const cutW = w - overlap;
      setChunks((c) => [...c.slice(-6), { id: ++chunkId.current, x: cutX, y: yFromBottom, w: cutW, k, dir: x < top.x ? -1 : 1 }]);
      if (nw < W * 0.12) {
        sfx('wobble');
        setFlash({ k, text: t.stack.wobbly });
      }
    }
    setStreak(m.streak);
    // a golden strawberry was riding on this layer
    if (berryOn) {
      berries.current.got += 1;
      setBerryOn(false);
      window.setTimeout(() => sfx('bonus'), 90);
      setFlash({ k, text: t.stack.berry });
    }
    // a helper was riding on this layer
    if (rider) {
      setHeld((h) => ({ ...h, [rider]: true }));
      setRider(null);
      window.setTimeout(() => sfx('bonus'), 90);
      setFlash({ k, text: t.stack.helperGot[rider] });
    }
    const height0 = k;
    if (height0 % 10 === 0) {
      setParty((x) => x + 1);
      window.setTimeout(() => sfx('tada'), 120);
      setFlash({ k, text: t.stack.milestone(height0) });
    }
    if (ZONES.some((z) => z.at === height0 && z.at > 0)) {
      window.setTimeout(() => sfx('sparkle'), 200);
      setFlash({ k, text: t.stack.zoneHello[zoneFor(height0)] });
    }
    const next = [...layers, { x: nx, w: nw, k }];
    setLayers(next);
    const height = next.length - 1;
    // challenge goals
    if (ch && ((ch.id === 'perfect5' && m.streak >= ch.goal) || (ch.id !== 'perfect5' && height >= ch.goal))) {
      sfx('tada');
      end(height, true);
      return;
    }
    // next slider: same width as the new top, a little faster
    m.w = nw;
    m.speed = Math.min(W * 1.3, m.speed * 1.035);
    m.dir = Math.random() < 0.5 ? 1 : -1;
    m.x = m.dir === 1 ? 0 : W - nw;
    if (berries.current.got + (berryOn ? 1 : 0) < MAX_BERRIES && k + 1 >= berries.current.next) {
      berries.current.next = k + 1 + 6 + Math.floor(Math.random() * 4);
      setBerryOn(true);
    } else if (mode === 'classic' && k + 1 >= helperAt.current) {
      const free = HELPERS.filter((h) => !held[h] && h !== rider);
      if (free.length) {
        helperAt.current = k + 1 + 5 + Math.floor(Math.random() * 4);
        setRider(free[Math.floor(Math.random() * free.length)]);
      }
    }
    if (nw < 6) {
      m.running = false;
      setFalling(true);
      sfx('collapse');
      end(height, false);
    }
  }, [W, ch, end, layers, sfx, t, voice, berryOn, rider, held, mode, look.kind]);

  const applyHelper = (id: Helper) => {
    const m = mv.current;
    if (!held[id] || !m.running || m.ended || id === 'glove') return;
    const k = layers.length - 1;
    if (id === 'cream') {
      const top = layers[k];
      const base = W * (ch?.width ?? 0.6);
      if (top.w >= base - 1) {
        sfx('select');
        setFlash({ k, text: t.stack.creamFull });
        return;
      }
      const w = Math.min(base, top.w + W * 0.14);
      const x = Math.max(0, Math.min(W - w, top.x - (w - top.w) / 2));
      setLayers([...layers.slice(0, k), { ...top, x, w }]);
      m.w = w;
      m.x = Math.min(m.x, W - w);
      sfx('bubble');
      jelly.current?.thump(7);
    } else {
      slowUntil.current = performance.now() + CLOCK_SECS * 1000;
      setSlow((n) => n + 1);
      sfx('twinkle');
    }
    setHeld((h) => ({ ...h, [id]: false }));
    setFlash({ k, text: t.stack.helperUsed[id] });
  };
  const helperRef = useRef(applyHelper);
  helperRef.current = applyHelper;

  useEffect(() => {
    if (!slow) return;
    const id = window.setTimeout(() => setSlow(0), CLOCK_SECS * 1000);
    return () => window.clearTimeout(id);
  }, [slow]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (mv.current.ended) return;
      if (e.key === '1') return helperRef.current('cream');
      if (e.key === '2') return helperRef.current('clock');
      if ((e.key === ' ' || e.key === 'Enter') && !(e.target as HTMLElement)?.closest?.('button')) {
        e.preventDefault();
        drop();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [drop]);

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), 1000);
    return () => window.clearTimeout(id);
  }, [flash]);

  const height = Math.max(0, layers.length - 1);
  const baseY = 70; // plate position from the bottom
  const camera = Math.max(0, (layers.length + 2) * LH + baseY - H * 0.62);
  const color = (k: number) => layerColor(d, look.kind, k);
  const topW = layers.length ? layers[layers.length - 1].w : 0;
  const wobbly = topW > 0 && topW < W * 0.12;
  jelly.current.nerves = finale ? 0.2 : W ? Math.min(1, Math.max(0, 1 - topW / (W * 0.3)) + height / 90) : 0;
  // finale: how far the camera steps back so the whole tower fits
  const zoom = finale ? Math.min(1, (H * 0.8 - baseY - 58) / Math.max(1, layers.length * LH)) : 1;
  const markY = (h: number) => baseY + (h + 1) * LH * zoom;
  const zone = zoneFor(height);
  const goal = mode === 'classic' ? dailyGoal() : 0;
  const savePhoto = async () => {
    sfx('tap');
    const svg = photoRef.current?.cloneNode(true) as SVGSVGElement | undefined;
    if (!svg) return;
    try {
      await saveSvgPhoto(svg, { w: 360, h: 480, name: t.stack.photoTitle(height), fallback: 'yumori-tower' });
    } catch {
      pushToast({ kind: 'info', text: t.stack.photoFail, art: 'cake' });
    }
  };
  const skin = (l: { w: number; k: number }) => <LayerSkin w={l.w} k={l.k} fill={color(l.k)} kind={look.kind} shape={look.shape} cream={look.cream} stripe={d.cream} sprinkles={look.sprinkle} />;
  const topLayer = layers[layers.length - 1];
  const dailyDone = !!progress.claimed?.[`stackDaily:${todayKey()}`];

  return (
    <div className="game-screen stack-game">
      <GameHeader title={t.games.stack.name} onBack={() => onExit()}>
        <span className="stat"><small>{t.stack.height}</small><b>{height}</b></span>
        <span className="stat"><small>{ch ? t.stack.goal : t.explore.best}</small><b>{ch ? (ch.id === 'perfect5' ? `${streak}/${ch.goal}` : `${height}/${ch.goal}`) : Math.max(progress.stack.best, height)}</b></span>
      </GameHeader>
      {party > 0 && <Celebration key={party} count={22} />}
      <div className="stk-wrap">
      <div className={`stk-field zone-${zone} scene-${look.scene} ${slow ? 'slowed' : ''}`} ref={fieldRef} onPointerDown={(e) => { e.preventDefault(); if (finale) showResult.current?.(); else drop(); }} role="button" tabIndex={0} aria-label={t.stack.aria}>
        <div className="stk-sky" aria-hidden="true">
          {ZONES.map((z) => <div key={z.id} className={`stk-sky-layer sky-${z.id} ${zone === z.id ? 'on' : ''}`} />)}
          <div className={`stk-sky-deco ${zone}`}>
            {zone === 'clouds' && [0, 1, 2].map((i) => <span key={i} className="stk-cloud" style={{ top: `${14 + i * 24}%`, animationDelay: `${-i * 4}s` }}><ArtIcon id="cloud" size={64 - i * 10} /></span>)}
            {zone === 'space' && Array.from({ length: 18 }, (_, i) => <i key={i} className="stk-twinkle" style={{ left: `${(i * 53) % 100}%`, top: `${(i * 37) % 70}%`, animationDelay: `${(i % 5) * 0.4}s` }} />)}
            {zone === 'space' && <span className="stk-planet"><ArtIcon id="moon" size={54} /></span>}
          </div>
        </div>
        {finale && zoom < 0.95 && (
          <motion.div className="stk-far" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7, duration: 1 }} aria-hidden="true">
            {height >= ZONES[1].at && <div className="stk-far-sky" style={{ background: `linear-gradient(0deg, ${(look.scene === 'night' ? ['#a996de', '#5b4f9a', '#a86aa8', '#2f2a63'] : ['#fff0d6', '#bfe0ff', '#ffb3cf', '#5b4f9a']).slice(0, ZONES.findIndex((z) => z.id === zone) + 1).map((c, i) => `${c} ${((markY(ZONES[i].at) + (i ? 24 : 0)) / H) * 100}%`).join(', ')})` }} />}
            {Array.from({ length: Math.floor(height / 10) }, (_, i) => (i + 1) * 10).map((h) => <span key={h} className="stk-mark" style={{ bottom: markY(h) }}>{h}</span>)}
            {mode === 'classic' && bestBefore.current > 0 && bestBefore.current <= height && <span className="stk-mark flag" style={{ bottom: markY(bestBefore.current) }}>🚩 {t.explore.best} {bestBefore.current}</span>}
          </motion.div>
        )}
        {finale && !over && height >= 6 && <motion.div className="stk-count" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: calm ? 0 : 1.9, type: 'spring', stiffness: 260, damping: 14 }}>{t.stack.layers(height)}</motion.div>}
        {goal > 0 && !finale && (
          <div className={`stk-goal ${height >= goal || dailyDone ? 'met' : ''}`}>
            🎯 {dailyDone ? '✓' : `${Math.min(height, goal)}/${goal}`}
          </div>
        )}
        <div className={`stk-world ${finale ? 'far' : ''}`} style={{ transform: `translateY(${finale && height >= 6 ? 0 : camera}px)` }}>
          {look.scene !== 'kitchen' && W > 0 && (
            <svg className="stk-scene" viewBox="0 0 360 480" width={W} height={(W * 480) / 360} aria-hidden="true"><SceneArt id={look.scene} /></svg>
          )}
          <div className={`stk-tower ${look.kind === 'cookie' && wobbly && !finale ? 'wobble' : ''}`} ref={towerRef} style={{ transformOrigin: `50% calc(100% - ${baseY}px)`, transform: finale ? `scale(${zoom})` : undefined }}>
            {W > 0 && <svg className="stk-plate-art" style={{ left: W * 0.12, bottom: baseY - 18 }} width={W * 0.76} height={24} viewBox={`0 0 ${W * 0.76} 24`} aria-hidden="true"><PlateArt id={look.plate} w={W * 0.76} /></svg>}
            {layers.map((l, i) => (
              <div key={i} data-jl className={`stk-layer ${i === 0 ? 'base' : ''}`} style={{ left: l.x, width: l.w, bottom: baseY + i * LH }}>
                {skin(l)}
                {i === spark && i > 0 && !calm && <span key={`s${spark}`} className="stk-spark"><i /><i /><i /><i /><i /><i /></span>}
                {i === layers.length - 1 && i > 0 && !finale && <span className="stk-cherry" style={{ background: d.top }} />}
              </div>
            ))}
            {mv.current.running && !over && W > 0 && (
              <div ref={moverRef} className="stk-layer moving" style={{ left: 0, width: mv.current.w, bottom: baseY + layers.length * LH }}>
                {skin({ w: mv.current.w, k: layers.length })}
                {rider && <span className="stk-berry stk-rider"><HelperIcon id={rider} size={30} /></span>}
                {berryOn && <span className="stk-berry"><ArtIcon id="strawberry" size={26} /></span>}
              </div>
            )}
            {finale && topLayer && layers.length > 1 && (
              <motion.svg
                className="stk-topper" viewBox="-32 -56 64 60" width={64} height={60}
                style={{ left: topLayer.x + topLayer.w / 2 - 32, bottom: baseY + layers.length * LH - 5 }}
                initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 13, delay: height >= 6 && !calm ? 1.85 : 0.25 }}
                aria-hidden="true"
              >
                <TopperArt id={look.topper} color={d.top} />
              </motion.svg>
            )}
          </div>
          <AnimatePresence>
            {chunks.map((c) => (
              <motion.div
                key={c.id}
                className="stk-layer chunk"
                style={{ left: c.x, width: c.w, bottom: baseY + c.y }}
                initial={{ y: 0, rotate: 0, opacity: 1 }}
                animate={{ y: 420, rotate: c.dir * 50, x: c.dir * 40, opacity: 0 }}
                transition={{ duration: 1.1, ease: 'easeIn' }}
              >
                {skin(c)}
              </motion.div>
            ))}
          </AnimatePresence>
          {flash && (
            <motion.div key={`${flash.k}-${flash.text}`} className="stk-flash" style={{ bottom: baseY + flash.k * LH + 64 }} initial={{ opacity: 0, y: 10, scale: 0.7 }} animate={{ opacity: 1, y: -10, scale: 1 }}>
              {flash.text}
            </motion.div>
          )}
        </div>
        <div className="stk-yumori"><Yumori expression={finale && spark >= 0 && height >= 6 && !over ? 'sparkle' : falling ? 'surprised' : streak >= 2 ? 'excited' : wobbly ? 'sour' : 'happy'} size={74} alive={false} /></div>
        {height === 0 && !over && <div className="stk-tap">{t.stack.tapHint}</div>}
      </div>
        {mode === 'classic' && !finale && (
          <div className="stk-helpers">
            {HELPERS.filter((h) => held[h]).map((h) => (
              <motion.button
                key={h} className={`stk-helper ${h === 'glove' ? 'passive' : ''}`} initial={{ scale: 0 }} animate={{ scale: 1 }}
                onClick={() => (h === 'glove' ? setFlash({ k: layers.length - 1, text: t.stack.helperGot.glove }) : applyHelper(h))}
                aria-label={t.stack.helpers[h]}
              >
                <HelperIcon id={h} size={34} />
                <small>{t.stack.helpers[h]}</small>
              </motion.button>
            ))}
          </div>
        )}
      </div>

      <WinScreen
        open={!!over}
        title={over?.cleared ? t.stack.challengeDone : over?.best ? t.catcher.newRecord : t.stack.toppled}
        body={over ? t.stack.result(over.height, over.bestStreak) : ''}
        extra={over ? (
          <>
            {extras.length > 0 && <ul className="stk-extras">{extras.map((x) => <li key={x}>{x}</li>)}</ul>}
            {over.height > 0 && (
              <div className="stk-photo">
                <TowerArt svgRef={photoRef} layers={layers} fieldW={W} design={design} look={look} zone={zone} />
                <button className="btn btn-soft btn-small" onClick={savePhoto}>📷 {t.stack.savePhoto}</button>
              </div>
            )}
          </>
        ) : undefined}
        earned={over?.earned}
        expression={over?.cleared || over?.best ? 'sparkle' : 'giggle'}
        primary={{ label: t.common.playAgain, onClick: () => onExit(true) }}
        secondary={{ label: t.common.menu, onClick: () => onExit() }}
      />
    </div>
  );
}


export default function SweetStack() {
  const { t, progress, sfx, markPlayed } = useApp();
  const [mode, setMode] = useState<Mode | null>(null);
  const [round, setRound] = useState(0);
  const s = progress.stack;

  if (mode === 'order') {
    return <OrderGame key={round} onExit={(again) => { if (again) { markPlayed('stack'); setRound((r) => r + 1); } else setMode(null); }} />;
  }
  if (mode) {
    return (
      <Game
        key={`${mode}-${round}`}
        mode={mode}
        design={s.design}
        onExit={(again) => {
          if (again) {
            markPlayed('stack');
            setRound((r) => r + 1);
          } else setMode(null);
        }}
      />
    );
  }

  const chOpen = (i: number) => (i === 0 ? s.best >= CHALLENGES[0].needBest : s.challenges.includes(CHALLENGES[i - 1].id));
  const start = (m: Mode) => {
    sfx('start');
    markPlayed('stack');
    setMode(m);
    setRound((r) => r + 1);
  };

  return (
    <div className="game-screen">
      <GameHeader title={t.games.stack.name} onBack={() => navigate('/game/stack')} />
      <div className="stk-menu">
        <motion.div className="stk-hero" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <Yumori expression="yum" size={96} />
          <TowerArt className="stk-hero-cake" layers={SHOW_LAYERS} fieldW={300} design={s.design} look={s.look} crop={270} />
        </motion.div>
        <div className="sc-best card">
          <span>{t.explore.best}: <b>{s.best}</b></span>
          <span>{t.stack.bestStreak}: <b>{s.bestStreak}</b></span>
          {!!s.orders?.best && <span>{t.stack.order.best}: <b>{s.orders.best}</b></span>}
        </div>
        <div className={`stk-daily card ${progress.claimed?.[`stackDaily:${todayKey()}`] ? 'done' : ''}`}>
          <span className="stk-daily-icon">🎯</span>
          <span>
            <strong>{t.stack.dailyTitle}</strong>
            <small>{progress.claimed?.[`stackDaily:${todayKey()}`] ? t.stack.dailyDone : t.stack.dailyDesc(dailyGoal())}</small>
          </span>
          {!progress.claimed?.[`stackDaily:${todayKey()}`] && <em>+2 ★</em>}
        </div>
        <button className="btn btn-primary btn-big" onClick={() => start('classic')}>{t.stack.classic} ▸</button>
        <button className="stk-order-btn card" onClick={() => start('order')}>
          <span className="so-guests"><ArtIcon id="bear" size={46} /><ArtIcon id="bunny" size={46} /></span>
          <span><strong>{t.stack.order.name}</strong><small>{t.stack.order.desc}</small></span>
          <b>▸</b>
        </button>
        <p className="muted-text center stk-helphint">{t.stack.helpersHint}</p>
        <CakeStudio />
        <h2 className="section-title">{t.stack.challenges}</h2>
        <div className="stk-challenges">
          {CHALLENGES.map((c, i) => {
            const open = chOpen(i);
            const done = s.challenges.includes(c.id);
            return (
              <button key={c.id} className={`stk-ch ${open ? '' : 'locked'} ${done ? 'done' : ''}`} onClick={() => (open ? start(c.id) : sfx('wrong'))}>
                <strong>{t.stack.ch[c.id].name}</strong>
                <small>{open ? t.stack.ch[c.id].desc : <><IconLock size={12} /> {i === 0 ? t.stack.needBest(c.needBest) : t.stack.needPrev}</>}</small>
                {done && <span className="pz-done">✓</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
