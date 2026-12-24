import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ConfirmModal } from '../../components/Modal';
import Yumori from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { OutfitLayers } from '../dress/outfit';
import './catcher.css';
import { BasketSvg } from './baskets';
import { BOSS_MOOD, CHARGE, FORMATIONS, GUARDED, STAGES, Sky, StormCloudBoss, TRAIL_ART, WORD, lookOf } from './skyData';

export type Mode = 'classic' | 'journey';
const REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const GAME_SECONDS = 60;
const HEARTS = 3;

type Power = 'pMagnet' | 'pShield' | 'pSlow' | 'pBig';
type Kind = 'star' | 'starRainbow' | 'starMoon' | 'starHeart' | 'stormCloud' | 'letter' | 'friend' | 'comet' | Power;
export const POWERS: Power[] = ['pMagnet', 'pShield', 'pSlow', 'pBig'];
/** how long each power-up lasts (seconds) */
const POWER_SECS: Record<Power, number> = { pMagnet: 6, pShield: 10, pSlow: 5, pBig: 7 };
export const POWER_ART: Record<Power, string> = { pMagnet: 'magnet', pShield: 'bubble', pSlow: 'clock', pBig: 'basket' };
/** a "Star Shower" starts every 15 combo: only stars, falling faster, for a few seconds */
const FEVER_EVERY = 15;
const FEVER_SECS = 5;
export const SPECIALS: Kind[] = ['starRainbow', 'starMoon', 'starHeart'];

interface Obj {
  el: HTMLDivElement;
  kind: Kind;
  x: number;
  y: number;
  vy: number;
  sway: number;
  phase: number;
  size: number;
  /** sideways speed (comets) */
  vx?: number;
  /** formation this star belongs to */
  group?: number;
  letter?: number;
}

interface Result {
  score: number;
  caught: number;
  best: boolean;
  earned: number;
  specials: Partial<Record<Kind, number>>;
  bestCombo: number;
  won?: boolean;
  letters?: boolean[];
  stage?: number;
}

