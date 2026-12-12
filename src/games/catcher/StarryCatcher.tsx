import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ConfirmModal } from '../../components/Modal';
import Yumori from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { IconLock } from '../../components/Icons';
import './catcher.css';

export const GAME_SECONDS = 60;
const HEARTS = 3;

type Kind = 'star' | 'starRainbow' | 'starMoon' | 'starHeart' | 'stormCloud';
export const SPECIALS: Kind[] = ['starRainbow', 'starMoon', 'starHeart'];

export const BASKETS = [
  { id: 'classic', need: 0, body: '#f6d39c', rim: '#d9a866', deco: '#ffe27a' },
  { id: 'sakura', need: 40, body: '#ffc2d6', rim: '#ff9fbd', deco: '#fff' },
  { id: 'mint', need: 80, body: '#bfefd8', rim: '#8fdcb8', deco: '#fff0a8' },
  { id: 'cloud', need: 120, body: '#e9f8ff', rim: '#c9e7ff', deco: '#ffc2d6' },
  { id: 'lavender', need: 180, body: '#e0d2ff', rim: '#b59ce8', deco: '#ffe27a' },
  { id: 'golden', need: 250, body: '#ffe27a', rim: '#ffcf4a', deco: '#ff8fb1' },
];

export function BasketSvg({ id, size = 90 }: { id: string; size?: number }) {
  const b = BASKETS.find((x) => x.id === id) ?? BASKETS[0];
  return (
    <svg viewBox="-50 -30 100 60" width={size} height={size * 0.6} aria-hidden="true">
      <path d="M-46 -14 H46 L36 22 C 34 28 -34 28 -36 22Z" fill={b.body} stroke="#6b4a5a" strokeWidth={3} strokeLinejoin="round" />
      <path d="M-42 -2 H42 M-39 10 H39" stroke={b.rim} strokeWidth={3} />
      <rect x={-50} y={-20} width={100} height={10} rx={5} fill={b.rim} stroke="#6b4a5a" strokeWidth={3} />
      {[-24, 0, 24].map((x) => <circle key={x} cx={x} cy={6} r={3.2} fill={b.deco} />)}
    </svg>
  );
}

interface Obj {
  el: HTMLDivElement;
  kind: Kind;
  x: number;
  y: number;
  vy: number;
  sway: number;
  phase: number;
  size: number;
}

interface Result {
  score: number;
  caught: number;
  best: boolean;
  earned: number;
  specials: Partial<Record<Kind, number>>;
  bestCombo: number;
}

