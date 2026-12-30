import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ConfirmModal } from '../../components/Modal';
import Yumori from '../../components/Yumori';
import { Art, ArtIcon } from '../../assets/art/art';
import { OutfitLayers } from '../dress/outfit';
import { buzz } from '../../services/buzz';
import { BasketSvg } from './baskets';
import { GIANTS, GiantBody, PUFFS, type Face, type GiantId } from './giants';
import { lookOf } from './skyData';

const H = 560, HOME = 128, LOW = 262, FLOOR = H - 82, PARTY = 7;
const WISHES = ['milk', 'moon', 'teddy', 'cushion'];
const COLS = 4;
type Phase = 'intro' | 'play' | 'tickle' | 'party' | 'end';
type Drop = { id: number; kind: string; x: number; y: number; vx: number; vy: number; g: number; spin: number };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function DropArt({ kind }: { kind: string }) {
  if (kind === 'tear') return <g><path d="M0 -20 C -10 -4 -15 2 -15 9 A 15 15 0 0 0 15 9 C 15 2 10 -4 0 -20Z" fill="#9edcff" stroke="#6b4a5a" strokeWidth={3} strokeLinejoin="round" /><path d="M-7 8 A 8 8 0 0 0 -1 15" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" /></g>;
  if (kind === 'ice') return <g><rect x={-15} y={-15} width={30} height={30} rx={7} fill="#e6f7ff" stroke="#6b4a5a" strokeWidth={3} /><path d="M-7 -5 L-1 -10 M2 8 L9 1" stroke="#a9d8f0" strokeWidth={3} strokeLinecap="round" /></g>;
  return <g transform={`scale(${kind.startsWith('star') ? 0.42 : 0.52})`}><Art id={kind} /></g>;
}