export default function CatcherGame({ basket, mode, onExit }: { basket: string; mode: Mode; onExit: (again?: boolean) => void }) {
  const { t, sfx, update, awardStars, track, progress } = useApp();
  const journey = mode === 'journey';
  const look = lookOf(progress);
  const outfit = look.outfit ? progress.dress.favorite?.items : undefined;
  const fieldRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const tplRef = useRef<HTMLDivElement>(null);
  const bossRef = useRef<HTMLDivElement>(null);
  const boltRef = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState({ score: 0, time: mode === 'journey' ? STAGES[0].secs : GAME_SECONDS, hearts: HEARTS, combo: 0, mult: 1, powers: {} as Partial<Record<Power, number>>, fever: false, stage: 0, letters: WORD.split('').map(() => false), wind: 0, mood: BOSS_MOOD, charge: 0, calm: false });
  const [banner, setBanner] = useState(-1);
  const [pop, setPop] = useState<{ id: number; x: number; y: number; text: string; kind: string }[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [leave, setLeave] = useState(false);
  const [hurt, setHurt] = useState(0);
  const st = useRef({
    running: false, objs: [] as Obj[], px: 0.5, target: 0.5, keys: 0, t: 0, spawn: 0, score: 0, hearts: HEARTS,
    combo: 0, bestCombo: 0, caught: 0, specials: {} as Partial<Record<Kind, number>>, ended: false, last: 0, popId: 0,
    /** power-up -> game time (s.t) it ends */
    power: {} as Partial<Record<Power, number>>, fever: 0, powersUsed: 0,
    // Sky Journey
    stage: 0, stageT: 0, rest: 0, letters: WORD.split('').map(() => false), nextLetter: 5, safe: 0,
    groups: {} as Record<number, { left: number; ok: boolean }>, groupId: 0,
    wind: 0, windT: 4, bolt: { x: 0, t: 3, phase: 0 }, friendT: 3, cometT: 3,
    boss: { x: 0.5, dir: 1, mood: BOSS_MOOD, drop: 2, hop: 0 }, charge: 0, shots: [] as { el: HTMLDivElement; x: number; y: number }[], calm: 0, won: false,
    trailT: 0, trailX: 0,
  });

  // 3-2-1 countdown
  useEffect(() => {
    if (count <= 0) return;
    sfx(count === 1 ? 'start' : 'tap');
    const id = window.setTimeout(() => setCount((c) => c - 1), 750);
    return () => window.clearTimeout(id);
  }, [count, sfx]);

  const addPop = (x: number, y: number, text: string, kind: string) => {
    const id = ++st.current.popId;
    setPop((p) => [...p.slice(-5), { id, x, y, text, kind }]);
    window.setTimeout(() => setPop((p) => p.filter((q) => q.id !== id)), 800);
  };

  const finish = useCallback(() => {
    const s = st.current;
    if (s.ended) return;
    s.ended = true;
    s.running = false;
    s.objs.forEach((o) => o.el.remove());
    s.objs = [];
    s.shots.forEach((o) => o.el.remove());
    s.shots = [];
    if (boltRef.current) boltRef.current.className = 'sc-bolt';
    if (journey) {
      const all = s.letters.every(Boolean);
      const jb = progress.catcher.journey?.best ?? 0;
      const jbest = s.score > jb;
      const got = (s.won ? 4 : s.stage) + (all ? 2 : 0) + Math.min(4, Math.floor(s.score / 60)) + (s.won ? 2 : 0) + (s.score > 0 ? 1 : 0);
      update((p) => {
        const special = { ...p.catcher.special };
        for (const k of ['starRainbow', 'starMoon', 'starHeart'] as const) special[k] = (special[k] ?? 0) + (s.specials[k] ?? 0);
        const j = p.catcher.journey ?? { best: 0, wins: 0, words: 0, plays: 0, friends: 0 };
        return {
          ...p,
          catcher: { ...p.catcher, totalCaught: p.catcher.totalCaught + s.caught, special, journey: { best: Math.max(j.best, s.score), wins: j.wins + (s.won ? 1 : 0), words: j.words + (all ? 1 : 0), plays: j.plays + 1, friends: j.friends + (s.specials.friend ?? 0) } },
        };
      });
      awardStars(got);
      track('catch', s.caught);
      sfx(s.won ? 'win' : 'gameover');
      setResult({ score: s.score, caught: s.caught, best: jbest, earned: got, specials: s.specials, bestCombo: s.bestCombo, won: s.won, letters: [...s.letters], stage: s.stage });
      return;
    }
    const prevBest = progress.catcher.best;
    const best = s.score > prevBest;
    const earned = Math.min(6, Math.floor(s.score / 20)) + (best && prevBest > 0 ? 1 : 0) + (s.score > 0 ? 1 : 0);
    update((p) => {
      const special = { ...p.catcher.special };
      for (const [k, v] of Object.entries(s.specials)) special[k] = (special[k] ?? 0) + (v ?? 0);
      return {
        ...p,
        catcher: { ...p.catcher, best: Math.max(p.catcher.best, s.score), plays: p.catcher.plays + 1, totalCaught: p.catcher.totalCaught + s.caught, special },
      };
    });
    awardStars(earned);
    track('catch', s.caught);
    sfx(best ? 'record' : 'gameover');
    setResult({ score: s.score, caught: s.caught, best, earned, specials: s.specials, bestCombo: s.bestCombo });
  }, [awardStars, journey, progress.catcher.best, progress.catcher.journey, sfx, track, update]);

  // main loop (depends only on the countdown, so app updates never restart or double it)
  const finishRef = useRef(finish);
  finishRef.current = finish;
  const sfxRef = useRef(sfx);
  sfxRef.current = sfx;
  const comboLabel = useRef(t.catcher.combo);
  comboLabel.current = t.catcher.combo;
  const powerLabel = useRef(t.catcher.powers);
  powerLabel.current = t.catcher.powers;
  const feverLabel = useRef(t.catcher.fever);
  feverLabel.current = t.catcher.fever;
  const skyText = useRef(t.catcher.sky);
  skyText.current = t.catcher.sky;
  const trail = useRef(TRAIL_ART[look.trail] ?? []).current;
  useEffect(() => {
    if (count > 0) return;
    const field = fieldRef.current!;
    const s = st.current;
    if (s.ended) return;
    s.running = true;
    s.last = performance.now();
    let raf = 0;
    let hudTimer = 0;

    const spawn = (W: number) => {
      const elapsed = s.t;
      const r = Math.random();
      const cloudP = 0.16 + Math.min(0.16, elapsed / 300);
      let kind: Kind = 'star';
      const fever = s.t < s.fever;
      const freePowers = POWERS.filter((k) => !((s.power[k] ?? 0) > s.t) && !s.objs.some((o) => o.kind === k));
      if (fever) kind = r < 0.08 ? 'starRainbow' : 'star';
      else if (elapsed > 4 && r > 0.965 && freePowers.length) kind = freePowers[Math.floor(Math.random() * freePowers.length)];
      else if (r < cloudP) kind = 'stormCloud';
      else if (r < cloudP + 0.035) kind = 'starRainbow';
      else if (r < cloudP + 0.06) kind = 'starMoon';
      else if (r < cloudP + 0.075 && s.hearts < HEARTS) kind = 'starHeart';
      add(kind, 24 + Math.random() * (W - 48), fever);
    };

    /** put one falling thing on the field */
    const add = (kind: Kind, x: number, fever = false, opt: Partial<Obj> = {}) => {
      const elapsed = journey ? 14 + s.stage * 9 : s.t;
      const art = kind === 'letter' ? 'letter' : kind;
      const tpl = tplRef.current?.querySelector(`[data-k="${art}"]`);
      const el = document.createElement('div');
      el.className = `sc-obj sc-${kind}`;
      el.innerHTML = tpl?.innerHTML ?? '';
      const isPower = (POWERS as Kind[]).includes(kind);
      if (kind === 'letter') el.querySelector('.sc-letter')!.textContent = WORD[opt.letter ?? 0];
      const size = kind === 'friend' ? 72 : kind === 'letter' ? 48 : kind === 'stormCloud' ? 56 : kind === 'star' ? 40 : isPower ? 50 : 46;
      el.style.width = el.style.height = `${size}px`;
      field.appendChild(el);
      const H = field.clientHeight;
      const speed = (130 + Math.min(200, elapsed * 3.2)) * (H / 560) * (kind === 'starMoon' ? 0.7 : kind === 'starRainbow' ? 1.25 : isPower || kind === 'letter' || kind === 'friend' ? 0.75 : 1) * (fever ? 1.15 : 1);
      s.objs.push({ el, kind, x, y: -size, vy: speed * (0.85 + Math.random() * 0.3), sway: kind === 'stormCloud' ? 18 : 8, phase: Math.random() * 6, size, ...opt });
    };

    const hit = (x: number, y: number) => {
      if ((s.power.pShield ?? 0) > s.t) {
        // the bubble pops instead of a heart
        s.power = { ...s.power, pShield: 0 };
        s.safe = s.t + 0.6;
        sfxRef.current('pop');
        addPop(x, y, '✦', 'power');
        return;
      }
      s.hearts -= 1;
      s.combo = 0;
      if (journey) s.safe = s.t + 1.2; // a short breather, so one mistake never costs two hearts
      sfxRef.current('thud');
      setHurt((h) => h + 1);
      addPop(x, y, '−♥', 'bad');
      if (s.hearts <= 0) finishRef.current();
    };

    /** one star of a formation is gone; a fully caught formation gives a bonus */
    const settle = (o: Obj, caught: boolean, px: number, y: number) => {
      const g = o.group ? s.groups[o.group] : undefined;
      if (!g) return;
      g.left -= 1;
      if (!caught) g.ok = false;
      if (g.left > 0) return;
      delete s.groups[o.group!];
      if (g.ok) {
        s.score += 5;
        sfxRef.current('perfect');
        addPop(px, y - 64, `${skyText.current.pattern} +5`, 'combo');
      }
    };

    const nextStage = () => {
      s.stage += 1;
      s.stageT = 0;
      s.rest = 2.4;
      s.hearts = Math.min(HEARTS, s.hearts + 1);
      s.objs.forEach((o) => o.el.remove());
      s.objs = [];
      s.groups = {};
      s.wind = 0;
      s.bolt = { x: 0, t: 2.5, phase: 0 };
      if (boltRef.current) boltRef.current.className = 'sc-bolt';
      s.spawn = 0;
      sfxRef.current('tada');
      setBanner(s.stage);
    };

    /** everything that is special about the current Sky Journey stage */
    const journeyStep = (dt: number, W: number, H: number, px: number, pw: number) => {
      const stage = STAGES[s.stage];
      if (s.rest > 0) {
        s.rest -= dt;
        if (s.rest <= 0) setBanner(-1);
        return;
      }
      s.stageT += dt;
      if (s.calm) {
        // the cloud is happy: a last star shower, then the end
        s.spawn -= dt;
        if (s.spawn <= 0) {
          add(Math.random() < 0.2 ? 'starRainbow' : 'star', 24 + Math.random() * (W - 48), true);
          s.spawn = 0.2;
        }
        if (s.t > s.calm) finishRef.current();
        return;
      }
      if (s.stageT >= stage.secs) {
        if (s.stage === STAGES.length - 1) finishRef.current();
        else nextStage();
        return;
      }
      // stars come in formations
      s.spawn -= dt;
      if (s.spawn <= 0) {
        const list = s.stage > 0 && Math.random() < 0.45 ? GUARDED : FORMATIONS;
        const f = list[Math.floor(Math.random() * list.length)];
        const half = W * 0.26;
        const cx = half + 26 + Math.random() * Math.max(0, W - 2 * half - 52);
        const vy = (150 + s.stage * 16) * (H / 560);
        const gap = 62 * (H / 560);
        const id = ++s.groupId;
        s.groups[id] = { left: f.length, ok: true };
        f.forEach((row, i) => {
          add(i === f.length - 1 && Math.random() < 0.3 ? 'starMoon' : 'star', cx + row.x * half, false, { y: -30 - i * gap, vy, sway: 0, group: id });
          if (row.cloud !== undefined) add('stormCloud', Math.max(28, Math.min(W - 28, cx + row.cloud * half)), false, { y: -30 - i * gap, vy, sway: 0 });
        });
        s.spawn = (f.length * gap) / vy + (s.stage === 3 ? 1 : 0.6);
        if (Math.random() < 0.28) {
          const free = POWERS.filter((k) => !((s.power[k] ?? 0) > s.t));
          if (free.length) add(free[Math.floor(Math.random() * free.length)], 30 + Math.random() * (W - 60));
        } else if (s.hearts < HEARTS && Math.random() < 0.35) add('starHeart', 30 + Math.random() * (W - 60));
      }
      // letters: missed ones come back
      s.nextLetter -= dt;
      if (s.nextLetter <= 0) {
        const i = s.letters.findIndex((got, k) => !got && !s.objs.some((o) => o.letter === k));
        if (i >= 0) add('letter', 40 + Math.random() * (W - 80), false, { letter: i });
        s.nextLetter = 6;
      }
      if (stage.id === 'clouds') {
        s.windT -= dt;
        if (s.windT <= 0) {
          if (s.wind) { s.wind = 0; s.windT = 2.6; }
          else { s.wind = Math.random() < 0.5 ? -1 : 1; s.windT = 2.6; }
        }
        if (s.wind) s.objs.forEach((o) => { if (o.y > 0) o.x = Math.max(24, Math.min(W - 24, o.x + s.wind * 46 * dt * (W / 380))); });
        s.friendT -= dt;
        if (s.friendT <= 0) { add('friend', 50 + Math.random() * (W - 100)); s.friendT = 5.5; }
      }
      if (stage.id === 'aurora') {
        s.cometT -= dt;
        if (s.cometT <= 0) {
          const left = Math.random() < 0.5;
          add('comet', left ? 0 : W, false, { vx: (left ? 1 : -1) * W * 0.42, vy: H * 0.46, y: H * 0.05, sway: 0 });
          sfxRef.current('twinkle');
          s.cometT = 4.2;
        }
        // lightning: a soft beam shows where it will land, then it strikes once
        const b = s.bolt;
        b.t -= dt;
        const el = boltRef.current;
        if (b.t <= 0 && el) {
          if (b.phase === 0) { b.phase = 1; b.t = 1.2; b.x = px; el.style.left = `${px}px`; el.className = 'sc-bolt warn'; sfxRef.current('hint'); }
          else if (b.phase === 1) {
            b.phase = 2; b.t = 0.35; el.className = 'sc-bolt zap';
            if (Math.abs(px - b.x) < 34 + pw * 0.3 && s.t > s.safe) hit(px, H - 120);
            else addPop(b.x, H - 120, skyText.current.dodged, 'power');
          } else { b.phase = 0; b.t = 2.6; el.className = 'sc-bolt'; }
        }
      }
      if (stage.id === 'storm') {
        const b = s.boss;
        b.x += b.dir * dt * (0.16 + (BOSS_MOOD - b.mood) * 0.035);
        if (b.x > 0.8) b.dir = -1;
        if (b.x < 0.2) b.dir = 1;
        b.drop -= dt;
        if (b.drop <= 0) { add('stormCloud', b.x * W, false, { y: 100, sway: 26 }); b.drop = 1.9; }
        // charged and right below the cloud: Yumori throws a star by itself
        if (s.charge >= CHARGE && Math.abs(px - b.x * W) < W * 0.14) {
          s.charge = 0;
          const el = document.createElement('div');
          el.className = 'sc-shot';
          el.innerHTML = tplRef.current?.querySelector('[data-k="shot"]')?.innerHTML ?? '';
          field.appendChild(el);
          s.shots.push({ el, x: px, y: H - 110 });
          sfxRef.current('boing');
        }
      }
    };

    const frame = (now: number) => {
      if (!s.running) return;
      const dt = Math.min(0.05, (now - s.last) / 1000);
      s.last = now;
      if (document.hidden) {
        raf = requestAnimationFrame(frame);
        return;
      }
      s.t += dt;
      const W = field.clientWidth, H = field.clientHeight;
      // player: follow pointer target smoothly, or keyboard
      if (s.keys) s.target = Math.max(0.05, Math.min(0.95, s.target + s.keys * dt * 1.25));
      s.px += (s.target - s.px) * Math.min(1, dt * 14);
      const px = s.px * W;
      const big = (s.power.pBig ?? 0) > s.t;
      const pw = Math.min(96, W * 0.24) * (big ? 1.45 : 1);
      if (playerRef.current) playerRef.current.style.transform = `translate3d(${px - Math.min(96, W * 0.24) / 2}px,0,0) scale(${big ? 1.45 : 1})`;
      const slow = (s.power.pSlow ?? 0) > s.t ? 0.5 : 1;
      const magnet = (s.power.pMagnet ?? 0) > s.t;
      const catchY = H - 70;

      if (journey) journeyStep(dt, W, H, px, pw);
      else s.spawn -= dt;
      if (!s.running) return;
      if (!journey && s.spawn <= 0) {
        spawn(W);
        s.spawn = Math.max(0.36, 0.78 - s.t * 0.007) * (0.8 + Math.random() * 0.4) * (s.t < s.fever ? 0.45 : 1);
      }
      // thrown stars and the cloud itself
      if (bossRef.current) bossRef.current.style.transform = `translate3d(${s.boss.x * W - 75}px,${Math.sin(s.t * 2) * 6}px,0)`;
      for (const shot of [...s.shots]) {
        shot.y -= H * 1.1 * dt;
        shot.x += (s.boss.x * W - shot.x) * Math.min(1, dt * 9);
        shot.el.style.transform = `translate3d(${shot.x - 22}px,${shot.y - 22}px,0) rotate(${s.t * 500}deg)`;
        if (shot.y > 80) continue;
        shot.el.remove();
        s.shots.splice(s.shots.indexOf(shot), 1);
        s.boss.mood -= 1;
        s.score += 10;
        sfxRef.current(s.boss.mood > 0 ? 'happy' : 'win');
        addPop(shot.x, 130, s.boss.mood > 0 ? skyText.current.cheer[s.boss.mood % skyText.current.cheer.length] : skyText.current.friends, 'fever');
        if (s.boss.mood <= 0) {
          s.won = true;
          s.calm = s.t + 4;
          s.spawn = 0;
          s.score += 20;
          s.objs.forEach((x) => x.el.remove());
          s.objs = [];
          s.groups = {};
        }
      }
      // basket trail
      s.trailT -= dt;
      if (trail.length && !REDUCED && s.trailT <= 0 && Math.abs(px - s.trailX) > 9) {
        const bit = document.createElement('div');
        bit.className = 'sc-trail';
        const kids = tplRef.current?.querySelectorAll('[data-trail]') ?? [];
        bit.innerHTML = kids[Math.floor(Math.random() * kids.length)]?.innerHTML ?? '';
        bit.style.left = `${px}px`;
        bit.style.top = `${H - 30 - Math.random() * 26}px`;
        bit.addEventListener('animationend', () => bit.remove());
        field.appendChild(bit);
        s.trailT = 0.07;
        s.trailX = px;
      }
      for (const o of [...s.objs]) {
        o.y += o.vy * dt * slow;
        if (o.vx) o.x += o.vx * dt * slow;
        // magnet: good things drift towards the basket
        if (magnet && o.kind !== 'stormCloud' && o.y > H * 0.3) o.x += (px - o.x) * Math.min(1, dt * 3.2);
        const ox = o.x + Math.sin(s.t * 2 + o.phase) * o.sway;
        o.el.style.transform = `translate3d(${ox - o.size / 2}px,${o.y - o.size / 2}px,0) rotate(${Math.sin(s.t * 3 + o.phase) * 12}deg)`;
        const inBasket = o.y > catchY - 18 && o.y < catchY + 22 && Math.abs(ox - px) < pw * (o.kind === 'stormCloud' ? 0.5 : 0.58) && !(o.kind === 'stormCloud' && s.t < s.safe);
        if (inBasket) {
          o.el.remove();
          s.objs.splice(s.objs.indexOf(o), 1);
          if ((POWERS as Kind[]).includes(o.kind)) {
            const pk = o.kind as Power;
            s.power = { ...s.power, [pk]: s.t + POWER_SECS[pk] };
            s.powersUsed += 1;
            sfxRef.current('special');
            addPop(ox, catchY - 40, powerLabel.current[pk], 'power');
          } else if (o.kind === 'stormCloud') {
            hit(ox, catchY - 30);
            if (!s.running) return;
          } else if (o.kind === 'letter') {
            s.letters[o.letter!] = true;
            s.score += 3;
            sfxRef.current('special');
            const all = s.letters.every(Boolean);
            if (all) {
              s.score += 25;
              sfxRef.current('record');
            }
            addPop(all ? W / 2 : ox, catchY - 50, all ? `${WORD}! +25` : WORD[o.letter!], all ? 'fever' : 'combo');
          } else {
            s.combo += 1;
            s.bestCombo = Math.max(s.bestCombo, s.combo);
            const mult = Math.min(4, 1 + Math.floor(s.combo / 5));
            const base = o.kind === 'starRainbow' || o.kind === 'comet' || o.kind === 'friend' ? 5 : o.kind === 'starMoon' ? 3 : o.kind === 'starHeart' ? 2 : 1;
            s.score += base * mult;
            s.caught += 1;
            if (journey && s.stage === 3) s.charge = Math.min(CHARGE, s.charge + 1);
            settle(o, true, px, catchY);
            if (o.kind !== 'star') {
              s.specials[o.kind] = (s.specials[o.kind] ?? 0) + 1;
              sfxRef.current('bonus');
              if (o.kind === 'starHeart') s.hearts = Math.min(HEARTS, s.hearts + 1);
            } else sfxRef.current('catch', { pitch: 1 + Math.min(0.5, (s.combo % 5) * 0.06) });
            if (o.kind === 'friend') addPop(ox, catchY - 50, skyText.current.saved, 'combo');
            if (!journey && s.combo > 0 && s.combo % FEVER_EVERY === 0) {
              s.fever = s.t + FEVER_SECS;
              s.objs.filter((x) => x.kind === 'stormCloud').forEach((x) => { x.el.remove(); s.objs.splice(s.objs.indexOf(x), 1); });
              sfxRef.current('combo');
              addPop(W / 2, catchY - 90, feverLabel.current, 'fever');
            } else if (s.combo > 0 && s.combo % 5 === 0) {
              sfxRef.current('combo');
              addPop(px, catchY - 60, `${comboLabel.current} ×${mult}`, 'combo');
            } else if (o.kind !== 'friend') addPop(ox, catchY - 30, `+${base * mult}`, o.kind);
          }
        } else if (o.y > H + o.size || (o.vx && (o.x < -80 || o.x > W + 80))) {
          o.el.remove();
          s.objs.splice(s.objs.indexOf(o), 1);
          settle(o, false, px, catchY);
          // bonus visitors never break a combo
          if (!['stormCloud', 'letter', 'friend', 'comet', ...(journey ? ['starHeart'] : [])].includes(o.kind) && !(POWERS as Kind[]).includes(o.kind) && s.combo > 0) {
            s.combo = 0;
            sfxRef.current('missNote');
          }
        }
      }
      if (!journey && s.t >= GAME_SECONDS) finishRef.current();
      if (s.running) raf = requestAnimationFrame(frame);
    };
    if (journey) {
      s.rest = 2.4;
      setBanner(0);
    }
    raf = requestAnimationFrame(frame);
    hudTimer = window.setInterval(() => {
      const powers: Partial<Record<Power, number>> = {};
      POWERS.forEach((k) => {
        const left = (s.power[k] ?? 0) - s.t;
        if (left > 0) powers[k] = left / POWER_SECS[k];
      });
      setHud({ score: s.score, time: Math.max(0, Math.ceil(journey ? STAGES[s.stage].secs - s.stageT : GAME_SECONDS - s.t)), hearts: s.hearts, combo: s.combo, mult: Math.min(4, 1 + Math.floor(s.combo / 5)), powers, fever: s.t < s.fever || !!s.calm, stage: s.stage, letters: [...s.letters], wind: s.rest > 0 ? 0 : s.wind, mood: s.boss.mood, charge: s.charge, calm: !!s.calm });
    }, 100);
    return () => {
      s.running = false;
      cancelAnimationFrame(raf);
      window.clearInterval(hudTimer);
      s.objs.forEach((o) => o.el.remove());
      s.objs = [];
      s.shots.forEach((o) => o.el.remove());
      s.shots = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  // pointer + keyboard controls
  const point = (clientX: number) => {
    const r = fieldRef.current?.getBoundingClientRect();
    if (!r) return;
    st.current.target = Math.max(0.05, Math.min(0.95, (clientX - r.left) / r.width));
  };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') st.current.keys = -1;
      if (e.key === 'ArrowRight' || e.key === 'd') st.current.keys = 1;
    };
    const up = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'a', 'd'].includes(e.key)) st.current.keys = 0;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  return (
    <div className="game-screen catcher-game">
      <GameHeader title={t.games.catcher.name} onBack={() => (result || count > 0 ? onExit() : setLeave(true))}>
        <span className="stat"><small>{t.catcher.score}</small><b>{hud.score}</b></span>
        <span className="stat"><small>{t.common.time}</small><b className={hud.time <= 10 ? 'hurry' : ''}>{hud.time}</b></span>
        <span className="stat hearts" aria-label={`${hud.hearts} / ${HEARTS}`}>
          {Array.from({ length: HEARTS }, (_, i) => <span key={i} className={i < hud.hearts ? 'on' : ''}>♥</span>)}
        </span>
      </GameHeader>
      <div
        className={`sc-field ${journey ? 'journey' : ''} ${hud.fever ? 'fever' : ''} ${hud.powers.pSlow ? 'slowmo' : ''}`}
        ref={fieldRef}
        onPointerDown={(e) => point(e.clientX)}
        onPointerMove={(e) => point(e.clientX)}
        role="application"
        aria-label={t.catcher.aria}
      >
        {(journey ? [...STAGES.map((x) => x.id), 'sakura' as const] : [look.sky]).map((id) => (
          <div key={id} className="sc-sky-wrap" style={{ opacity: !journey || id === (hud.calm ? 'sakura' : STAGES[hud.stage].id) ? 1 : 0 }}><Sky id={id} /></div>
        ))}
        <div className="sc-sky-deco" aria-hidden="true">
          {(!journey || hud.stage !== 3) && <ArtIcon id="moon" size={54} className="sc-moon" />}
          <ArtIcon id="cloud" size={80} className="sc-cloud c1" />
          <ArtIcon id="cloud" size={60} className="sc-cloud c2" />
        </div>
        {journey && (
          <>
            <div className="sc-word" aria-label={`${WORD} ${hud.letters.filter(Boolean).length}/${WORD.length}`}>
              {WORD.split('').map((c, i) => <b key={i} className={hud.letters[i] ? 'on' : ''}>{c}</b>)}
            </div>
            {hud.wind !== 0 && <div className={`sc-wind ${hud.wind < 0 ? 'left' : ''}`} aria-hidden="true"><i /><i /><i /><b>{hud.wind < 0 ? '‹‹‹' : '›››'}</b></div>}
            <div className="sc-bolt" ref={boltRef} aria-hidden="true"><svg viewBox="0 0 40 200" preserveAspectRatio="none"><path d="M24 0 L8 92 H20 L10 200 L34 78 H21 L32 0Z" fill="#fff6b0" stroke="#ffcf4a" strokeWidth={2} /></svg></div>
            {hud.stage === 3 && (
              <>
                <div className="sc-boss" ref={bossRef}><div className={hud.calm ? 'calm' : ''} key={hud.mood}><StormCloudBoss mood={hud.mood} /></div></div>
                {!hud.calm && <div className="sc-mood" aria-label={`${BOSS_MOOD - hud.mood} / ${BOSS_MOOD}`}>{Array.from({ length: BOSS_MOOD }, (_, i) => <i key={i} className={i < BOSS_MOOD - hud.mood ? 'on' : ''}>♥</i>)}</div>}
              </>
            )}
          </>
        )}
        {hud.combo >= 5 && !(journey && hud.stage === 3) && <div className="sc-combo" key={hud.mult}>{t.catcher.combo} ×{hud.mult}</div>}
        {Object.keys(hud.powers).length > 0 && (
          <div className="sc-powers" aria-live="polite">
            {POWERS.filter((k) => hud.powers[k]).map((k) => (
              <span key={k} className="sc-power" title={t.catcher.powers[k]}>
                <ArtIcon id={POWER_ART[k]} size={26} />
                <i style={{ width: `${(hud.powers[k] ?? 0) * 100}%` }} />
              </span>
            ))}
          </div>
        )}
        <div className={`sc-player ${hurt ? 'hurt' : ''}`} ref={playerRef} key={`p${hurt}`}>
          {!!hud.powers.pShield && <span className="sc-shield" aria-hidden="true" />}
          {journey && hud.stage === 3 && !hud.calm && (
            <span className={`sc-charge ${hud.charge >= CHARGE ? 'full' : ''}`}>{hud.charge >= CHARGE ? t.catcher.sky.ready : Array.from({ length: CHARGE }, (_, i) => <i key={i} className={i < hud.charge ? 'on' : ''} />)}</span>
          )}
          <div className="sc-yumori"><Yumori expression={hud.hearts <= 1 ? 'surprised' : hud.combo >= 5 ? 'excited' : 'happy'} size={58} alive={false} {...(outfit ? OutfitLayers(outfit) : {})} /></div>
          <BasketSvg id={basket} size={Math.min(96, 0.24 * (fieldRef.current?.clientWidth ?? 360))} />
        </div>
        {pop.map((p) => (
          <motion.span key={p.id} className={`sc-pop k-${p.kind}`} style={{ left: p.x, top: p.y }} initial={{ opacity: 1, y: 0, scale: 0.8 }} animate={{ opacity: 0, y: -40, scale: 1.2 }} transition={{ duration: 0.75 }}>
            {p.text}
          </motion.span>
        ))}
        {banner >= 0 && !result && (
          <div key={`b${banner}`} className="sc-banner">
            <small>{t.catcher.sky.stage(banner + 1, STAGES.length)}</small>
            <b>{t.catcher.sky.stages[STAGES[banner].id].name}</b>
            <span>{t.catcher.sky.stages[STAGES[banner].id].hint}</span>
          </div>
        )}
        <AnimatePresence>
          {count > 0 && (
            <motion.div key={count} className="sc-count" initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}>
              {count}
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={tplRef} hidden>
          {(['star', 'starRainbow', 'starMoon', 'starHeart', 'stormCloud'] as Kind[]).map((k) => (
            <div key={k} data-k={k}><ArtIcon id={k === 'star' ? 'star' : k} size="100%" /></div>
          ))}
          <div data-k="letter"><span className="sc-letter" /></div>
          <div data-k="comet"><span className="sc-comet"><ArtIcon id="starRainbow" size="100%" /></span></div>
          <div data-k="friend"><span className="sc-friend"><ArtIcon id="balloon" size={44} /><ArtIcon id="bunny" size={40} /></span></div>
          <div data-k="shot"><ArtIcon id="star" size={44} /></div>
          {trail.map((a) => <div key={a} data-trail><ArtIcon id={a} size={20} /></div>)}
          {POWERS.map((k) => (
            <div key={k} data-k={k}><span className="sc-power-orb"><ArtIcon id={POWER_ART[k]} size="70%" /></span></div>
          ))}
        </div>
      </div>
      <p className="sc-help">{t.catcher.help}</p>

      <WinScreen
        open={!!result}
        title={journey ? (result?.won ? t.catcher.sky.wonTitle : t.catcher.sky.lostTitle) : result?.best ? t.catcher.newRecord : t.catcher.timeUp}
        body={result && journey ? t.catcher.sky.body(result.score, result.won ? STAGES.length : result.stage ?? 0, STAGES.length) : result ? t.catcher.resultBody(result.score, result.caught, result.bestCombo) : ''}
        earned={result?.earned}
        expression={result?.best || result?.won ? 'sparkle' : 'happy'}
        extra={
          result && (journey || Object.keys(result.specials).length) ? (
            <div className="sc-extra">
            {journey && (
              <>
                {result.won && <StormCloudBoss mood={0} size={110} />}
                <div className="sc-word big">{WORD.split('').map((c, i) => <b key={i} className={result.letters?.[i] ? 'on' : ''}>{c}</b>)}</div>
                {!result.won && <p className="muted-text">{t.catcher.sky.tryAgain}</p>}
              </>
            )}
            <div className="sc-specials">
              {Object.entries(result.specials).map(([k, v]) => (
                <span key={k}><ArtIcon id={k === 'friend' ? 'bunny' : k === 'comet' ? 'starRainbow' : k} size={30} /> ×{v}</span>
              ))}
            </div>
            </div>
          ) : undefined
        }
        primary={{ label: t.common.playAgain, onClick: () => onExit(true) }}
        secondary={{ label: t.common.menu, onClick: () => onExit() }}
      />
      <ConfirmModal open={leave} title={t.common.leaveTitle} body={t.common.leaveBody} confirmLabel={t.common.leave} cancelLabel={t.common.stay} onCancel={() => setLeave(false)} onConfirm={() => onExit()} />
    </div>
  );
}