function Game({ basket, onExit }: { basket: string; onExit: (again?: boolean) => void }) {
  const { t, sfx, update, awardStars, track, progress } = useApp();
  const fieldRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const tplRef = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(3);
  const [hud, setHud] = useState({ score: 0, time: GAME_SECONDS, hearts: HEARTS, combo: 0, mult: 1 });
  const [pop, setPop] = useState<{ id: number; x: number; y: number; text: string; kind: string }[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [leave, setLeave] = useState(false);
  const [hurt, setHurt] = useState(0);
  const st = useRef({
    running: false, objs: [] as Obj[], px: 0.5, target: 0.5, keys: 0, t: 0, spawn: 0, score: 0, hearts: HEARTS,
    combo: 0, bestCombo: 0, caught: 0, specials: {} as Partial<Record<Kind, number>>, ended: false, last: 0, popId: 0,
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
  }, [awardStars, progress.catcher.best, sfx, track, update]);

  // main loop (depends only on the countdown, so app updates never restart or double it)
  const finishRef = useRef(finish);
  finishRef.current = finish;
  const sfxRef = useRef(sfx);
  sfxRef.current = sfx;
  const comboLabel = useRef(t.catcher.combo);
  comboLabel.current = t.catcher.combo;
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
      if (r < cloudP) kind = 'stormCloud';
      else if (r < cloudP + 0.035) kind = 'starRainbow';
      else if (r < cloudP + 0.06) kind = 'starMoon';
      else if (r < cloudP + 0.075 && s.hearts < HEARTS) kind = 'starHeart';
      const tpl = tplRef.current?.querySelector(`[data-k="${kind}"]`);
      const el = document.createElement('div');
      el.className = `sc-obj sc-${kind}`;
      el.innerHTML = tpl?.innerHTML ?? '';
      const size = kind === 'stormCloud' ? 56 : kind === 'star' ? 40 : 46;
      el.style.width = el.style.height = `${size}px`;
      field.appendChild(el);
      const H = field.clientHeight;
      const speed = (130 + Math.min(200, elapsed * 3.2)) * (H / 560) * (kind === 'starMoon' ? 0.7 : kind === 'starRainbow' ? 1.25 : 1);
      s.objs.push({ el, kind, x: 24 + Math.random() * (W - 48), y: -size, vy: speed * (0.85 + Math.random() * 0.3), sway: kind === 'stormCloud' ? 18 : 8, phase: Math.random() * 6, size });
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
      const pw = Math.min(96, W * 0.24);
      if (playerRef.current) playerRef.current.style.transform = `translate3d(${px - pw / 2}px,0,0)`;
      const catchY = H - 70;

      s.spawn -= dt;
      if (s.spawn <= 0) {
        spawn(W);
        s.spawn = Math.max(0.36, 0.78 - s.t * 0.007) * (0.8 + Math.random() * 0.4);
      }
      for (const o of [...s.objs]) {
        o.y += o.vy * dt;
        const ox = o.x + Math.sin(s.t * 2 + o.phase) * o.sway;
        o.el.style.transform = `translate3d(${ox - o.size / 2}px,${o.y - o.size / 2}px,0) rotate(${Math.sin(s.t * 3 + o.phase) * 12}deg)`;
        const inBasket = o.y > catchY - 18 && o.y < catchY + 22 && Math.abs(ox - px) < pw * 0.55;
        if (inBasket) {
          o.el.remove();
          s.objs.splice(s.objs.indexOf(o), 1);
          if (o.kind === 'stormCloud') {
            s.hearts -= 1;
            s.combo = 0;
            sfxRef.current('thud');
            setHurt((h) => h + 1);
            addPop(ox, catchY - 30, '−♥', 'bad');
            if (s.hearts <= 0) finishRef.current();
          } else {
            s.combo += 1;
            s.bestCombo = Math.max(s.bestCombo, s.combo);
            const mult = Math.min(4, 1 + Math.floor(s.combo / 5));
            const base = o.kind === 'starRainbow' ? 5 : o.kind === 'starMoon' ? 3 : o.kind === 'starHeart' ? 2 : 1;
            s.score += base * mult;
            s.caught += 1;
            if (o.kind !== 'star') {
              s.specials[o.kind] = (s.specials[o.kind] ?? 0) + 1;
              sfxRef.current('bonus');
              if (o.kind === 'starHeart') s.hearts = Math.min(HEARTS, s.hearts + 1);
            } else sfxRef.current('catch', { pitch: 1 + Math.min(0.5, (s.combo % 5) * 0.06) });
            if (s.combo > 0 && s.combo % 5 === 0) {
              sfxRef.current('combo');
              addPop(px, catchY - 60, `${comboLabel.current} ×${mult}`, 'combo');
            } else addPop(ox, catchY - 30, `+${base * mult}`, o.kind);
          }
        } else if (o.y > H + o.size) {
          o.el.remove();
          s.objs.splice(s.objs.indexOf(o), 1);
          if (o.kind !== 'stormCloud' && s.combo > 0) {
            s.combo = 0;
            sfxRef.current('missNote');
          }
        }
      }
      if (s.t >= GAME_SECONDS) finishRef.current();
      if (s.running) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    hudTimer = window.setInterval(() => {
      setHud({ score: s.score, time: Math.max(0, Math.ceil(GAME_SECONDS - s.t)), hearts: s.hearts, combo: s.combo, mult: Math.min(4, 1 + Math.floor(s.combo / 5)) });
    }, 100);
    return () => {
      s.running = false;
      cancelAnimationFrame(raf);
      window.clearInterval(hudTimer);
      s.objs.forEach((o) => o.el.remove());
      s.objs = [];
    };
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
        className="sc-field"
        ref={fieldRef}
        onPointerDown={(e) => point(e.clientX)}
        onPointerMove={(e) => point(e.clientX)}
        role="application"
        aria-label={t.catcher.aria}
      >
        <div className="sc-sky-deco" aria-hidden="true">
          <ArtIcon id="moon" size={54} className="sc-moon" />
          <ArtIcon id="cloud" size={80} className="sc-cloud c1" />
          <ArtIcon id="cloud" size={60} className="sc-cloud c2" />
        </div>
        {hud.combo >= 5 && <div className="sc-combo" key={hud.mult}>{t.catcher.combo} ×{hud.mult}</div>}
        <div className={`sc-player ${hurt ? 'hurt' : ''}`} ref={playerRef} key={`p${hurt}`}>
          <div className="sc-yumori"><Yumori expression={hud.hearts <= 1 ? 'surprised' : hud.combo >= 5 ? 'excited' : 'happy'} size={58} alive={false} /></div>
          <BasketSvg id={basket} size={Math.min(96, 0.24 * (fieldRef.current?.clientWidth ?? 360))} />
        </div>
        {pop.map((p) => (
          <motion.span key={p.id} className={`sc-pop k-${p.kind}`} style={{ left: p.x, top: p.y }} initial={{ opacity: 1, y: 0, scale: 0.8 }} animate={{ opacity: 0, y: -40, scale: 1.2 }} transition={{ duration: 0.75 }}>
            {p.text}
          </motion.span>
        ))}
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
        </div>
      </div>
      <p className="sc-help">{t.catcher.help}</p>

      <WinScreen
        open={!!result}
        title={result?.best ? t.catcher.newRecord : t.catcher.timeUp}
        body={result ? t.catcher.resultBody(result.score, result.caught, result.bestCombo) : ''}
        earned={result?.earned}
        expression={result?.best ? 'sparkle' : 'happy'}
        extra={
          result && Object.keys(result.specials).length ? (
            <div className="sc-specials">
              {Object.entries(result.specials).map(([k, v]) => (
                <span key={k}><ArtIcon id={k} size={30} /> ×{v}</span>
              ))}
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

export default function StarryCatcher() {
  const { t, progress, update, sfx, markPlayed } = useApp();
  const [playing, setPlaying] = useState(0);
  const basket = progress.catcher.basket;

  if (playing) {
    return (
      <Game
        key={playing}
        basket={basket}
        onExit={(again) => {
          if (again) {
            markPlayed('catcher');
            setPlaying((p) => p + 1);
          } else setPlaying(0);
        }}
      />
    );
  }

  return (
    <div className="game-screen">
      <GameHeader title={t.games.catcher.name} onBack={() => navigate('/game/catcher')} />
      <div className="sc-menu">
        <motion.div className="sc-menu-hero" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <Yumori expression="excited" size={110} />
          <BasketSvg id={basket} size={110} />
        </motion.div>
        <div className="sc-best card">
          <span>{t.explore.best}: <b>{progress.catcher.best}</b></span>
          <span>{t.catcher.caughtTotal}: <b>{progress.catcher.totalCaught}</b></span>
        </div>
        <div className="sc-legend card">
          {[['star', '+1'], ['starRainbow', '+5'], ['starMoon', '+3'], ['starHeart', '+♥'], ['stormCloud', '−♥']].map(([k, v]) => (
            <span key={k}><ArtIcon id={k} size={32} /><small>{v}</small></span>
          ))}
        </div>
        <h2 className="section-title">{t.catcher.baskets}</h2>
        <div className="sc-baskets">
          {BASKETS.map((b) => {
            const open = progress.catcher.best >= b.need;
            return (
              <button
                key={b.id}
                className={`sc-basket ${basket === b.id ? 'on' : ''} ${open ? '' : 'locked'}`}
                onClick={() => {
                  if (!open) return sfx('wrong');
                  sfx('equip');
                  update((p) => ({ ...p, catcher: { ...p.catcher, basket: b.id } }));
                }}
                aria-pressed={basket === b.id}
                aria-label={`${t.catcher.basketNames[b.id]}${open ? '' : ` — ${t.catcher.basketNeed(b.need)}`}`}
              >
                <BasketSvg id={b.id} size={64} />
                <small>{open ? t.catcher.basketNames[b.id] : <><IconLock size={12} /> {b.need}</>}</small>
              </button>
            );
          })}
        </div>
        <button className="btn btn-primary btn-big" onClick={() => { sfx('start'); markPlayed('catcher'); setPlaying(1); }}>
          {t.common.play} ▸
        </button>
      </div>
    </div>
  );
}