export default function CloudParty({ id, basket, onExit }: { id: GiantId; basket: string; onExit: (again?: boolean) => void }) {
  const { t, sfx, voice, progress, update, awardStars, claimReward, track } = useApp();
  const T = t.catcher.giants, me = T.list[id];
  const calm = !!useReducedMotion();
  const g = GIANTS.find((x) => x.id === id)!;
  const look = lookOf(progress);
  const outfit = look.outfit ? progress.dress.favorite?.items : undefined;
  const [W, setW] = useState(350);
  const [phase, setPhase] = useState<Phase>('intro');
  const [round, setRound] = useState(0);
  const [got, setGot] = useState(0);
  const [face, setFace] = useState<Face>('gloom');
  const [drops, setDrops] = useState<Drop[]>([]);
  const [wish, setWish] = useState(WISHES[0]);
  const [cols, setCols] = useState<{ on: number[]; zap: boolean } | null>(null);
  const [shy, setShy] = useState<'peek' | 'mix' | 'pick' | null>(null);
  const [pops, setPops] = useState<{ id: number; x: number; y: number; text: string }[]>([]);
  const [idle, setIdle] = useState(false);
  const [leave, setLeave] = useState(false);
  const [result, setResult] = useState<{ rating: number; stars: number; earned: number; first: boolean } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const cloud = useRef<SVGGElement>(null), puffs = useRef<SVGGElement>(null), player = useRef<SVGGElement>(null);
  const meter = useRef<HTMLElement>(null);
  const small = useRef<(SVGGElement | null)[]>([]);
  const nodes = useRef(new Map<number, SVGGElement>());
  const live = useRef({ W: 350, face: 'gloom' as Face });
  live.current.W = W;

  const s = useRef({
    phase: 'intro' as Phase, t: 0, pt: 0, round: 0, got: 0, bumps: 0, stars: 0, px: 175, to: 175, key: 0, ended: false,
    cx: 175, cy: -150, size: 1, tx: 175, ty: HOME, ts: 1, sq: 0, sqv: 0, tilt: 0, tiltv: 0, hop: 0, hopv: 0, hurt: 0,
    puff: PUFFS.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 })),
    drops: [] as Drop[], next: 0, uid: 0, since: 0, wish: WISHES[0],
    beam: { step: 0, t: 1.2, on: [] as number[] },
    hide: { step: 0, t: 0, at: 1, order: [0, 1, 2], a: 0, b: 1, k: 0, left: 0, open: -1 },
    fun: 0, giggle: 0, lastRub: 0, rub: null as { x: number; y: number } | null, down: false,
  }).current;

  const mood = (f: Face) => { if (live.current.face !== f) { live.current.face = f; setFace(f); } };
  const say = (x: number, y: number, text: string) => {
    const pid = ++s.uid;
    setPops((p) => [...p.slice(-4), { id: pid, x: clamp(x, 60, live.current.W - 60), y, text }]);
  };
  const sync = () => setDrops([...s.drops]);
  const slotX = (i: number) => live.current.W * (0.19 + i * 0.31);
  /** where a little hiding cloud is right now, also in the middle of a swap */
  const spot = (i: number) => {
    const h = s.hide;
    let x = slotX(i), y = 318;
    if (h.step === 2 && h.k < 1 && (i === h.a || i === h.b)) {
      const e = h.k < 0.5 ? 2 * h.k * h.k : 1 - (2 - 2 * h.k) ** 2 / 2, to = slotX(i === h.a ? h.b : h.a);
      x += (to - x) * e; y += Math.sin(e * Math.PI) * (i === h.a ? -46 : 46);
    }
    return { x, y };
  };
  const colX = (i: number) => (live.current.W / COLS) * (i + 0.5);

  const go = (p: Phase) => {
    s.phase = p; s.pt = 0; setPhase(p); setIdle(false); s.rub = null; s.lastRub = s.t;
    s.drops = []; sync(); setCols(null); setShy(null);
    if (p === 'play') {
      s.got = 0; setGot(0); s.next = 0.5; s.ty = HOME; s.ts = 1; s.tx = live.current.W / 2;
      s.beam = { step: 0, t: 1, on: [] };
      s.hide.step = 0; s.hide.t = 0.7; s.hide.open = -1;
      mood('gloom');
      if (id === 'lelap') newWish();
      if (id === 'samar') setShy('peek');
    }
    if (p === 'tickle') { s.fun = 0; s.giggle = 0; s.ty = LOW; s.ts = 1.12; s.tx = live.current.W / 2; mood('curious'); sfx('pickup'); }
    if (p === 'party') { s.ty = HOME; s.ts = 1.08; s.next = 0; mood('laugh'); sfx('tada'); voice('laugh'); }
  };
  const newWish = () => { const l = WISHES.filter((w) => w !== s.wish); s.wish = l[Math.floor(Math.random() * l.length)]; setWish(s.wish); };
  const bump = (x: number, y: number, text: string) => { s.bumps += 1; s.hurt = 0.45; sfx('missNote'); say(x, y, text); };
  const point = (x: number, y: number, text: string) => {
    s.got += 1; setGot(s.got); s.sqv += 2; say(x, y, text);
    if (s.got >= g.need[s.round]) window.setTimeout(() => { if (!s.ended && s.phase === 'play' && s.got >= g.need[s.round]) go('tickle'); }, id === 'samar' ? 900 : 350);
  };
  const drop = (kind: string, x: number, y: number, to: number, fall: number) => {
    const G = 260, vy = (FLOOR - y - 0.5 * G * fall * fall) / fall;
    s.drops.push({ id: ++s.uid, kind, x, y, vx: (to - x) / fall, vy, g: G, spin: rnd(-90, 90) });
    sync();
  };

  const end = () => {
    if (s.ended) return;
    s.ended = true; s.phase = 'end'; setPhase('end');
    const rating = s.bumps <= 1 ? 3 : s.bumps <= 4 ? 2 : 1;
    const first = !progress.catcher.giants?.[id];
    update((p) => { const old = p.catcher.giants?.[id]; return { ...p, catcher: { ...p.catcher, totalCaught: p.catcher.totalCaught + s.stars, giants: { ...p.catcher.giants, [id]: { wins: (old?.wins ?? 0) + 1, best: Math.max(old?.best ?? 0, rating) } } } }; });
    let earned = rating;
    awardStars(rating);
    if (claimReward(`giant:${id}`, 3)) earned += 3;
    track('catch', s.stars);
    setResult({ rating, stars: s.stars, earned, first });
  };

  // ---- one step of each cloud's own game
  const play = (dt: number) => {
    const VW = live.current.W, r = s.round, done = s.got >= g.need[r];
    if (id === 'rintik' && !done) {
      s.next -= dt;
      mood(s.next < 0.25 || s.next > 0.75 ? 'effort' : 'gloom');
      if (s.next <= 0) {
        const side = Math.random() < 0.5 ? -1 : 1, ice = r > 0 && Math.random() < 0.14 + r * 0.06;
        drop(ice ? 'ice' : 'tear', s.cx + side * 38, s.cy + 20, rnd(34, VW - 34), rnd(1.5, 1.9) - r * 0.12);
        sfx('drop', { pitch: rnd(0.9, 1.2) }); s.sqv -= 1.6;
        s.next = 1 - r * 0.14;
      }
    }
    if (id === 'lelap' && !done) {
      s.next -= dt;
      if (s.next <= 0) {
        s.since += 1;
        const want = s.since >= 3 || Math.random() < 0.42;
        if (want) s.since = 0;
        const l = WISHES.filter((w) => w !== s.wish);
        drop(want ? s.wish : l[Math.floor(Math.random() * l.length)], rnd(60, VW - 60), 40, rnd(34, VW - 34), 2.3 - r * 0.22);
        s.next = 1.02 - r * 0.14;
      }
      mood('gloom');
    }
    if (id === 'gluduk' && !done) {
      const b = s.beam;
      b.t -= dt;
      if (b.t <= 0) {
        if (b.step === 0) {
          const here = clamp(Math.floor((s.px / VW) * COLS), 0, COLS - 1);
          const rest = [0, 1, 2, 3].filter((c) => c !== here).sort(() => Math.random() - 0.5);
          b.on = [here, ...rest.slice(0, r === 0 ? 1 : 2)];
          if (r < 2 && b.on.length === COLS - 1 && Math.random() < 0.4) b.on.pop();
          b.step = 1; b.t = 1.25 - r * 0.12; setCols({ on: b.on, zap: false }); mood('effort'); s.sqv += 3; sfx('hint');
        } else if (b.step === 1) {
          b.step = 2; b.t = 0.4; setCols({ on: b.on, zap: true }); s.sqv -= 6; sfx('thud');
          // struck only when really standing in it: the edges are forgiving
          const struck = b.on.some((c) => Math.abs(s.px - colX(c)) < VW / COLS / 2 - 5);
          if (struck) bump(s.px, FLOOR - 70, T.zapped); else { s.hopv = 210; point(s.px, FLOOR - 80, T.dodged); sfx('good'); }
        } else { b.step = 0; b.t = 0.75; setCols(null); mood('gloom'); }
      }
    }
    if (id === 'samar') {
      const q = s.hide;
      q.t -= dt;
      const slot = q.order.indexOf(q.at);
      if (q.step === 0) { mood('curious'); s.tx = VW / 2; s.ty = HOME; s.ts = 1; if (q.t <= 0 && !done) { q.at = Math.floor(Math.random() * 3); q.order = [0, 1, 2]; q.open = -1; q.step = 1; q.t = 0.85; mood('hide'); sfx('whoosh'); } }
      else if (q.step === 1) { s.tx = slotX(slot); s.ty = 306; s.ts = 0.16; if (q.t <= 0) { q.step = 2; q.left = 3 + r * 2 + s.got; q.k = 1; setShy('mix'); } }
      else if (q.step === 2) {
        s.tx = slotX(slot); s.ty = 306; s.ts = 0.16;
        if (q.k >= 1) {
          if (q.left <= 0) { q.step = 3; setShy('pick'); sfx('pop'); }
          else { q.left -= 1; q.k = 0; q.a = Math.floor(Math.random() * 3); q.b = (q.a + 1 + Math.floor(Math.random() * 2)) % 3; sfx('slide', { pitch: rnd(0.9, 1.2) }); }
        } else {
          q.k += dt / (0.56 - r * 0.08 - Math.min(2, s.got) * 0.03);
          if (q.k >= 1) { const o = [...q.order]; [o[q.a], o[q.b]] = [o[q.b], o[q.a]]; q.order = o; }
        }
      }
      if (q.step === 2 || q.step === 3) { const now = spot(q.order.indexOf(q.at)); s.cx = s.tx = now.x; s.cy = s.ty = now.y - 12; s.size = s.ts = 0.16; }
      if (q.step === 4 && q.t <= 0) { q.step = 0; q.t = 1; q.open = -1; setShy('peek'); }
    }
  };
  const guess = (slot: number) => {
    const q = s.hide;
    if (s.phase !== 'play' || q.step !== 3 || slot < 0 || slot > 2) return;
    q.open = slot; q.step = 4; q.t = 1.25; setShy(null);
    const right = q.order.indexOf(q.at);
    if (slot === right) { point(slotX(slot), 250, T.found); sfx('found'); voice('surprise'); mood('giggle'); s.tx = live.current.W / 2; s.ty = HOME; s.ts = 1; s.sqv += 5; }
    else { bump(slotX(slot), 250, T.notHere); q.open = right; s.ts = 0.3; s.ty = 296; }
  };
  const tickle = (amount: number, x: number, y: number) => {
    if (s.phase !== 'tickle') return;
    s.fun = Math.min(1, s.fun + amount); s.lastRub = s.t; if (idle) setIdle(false);
    mood(s.fun > 0.5 ? 'laugh' : 'giggle');
    s.puff.forEach((p, i) => {
      const dx = s.cx + PUFFS[i][0] * s.size - x, dy = s.cy + PUFFS[i][1] * s.size - y, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / 95) * (calm ? 90 : 420);
      p.vx += (dx / d) * f; p.vy += (dy / d) * f;
    });
    s.tiltv += (x < s.cx ? 1 : -1) * amount * 260;
    if (s.t - s.giggle > 0.75) { s.giggle = s.t; sfx('bubble', { pitch: 1 + s.fun * 0.5 }); if (Math.random() < 0.6) voice('laugh'); say(x + rnd(-40, 40), y - 46, T.laughs[Math.floor(Math.random() * T.laughs.length)]); s.hopv = 170; buzz(8); }
    if (s.fun >= 1) {
      s.sqv += 7; sfx('win'); voice('laugh');
      if (s.round >= 2) go('party');
      else { s.round += 1; setRound(s.round); go('intro'); }
    }
  };

  const step = (dt: number) => {
    const VW = live.current.W;
    s.t += dt; s.pt += dt;
    if (s.key) s.to = clamp(s.to + s.key * dt * VW * 1.1, 28, VW - 28);
    s.px += (s.to - s.px) * Math.min(1, dt * 14);
    if (s.phase === 'intro' && s.pt > (s.round ? 1.5 : 2.6)) go('play');
    else if (s.phase === 'play') play(dt);
    else if (s.phase === 'tickle') { if (s.t - s.lastRub > 2.2 && !idle) setIdle(true); }
    else if (s.phase === 'party') {
      s.next -= dt;
      if (s.pt < PARTY - 1.6 && s.next <= 0) { s.next = 0.17; drop(Math.random() < 0.16 ? 'starRainbow' : 'star', s.cx + rnd(-90, 90), s.cy + 20, rnd(20, VW - 20), rnd(1.2, 1.6)); }
      if (Math.floor(s.pt * 1.6) !== Math.floor((s.pt - dt) * 1.6)) { s.sqv += 3.4; s.hopv = s.hop <= 0 ? 150 : s.hopv; }
      if (s.pt > PARTY) end();
    }
    if (s.ended) return;

    // falling things
    let gone = false;
    for (const o of [...s.drops]) {
      o.vy += o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt;
      const caught = o.vy > 0 && o.y > FLOOR - 24 && o.y < FLOOR + 22 && Math.abs(o.x - s.px) < 48;
      if (caught || o.y > H - 14) {
        s.drops.splice(s.drops.indexOf(o), 1); nodes.current.delete(o.id); gone = true;
        if (!caught || (s.phase === 'play' && s.got >= g.need[s.round])) continue;
        if (o.kind === 'tear') { point(o.x, FLOOR - 40, '💧'); sfx('bubble', { pitch: 0.9 + s.got * 0.06 }); }
        else if (o.kind === 'ice') bump(o.x, FLOOR - 40, T.cold);
        else if (s.phase === 'party') { s.stars += 1; sfx('catch', { pitch: 1 + (s.stars % 6) * 0.07 }); }
        else if (o.kind === s.wish) { point(o.x, FLOOR - 40, T.thanks); sfx('good'); if (s.got < g.need[s.round]) newWish(); }
        else bump(o.x, FLOOR - 40, T.notThat);
        continue;
      }
      nodes.current.get(o.id)?.setAttribute('transform', `translate(${o.x.toFixed(1)} ${o.y.toFixed(1)}) rotate(${(o.kind === 'tear' ? 0 : o.spin * Math.sin(s.t * 1.6) * 0.3).toFixed(1)})`);
    }
    if (gone) sync();

    // the giant itself: one soft body on springs
    const m = Math.min(1, dt * (s.phase === 'intro' && !s.round ? 2.6 : 6));
    s.cx += (s.tx - s.cx) * m; s.cy += (s.ty - s.cy) * m; s.size += (s.ts - s.size) * m;
    s.sqv += (-120 * s.sq - 7 * s.sqv) * dt; s.sq = clamp(s.sq + s.sqv * dt, -0.24, 0.24);
    s.tiltv += (-90 * s.tilt - 6 * s.tiltv) * dt; s.tilt = clamp(s.tilt + s.tiltv * dt, -16, 16);
    const q = calm ? s.sq * 0.25 : s.sq, bob = calm ? 0 : Math.sin(s.t * 1.7) * 5;
    const k = s.size * Math.min(1.12, VW / 318);
    cloud.current?.setAttribute('transform', `translate(${s.cx.toFixed(1)} ${(s.cy + bob).toFixed(1)}) rotate(${(calm ? s.tilt * 0.3 : s.tilt).toFixed(2)}) scale(${(k * (1 + q)).toFixed(3)} ${(k * (1 - q)).toFixed(3)})`);
    const c = puffs.current?.children;
    s.puff.forEach((p, i) => {
      p.vx += (-150 * p.x - 8 * p.vx) * dt; p.vy += (-150 * p.y - 8 * p.vy) * dt;
      p.x = clamp(p.x + p.vx * dt, -26, 26); p.y = clamp(p.y + p.vy * dt, -26, 26);
      if (!c) return;
      const r = PUFFS[i][2] + (calm ? 0 : Math.sin(s.t * 2.1 + i * 1.4) * 2.2);
      for (const n of [c[i], c[i + PUFFS.length + 1]]) { n.setAttribute('cx', (PUFFS[i][0] + p.x).toFixed(1)); n.setAttribute('cy', (PUFFS[i][1] + p.y).toFixed(1)); n.setAttribute('r', r.toFixed(1)); }
    });
    cloud.current?.querySelector('[data-eyes]')?.setAttribute('transform', `translate(${clamp((s.px - s.cx) * 0.05, -8, 8).toFixed(1)} 4)`);
    small.current.forEach((n, i) => {
      if (!n) return;
      const h = s.hide;
      const { x, y } = spot(i), mine = h.order[i];
      let over = 1;
      if (h.step === 4 && h.open === i) over = 0.55;
      n.setAttribute('transform', `translate(${x.toFixed(1)} ${(y + (calm ? 0 : Math.sin(s.t * 2 + mine) * 3)).toFixed(1)}) scale(${over})`);
    });
    // Yumori
    if (s.hop > 0 || s.hopv > 0) { s.hopv -= 900 * dt; s.hop = Math.max(0, s.hop + s.hopv * dt); if (!s.hop) s.hopv = 0; }
    s.hurt = Math.max(0, s.hurt - dt);
    player.current?.setAttribute('transform', `translate(${(s.px + (s.hurt ? Math.sin(s.t * 60) * 4 : 0)).toFixed(1)} ${(H - 16 - (calm ? s.hop * 0.2 : s.hop)).toFixed(1)}) rotate(${clamp((s.to - s.px) * 0.18, -10, 10).toFixed(1)})`);
    if (meter.current) meter.current.style.width = `${s.fun * 100}%`;
  };
  const stepRef = useRef(step);
  stepRef.current = step;

  useEffect(() => {
    const el = box.current!;
    const fit = () => setW((H * el.clientWidth) / Math.max(1, el.clientHeight));
    fit();
    const w = (H * el.clientWidth) / Math.max(1, el.clientHeight);
    s.px = s.to = s.cx = s.tx = w / 2;
    const ro = new ResizeObserver(fit); ro.observe(el);
    let raf = 0, last = performance.now();
    const loop = (n: number) => { const dt = Math.min(0.034, (n - last) / 1000); last = n; stepRef.current(dt); if (!s.ended) raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    sfx('start');
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const keys = useRef<(e: KeyboardEvent, on: boolean) => void>(() => undefined);
  keys.current = (e, on) => {
    if (leave || result) return;
    const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (dir) { s.key = on ? dir : 0; return; }
    if (on && ['1', '2', '3'].includes(e.key)) guess(+e.key - 1);
    if (on && e.key === ' ') { e.preventDefault(); if (s.phase === 'tickle') tickle(0.07, s.cx + rnd(-60, 60), s.cy + rnd(-30, 30)); }
  };
  useEffect(() => {
    const d = (e: KeyboardEvent) => keys.current(e, true), u = (e: KeyboardEvent) => keys.current(e, false);
    window.addEventListener('keydown', d); window.addEventListener('keyup', u);
    return () => { window.removeEventListener('keydown', d); window.removeEventListener('keyup', u); };
  }, []);

  const at = (e: RPE) => { const r = e.currentTarget.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  const onCloud = (p: { x: number; y: number }) => Math.hypot((p.x - s.cx) / 1.35, p.y - s.cy) < 108;
  const down = (e: RPE) => {
    const p = at(e);
    s.down = true;
    s.to = clamp(p.x, 28, W - 28);
    if (s.phase === 'play' && id === 'samar' && Math.abs(p.y - 318) < 95) guess([0, 1, 2].reduce((a, i) => (Math.abs(slotX(i) - p.x) < Math.abs(slotX(a) - p.x) ? i : a), 0));
    if (s.phase === 'tickle') { s.rub = p; if (onCloud(p)) tickle(0.05, p.x, p.y); }
  };
  const move = (e: RPE) => {
    const p = at(e);
    if (e.pointerType === 'mouse' || s.down) s.to = clamp(p.x, 28, W - 28);
    if (s.phase === 'tickle' && s.down) {
      const l = s.rub ?? p; s.rub = p;
      const d = Math.min(60, Math.hypot(p.x - l.x, p.y - l.y));
      if (d > 0 && onCloud(p)) tickle(d / (900 + round * 250), p.x, p.y);
    }
  };
  const up = () => { s.down = false; s.rub = null; };

  const need = g.need[round];
  const hint = phase === 'tickle' ? T.tickle : phase === 'party' ? T.party : id === 'samar' && shy === 'pick' ? T.pick : id === 'samar' && shy === 'mix' ? T.watch : me.hint;
  return (
    <div className="game-screen catcher-game">
      <GameHeader title={me.name} onBack={() => (result ? onExit() : setLeave(true))}>
        <span className="stat"><small>{T.round}</small><b>{round + 1}/3</b></span>
        <span className="stat"><small>{me.goal}</small><b>{Math.min(got, need)}/{need}</b></span>
      </GameHeader>
      <div ref={box} className={`sc-field gc-field ${phase}`} style={{ background: g.sky }} role="application" aria-label={`${me.name}. ${hint}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}>
        <div className="gc-day" aria-hidden="true" style={{ opacity: phase === 'party' || phase === 'end' ? 1 : round * 0.22 }} />
        <svg className="gc-svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          {(phase === 'party' || phase === 'end') && <g fill="none" strokeWidth={13} className="gc-rainbow">{['#ff9fbd', '#ffd6a8', '#fff0a8', '#a9e6c3', '#a9d8f7', '#c9b6f2'].map((c, i) => <path key={c} pathLength={1} stroke={c} d={`M${-10 + i * 13} 470 A ${W / 2 + 10 - i * 13} ${330 - i * 13} 0 0 1 ${W + 10 - i * 13} 470`} />)}</g>}
          {cols && cols.on.map((c) => <g key={c} className={cols.zap ? 'gc-zap' : 'gc-warn'}><rect x={(W / COLS) * c + 3} y={190} width={W / COLS - 6} height={H - 190} rx={16} fill="#ffe98a" stroke="#fffbe0" strokeWidth={4} />{cols.zap && <path transform={`translate(${colX(c)} 200)`} d="M8 0 L-20 150 H-2 L-14 330 L24 120 H5 L22 0Z" fill="#fff" stroke="#ffcf4a" strokeWidth={4} strokeLinejoin="round" />}</g>)}
          <path d={`M0 ${H - 34} Q ${W * 0.25} ${H - 60} ${W * 0.5} ${H - 38} T ${W} ${H - 44} V${H} H0Z`} fill={g.ground} />
          <g ref={cloud} transform={`translate(${W / 2} -200)`}><GiantBody g={g} face={face} puffs={puffs} /></g>
          {id === 'samar' && phase === 'play' && [0, 1, 2].map((i) => <g key={i} ref={(n) => { small.current[i] = n; }}><path d="M-34 20 C -54 18 -52 -8 -32 -8 C -30 -32 -4 -36 4 -20 C 16 -34 42 -24 36 -4 C 56 -4 54 20 36 20Z" fill="#fff" stroke="#6b4a5a" strokeWidth={4} strokeLinejoin="round" />{shy === 'pick' && <text y={8} textAnchor="middle" className="gc-q">?</text>}</g>)}
          {id === 'lelap' && phase === 'play' && <g transform={`translate(${W - 44} 212)`}><circle r={33} fill="#fff" stroke="#6b4a5a" strokeWidth={3.5} /><circle cx={-32} cy={-32} r={6} fill="#fff" stroke="#6b4a5a" strokeWidth={3} /><g key={wish} className="gc-wish"><g transform="scale(.46)"><Art id={wish} /></g></g></g>}
          {drops.map((o) => <g key={o.id} ref={(n) => { if (n) nodes.current.set(o.id, n); else nodes.current.delete(o.id); }} transform={`translate(${o.x} ${o.y})`}><DropArt kind={o.kind} /></g>)}
          <g ref={player}><g transform="translate(-33 -108)"><Yumori expression={phase === 'party' || phase === 'tickle' ? 'excited' : 'happy'} size={66} alive={false} {...(outfit ? OutfitLayers(outfit) : {})} /></g><g transform="translate(-46 -58)"><BasketSvg id={basket} size={92} /></g></g>
        </svg>
        {phase === 'tickle' && <div className="gc-meter"><i ref={meter} /><span>😆</span></div>}
        {phase === 'tickle' && idle && <span className="gc-finger" aria-hidden="true">👆</span>}
        {pops.map((p) => <span key={p.id} className="gc-pop" style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }} onAnimationEnd={() => setPops((l) => l.filter((x) => x.id !== p.id))}>{p.text}</span>)}
        {phase === 'intro' && <div key={round} className="sc-banner gc-banner"><small>{T.round} {round + 1}/3</small><b>{round ? T.again[round - 1] : me.name}</b><span>{round ? me.hint : me.why}</span></div>}
      </div>
      <p className="sc-help" role="status">{hint}</p>
      <WinScreen
        open={!!result}
        title={T.won(me.name)}
        stars={result?.rating}
        body={T.body(result?.stars ?? 0)}
        earned={result?.earned}
        expression="love"
        extra={result && <div className="sc-extra"><svg width={150} height={116} viewBox="-142 -118 284 222" aria-hidden="true"><GiantBody g={g} face="laugh" /></svg><p className="muted-text">“{me.bye}”</p>{result.first && <p className="gc-new"><ArtIcon id="heart" size={18} /> {T.newFriend}</p>}</div>}
        primary={{ label: t.common.playAgain, onClick: () => onExit(true) }}
        secondary={{ label: t.common.menu, onClick: () => onExit() }}
      />
      <ConfirmModal open={leave} title={t.common.leaveTitle} body={t.common.leaveBody} confirmLabel={t.common.leave} cancelLabel={t.common.stay} onCancel={() => setLeave(false)} onConfirm={() => onExit()} />
    </div>
  );
}
