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
import { hasExtra } from '../../data/specials';
import { openSpecial, SpecialTag } from '../../components/SpecialLock';
import './catcher.css';
import { BASKETS, BasketSvg } from './baskets';
export { BASKETS, BasketSvg };

export const GAME_SECONDS = 60;
const HEARTS = 3;

type Power = 'pMagnet' | 'pShield' | 'pSlow' | 'pBig';
type Kind = 'star' | 'starRainbow' | 'starMoon' | 'starHeart' | 'stormCloud' | Power;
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
  const [hud, setHud] = useState({ score: 0, time: GAME_SECONDS, hearts: HEARTS, combo: 0, mult: 1, powers: {} as Partial<Record<Power, number>>, fever: false });
  const [pop, setPop] = useState<{ id: number; x: number; y: number; text: string; kind: string }[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [leave, setLeave] = useState(false);
  const [hurt, setHurt] = useState(0);
  const st = useRef({
    running: false, objs: [] as Obj[], px: 0.5, target: 0.5, keys: 0, t: 0, spawn: 0, score: 0, hearts: HEARTS,
    combo: 0, bestCombo: 0, caught: 0, specials: {} as Partial<Record<Kind, number>>, ended: false, last: 0, popId: 0,
    /** power-up -> game time (s.t) it ends */
    power: {} as Partial<Record<Power, number>>, fever: 0, powersUsed: 0,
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
  const powerLabel = useRef(t.catcher.powers);
  powerLabel.current = t.catcher.powers;
  const feverLabel = useRef(t.catcher.fever);
  feverLabel.current = t.catcher.fever;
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
      const tpl = tplRef.current?.querySelector(`[data-k="${kind}"]`);
      const el = document.createElement('div');
      el.className = `sc-obj sc-${kind}`;
      el.innerHTML = tpl?.innerHTML ?? '';
      const isPower = (POWERS as Kind[]).includes(kind);
      const size = kind === 'stormCloud' ? 56 : kind === 'star' ? 40 : isPower ? 50 : 46;
      el.style.width = el.style.height = `${size}px`;
      field.appendChild(el);
      const H = field.clientHeight;
      const speed = (130 + Math.min(200, elapsed * 3.2)) * (H / 560) * (kind === 'starMoon' ? 0.7 : kind === 'starRainbow' ? 1.25 : isPower ? 0.8 : 1) * (fever ? 1.15 : 1);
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
      const big = (s.power.pBig ?? 0) > s.t;
      const pw = Math.min(96, W * 0.24) * (big ? 1.45 : 1);
      if (playerRef.current) playerRef.current.style.transform = `translate3d(${px - Math.min(96, W * 0.24) / 2}px,0,0) scale(${big ? 1.45 : 1})`;
      const slow = (s.power.pSlow ?? 0) > s.t ? 0.5 : 1;
      const magnet = (s.power.pMagnet ?? 0) > s.t;
      const catchY = H - 70;

      s.spawn -= dt;
      if (s.spawn <= 0) {
        spawn(W);
        s.spawn = Math.max(0.36, 0.78 - s.t * 0.007) * (0.8 + Math.random() * 0.4) * (s.t < s.fever ? 0.45 : 1);
      }
      for (const o of [...s.objs]) {
        o.y += o.vy * dt * slow;
        // magnet: good things drift towards the basket
        if (magnet && o.kind !== 'stormCloud' && o.y > H * 0.3) o.x += (px - o.x) * Math.min(1, dt * 3.2);
        const ox = o.x + Math.sin(s.t * 2 + o.phase) * o.sway;
        o.el.style.transform = `translate3d(${ox - o.size / 2}px,${o.y - o.size / 2}px,0) rotate(${Math.sin(s.t * 3 + o.phase) * 12}deg)`;
        const inBasket = o.y > catchY - 18 && o.y < catchY + 22 && Math.abs(ox - px) < pw * 0.55;
        if (inBasket) {
          o.el.remove();
          s.objs.splice(s.objs.indexOf(o), 1);
          if ((POWERS as Kind[]).includes(o.kind)) {
            const pk = o.kind as Power;
            s.power = { ...s.power, [pk]: s.t + POWER_SECS[pk] };
            s.powersUsed += 1;
            sfxRef.current('special');
            addPop(ox, catchY - 40, powerLabel.current[pk], 'power');
          } else if (o.kind === 'stormCloud' && (s.power.pShield ?? 0) > s.t) {
            // the bubble pops instead of a heart
            s.power = { ...s.power, pShield: 0 };
            sfxRef.current('pop');
            addPop(ox, catchY - 30, '✦', 'power');
          } else if (o.kind === 'stormCloud') {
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
            if (s.combo > 0 && s.combo % FEVER_EVERY === 0) {
              s.fever = s.t + FEVER_SECS;
              s.objs.filter((x) => x.kind === 'stormCloud').forEach((x) => { x.el.remove(); s.objs.splice(s.objs.indexOf(x), 1); });
              sfxRef.current('combo');
              addPop(W / 2, catchY - 90, feverLabel.current, 'fever');
            } else if (s.combo > 0 && s.combo % 5 === 0) {
              sfxRef.current('combo');
              addPop(px, catchY - 60, `${comboLabel.current} ×${mult}`, 'combo');
            } else addPop(ox, catchY - 30, `+${base * mult}`, o.kind);
          }
        } else if (o.y > H + o.size) {
          o.el.remove();
          s.objs.splice(s.objs.indexOf(o), 1);
          if (o.kind !== 'stormCloud' && !(POWERS as Kind[]).includes(o.kind) && s.combo > 0) {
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
      const powers: Partial<Record<Power, number>> = {};
      POWERS.forEach((k) => {
        const left = (s.power[k] ?? 0) - s.t;
        if (left > 0) powers[k] = left / POWER_SECS[k];
      });
      setHud({ score: s.score, time: Math.max(0, Math.ceil(GAME_SECONDS - s.t)), hearts: s.hearts, combo: s.combo, mult: Math.min(4, 1 + Math.floor(s.combo / 5)), powers, fever: s.t < s.fever });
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
        className={`sc-field ${hud.fever ? 'fever' : ''} ${hud.powers.pSlow ? 'slowmo' : ''}`}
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
          {POWERS.map((k) => (
            <div key={k} data-k={k}><span className="sc-power-orb"><ArtIcon id={POWER_ART[k]} size="70%" /></span></div>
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
        <div className="sc-legend card powers">
          <b className="sc-legend-title">{t.catcher.powersTitle}</b>
          {POWERS.map((k) => (
            <span key={k}><ArtIcon id={POWER_ART[k]} size={30} /><small>{t.catcher.powers[k]}</small></span>
          ))}
          <p className="muted-text small">{t.catcher.powersHint}</p>
        </div>
        <h2 className="section-title">{t.catcher.baskets}</h2>
        <div className="sc-baskets">
          {BASKETS.map((b) => {
            const open = b.special ? hasExtra(progress, `basket:${b.id}`) : progress.catcher.best >= b.need;
            return (
              <button
                key={b.id}
                className={`sc-basket ${basket === b.id ? 'on' : ''} ${open ? '' : 'locked'}`}
                onClick={() => {
                  if (!open) {
                    if (b.special) return openSpecial({ pack: b.special, label: t.catcher.basketNames[b.id], art: <BasketSvg id={b.id} size={120} /> });
                    return sfx('wrong');
                  }
                  sfx('equip');
                  update((p) => ({ ...p, catcher: { ...p.catcher, basket: b.id } }));
                }}
                aria-pressed={basket === b.id}
                aria-label={`${t.catcher.basketNames[b.id]}${open ? '' : b.special ? ` — ${t.special.exclusive}` : ` — ${t.catcher.basketNeed(b.need)}`}`}
              >
                <BasketSvg id={b.id} size={64} />
                <small>{open ? t.catcher.basketNames[b.id] : b.special ? <SpecialTag pack={b.special} /> : <><IconLock size={12} /> {b.need}</>}</small>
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
