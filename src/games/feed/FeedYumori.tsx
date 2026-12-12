import { useCallback, useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import GameHeader from '../../components/GameHeader';
import Yumori, { ALL_EXPRESSIONS, type Expression } from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { FOODS, FOOD_COMBOS, WISHES_PER_DAY, comboOf, type Food } from '../../data/foods';
import { todayKey } from '../../services/progress';
import type { SfxName } from '../../services/audio';
import './feed.css';

type Tab = 'treats' | 'play' | 'faces' | 'combos';
type Particle = { id: number; kind: 'heart' | 'crumb' | 'note' | 'sparkle'; x: number; y: number; c?: string };
type Bubble = { id: number; x: number; d: number; s: number };
type Ghost = { art: string; x: number; y: number; mode: 'drag' | 'fly'; food: Food; id: number };

const reactionFor = (food: Food): Expression => food.expression;

export default function FeedYumori() {
  const { t, sfx, update, progress, markPlayed, awardStars, pushToast, track, claimReward } = useApp();
  const [tab, setTab] = useState<Tab>('treats');
  const [expr, setExpr] = useState<Expression>('idle');
  const [say, setSay] = useState<string | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [sleeping, setSleeping] = useState(false);
  const [ball, setBall] = useState(0);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const [overYumori, setOverYumori] = useState(false);
  const controls = useAnimationControls();
  const stageRef = useRef<HTMLDivElement>(null);
  const yumoriRef = useRef<HTMLDivElement>(null);
  const resetTimer = useRef(0);
  const pid = useRef(0);
  const recentMeals = useRef<number[]>([]);
  const petAcc = useRef({ dist: 0, last: 0, x: 0, y: 0, down: false });
  const drag = useRef<{ startX: number; startY: number; moved: boolean; food: Food } | null>(null);
  const lastFood = useRef<{ id: string; at: number } | null>(null);
  const [wish, setWish] = useState<string | null>(null);
  const wishesLeft = progress.feed.wishDay === todayKey() ? WISHES_PER_DAY - (progress.feed.wishToday ?? 0) : WISHES_PER_DAY;

  useEffect(() => markPlayed('feed'), [markPlayed]);
  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const friendship = progress.feed.friendship;
  const level = Math.floor(friendship / 10) + 1;

  // every new friendship level, Yumori gives a little present (once per level)
  useEffect(() => {
    if (level < 2) return;
    const id = window.setTimeout(() => {
      if (claimReward(`feedLevel:${level}`, 2)) {
        sfx('tada');
        pushToast({ kind: 'stars', text: t.feed.levelGift(level), sub: t.common.starsEarned(2), art: 'ribbon' });
      }
    }, 700);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  // Yumori sometimes wishes for a treat (a few a day are worth a star)
  useEffect(() => {
    if (wish || sleeping || wishesLeft <= 0) return;
    const id = window.setTimeout(() => {
      const pick = FOODS[Math.floor(Math.random() * FOODS.length)].id;
      setWish(pick);
      sfx('twinkle');
    }, 5000 + Math.random() * 7000);
    return () => window.clearTimeout(id);
  }, [wish, sleeping, wishesLeft, sfx]);

  const emit = useCallback((kind: Particle['kind'], n: number, spread = 70) => {
    const add: Particle[] = Array.from({ length: n }, () => ({
      id: pid.current++,
      kind,
      x: (Math.random() - 0.5) * spread * 2,
      y: -Math.random() * 30,
      c: ['#ff9fbd', '#ffe27a', '#c9b6f2', '#a9e6c3'][Math.floor(Math.random() * 4)],
    }));
    setParticles((p) => [...p.slice(-24), ...add]);
    const ids = new Set(add.map((a) => a.id));
    window.setTimeout(() => setParticles((p) => p.filter((q) => !ids.has(q.id))), 1500);
  }, []);

  /** show an expression + line for a moment, record discoveries */
  const react = useCallback(
    (e: Expression, line: string | null, ms = 2600) => {
      setExpr(e);
      setSay(line);
      window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => {
        setExpr('idle');
        setSay(null);
      }, ms);
      if (!progress.feed.expressions.includes(e)) {
        update((p) => (p.feed.expressions.includes(e) ? p : { ...p, feed: { ...p.feed, expressions: [...p.feed.expressions, e] } }));
        awardStars(1);
        window.setTimeout(() => {
          sfx('sparkle');
          pushToast({ kind: 'info', text: t.feed.newExpression, sub: `${t.feed.expressions[e]} · ${t.common.starsEarned(1)}`, art: 'yumoriMini' });
        }, 500);
      }
    },
    [progress.feed.expressions, update, awardStars, sfx, pushToast, t],
  );

  const line = (k: string) => {
    const v = t.feed.reactions[k];
    return Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v;
  };

  const feed = (food: Food) => {
    if (sleeping) return;
    sfx(food.sound as SfxName);
    const now = Date.now();
    recentMeals.current = [...recentMeals.current.filter((x) => now - x < 30000), now];
    const full = recentMeals.current.length > 5;
    void controls.start({ scale: [1, 1.1, 0.95, 1.06, 1], transition: { duration: 0.6 } });
    emit('crumb', 6, 40);
    window.setTimeout(() => emit(food.expression === 'love' ? 'heart' : 'sparkle', 5), 300);
    // secret pair? (two treats in a row, within 20 seconds)
    const prev = lastFood.current && now - lastFood.current.at < 20000 ? lastFood.current.id : null;
    const combo = comboOf(prev, food.id);
    lastFood.current = combo ? null : { id: food.id, at: now };
    const wished = wish === food.id;
    if (wished) {
      setWish(null);
      window.setTimeout(() => { sfx('tada'); emit('sparkle', 8, 90); }, 250);
      react('sparkle', t.feed.wishYes, 2600);
      update((p) => {
        const today = todayKey();
        const n = p.feed.wishDay === today ? p.feed.wishToday ?? 0 : 0;
        return { ...p, feed: { ...p.feed, wishes: (p.feed.wishes ?? 0) + 1, wishDay: today, wishToday: n + 1 } };
      });
      awardStars(1);
      pushToast({ kind: 'stars', text: t.feed.wishDone, sub: t.common.starsEarned(1), art: food.id });
    } else if (combo) {
      window.setTimeout(() => { sfx('special'); emit('heart', 6, 80); }, 300);
      react('love', t.feed.comboLine(t.feed.combos[combo.id]), 2800);
      if (!(progress.feed.combos ?? []).includes(combo.id)) {
        update((p) => ({ ...p, feed: { ...p.feed, combos: [...(p.feed.combos ?? []).filter((c) => c !== combo.id), combo.id] } }));
        awardStars(2);
        window.setTimeout(() => pushToast({ kind: 'info', text: t.feed.comboFound, sub: `${t.feed.combos[combo.id]} · ${t.common.starsEarned(2)}`, art: combo.art }), 600);
      }
    } else {
      react(reactionFor(food), full ? line('full') : line(food.id));
    }
    track('feed');
    update((p) => ({
      ...p,
      feed: {
        ...p.feed,
        fed: p.feed.fed + 1,
        friendship: p.feed.friendship + 2,
        foodsTried: p.feed.foodsTried.includes(food.id) ? p.feed.foodsTried : [...p.feed.foodsTried, food.id],
      },
    }));
  };

  // ------- drag & drop treats (pointer events: mouse + touch) -------
  const overTarget = (x: number, y: number) => {
    const r = yumoriRef.current?.getBoundingClientRect();
    if (!r) return false;
    const pad = 20;
    return x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad;
  };

  const onFoodDown = (e: RPE<HTMLButtonElement>, food: Food) => {
    if (sleeping) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, startY: e.clientY, moved: false, food };
    sfx('tap');
  };
  const onFoodMove = (e: RPE<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 8) d.moved = true;
    if (d.moved) {
      setGhost({ art: d.food.id, x: e.clientX, y: e.clientY, mode: 'drag', food: d.food, id: 0 });
      setOverYumori(overTarget(e.clientX, e.clientY));
    }
  };
  const onFoodUp = (e: RPE<HTMLButtonElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    setOverYumori(false);
    if (!d.moved) {
      // tap: the treat floats over to Yumori
      const r = e.currentTarget.getBoundingClientRect();
      setGhost({ art: d.food.id, x: r.left + r.width / 2, y: r.top + r.height / 2, mode: 'fly', food: d.food, id: pid.current++ });
      return;
    }
    if (overTarget(e.clientX, e.clientY)) {
      setGhost(null);
      feed(d.food);
    } else {
      setGhost(null);
      sfx('whoosh');
    }
  };

  const mouthTarget = () => {
    const r = yumoriRef.current?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height * 0.72 } : { x: window.innerWidth / 2, y: 300 };
  };

  // ------- petting -------
  const onPetDown = (e: RPE<HTMLDivElement>) => {
    petAcc.current = { dist: 0, last: petAcc.current.last, x: e.clientX, y: e.clientY, down: true };
  };
  const onPetMove = (e: RPE<HTMLDivElement>) => {
    const p = petAcc.current;
    if (!p.down) return;
    p.dist += Math.hypot(e.clientX - p.x, e.clientY - p.y);
    p.x = e.clientX;
    p.y = e.clientY;
    if (p.dist > 70) {
      p.dist = 0;
      pet();
    }
  };
  const onPetUp = () => {
    if (petAcc.current.down && petAcc.current.dist < 10) pet();
    petAcc.current.down = false;
  };
  const pet = () => {
    const now = Date.now();
    if (now - petAcc.current.last < 450) return;
    petAcc.current.last = now;
    if (sleeping) {
      sfx('pet');
      emit('heart', 1, 20);
      return;
    }
    sfx(Math.random() < 0.4 ? 'giggle' : 'pet');
    void controls.start({ scaleY: [1, 0.9, 1.04, 1], scaleX: [1, 1.06, 0.98, 1], transition: { duration: 0.45 } });
    emit('heart', 3, 50);
    react(Math.random() < 0.5 ? 'blush' : 'happy', line('pet'), 2000);
    update((p) => ({ ...p, feed: { ...p.feed, pets: p.feed.pets + 1, friendship: p.feed.friendship + 1 } }));
  };

  // ------- play actions -------
  const playBall = () => {
    if (sleeping) return;
    setBall((b) => b + 1);
    sfx('boing');
    window.setTimeout(() => sfx('boing'), 550);
    void controls.start({ y: [0, -60, 0, -24, 0], transition: { duration: 0.9, delay: 0.25 } });
    react('happy', line('ball'));
    update((p) => ({ ...p, feed: { ...p.feed, friendship: p.feed.friendship + 1 } }));
  };
  const playBubbles = () => {
    if (sleeping) return;
    sfx('bubble');
    const add = Array.from({ length: 7 }, () => ({ id: pid.current++, x: 8 + Math.random() * 84, d: Math.random() * 0.8, s: 34 + Math.random() * 26 }));
    setBubbles((b) => [...b, ...add].slice(-14));
    react('surprised', line('bubbles'), 1800);
  };
  const popBubble = (id: number) => {
    sfx('pop');
    setBubbles((b) => b.filter((x) => x.id !== id));
    emit('sparkle', 2, 60);
    react('giggle', null, 1400);
    update((p) => ({ ...p, feed: { ...p.feed, friendship: p.feed.friendship + 1 } }));
  };
  const nap = () => {
    if (sleeping) return;
    setSleeping(true);
    sfx('yawn');
    react('sleepy', line('nap'), 999999);
    update((p) => ({ ...p, feed: { ...p.feed, naps: p.feed.naps + 1, friendship: p.feed.friendship + 1 } }));
  };
  const wake = () => {
    setSleeping(false);
    sfx('sparkle');
    react('cozy', line('wake'));
  };
  const dance = () => {
    if (sleeping) return;
    sfx('giggle');
    emit('note', 6, 90);
    void controls.start({ rotate: [0, -10, 10, -10, 10, 0], y: [0, -10, 0, -10, 0], transition: { duration: 1.2 } });
    react('wink', line('dance'));
    update((p) => ({ ...p, feed: { ...p.feed, friendship: p.feed.friendship + 1 } }));
  };

  // auto wake up after a cozy little nap
  useEffect(() => {
    if (!sleeping) return;
    const id = window.setTimeout(wake, 9000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleeping]);

  const target = ghost?.mode === 'fly' ? mouthTarget() : null;

  // a tapped treat flies to Yumori and is eaten when it lands (a timer, so it
  // never depends on an animation callback that may not fire)
  const feedRef = useRef(feed);
  feedRef.current = feed;
  const flyId = ghost?.mode === 'fly' ? ghost.id : null;
  useEffect(() => {
    if (flyId === null || !ghost) return;
    const food = ghost.food;
    const id = window.setTimeout(() => {
      setGhost((g) => (g && g.id === flyId ? null : g));
      feedRef.current(food);
    }, 560);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyId]);

  return (
    <div className="game-screen feed-game">
      <GameHeader title={t.games.feed.name} onBack={() => navigate('/game/feed')}>
        <span className="friend-meter">
          <span className="friend-label">♥ {t.feed.friendship} · {t.feed.level(level)}</span>
          <span className="friend-bar"><motion.span animate={{ width: `${(friendship % 10) * 10}%` }} /></span>
        </span>
      </GameHeader>

      <div className={`feed-stage ${sleeping ? 'night' : ''}`} ref={stageRef}>
        <div className="room-window" aria-hidden="true">
          <ArtIcon id={sleeping ? 'moon' : 'cloud'} size={46} />
        </div>
        <div className="room-rug" aria-hidden="true" />

        <AnimatePresence>
          {say && (
            <motion.div key={say} className="speech feed-speech" initial={{ opacity: 0, y: 10, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}>
              {say}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {wish && !say && !sleeping && (
            <motion.div key={wish} className="wish-bubble" initial={{ opacity: 0, scale: 0.5, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6 }} aria-live="polite">
              <ArtIcon id={wish} size={40} />
              <small>{t.feed.wishAsk}</small>
            </motion.div>
          )}
        </AnimatePresence>

        <div
          ref={yumoriRef}
          className={`feed-yumori ${overYumori ? 'target' : ''}`}
          onPointerDown={onPetDown}
          onPointerMove={onPetMove}
          onPointerUp={onPetUp}
          onPointerLeave={() => (petAcc.current.down = false)}
          role="button"
          tabIndex={0}
          aria-label={t.feed.pet}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && pet()}
        >
          <motion.div animate={controls}>
            <Yumori expression={overYumori ? 'surprised' : expr} size={190} />
          </motion.div>
          <div className="particles">
            {particles.map((p) => (
              <motion.span
                key={p.id}
                className={`pt pt-${p.kind}`}
                style={{ color: p.c, background: p.kind === 'crumb' ? '#e2ad6a' : undefined }}
                initial={{ x: 0, y: p.kind === 'crumb' ? 40 : 0, opacity: 1, scale: 0.5 }}
                animate={p.kind === 'crumb' ? { x: p.x, y: 90 - p.y, opacity: 0, scale: 1 } : { x: p.x, y: -110 + p.y, opacity: 0, scale: 1.3 }}
                transition={{ duration: 1.3, ease: 'easeOut' }}
              >
                {p.kind === 'heart' ? '♥' : p.kind === 'note' ? '♪' : p.kind === 'sparkle' ? '✦' : null}
              </motion.span>
            ))}
          </div>
          {sleeping && <div className="sleep-zz" aria-hidden="true">z z z</div>}
        </div>

        <AnimatePresence>
          {ball > 0 && (
            <motion.div
              key={ball}
              className="toy-ball"
              initial={{ x: -160, y: -40, rotate: 0, opacity: 1 }}
              animate={{ x: [-160, 0, 150], y: [-40, -150, 60], rotate: 720, opacity: [1, 1, 0] }}
              transition={{ duration: 1.4, ease: 'easeInOut' }}
              onAnimationComplete={() => setBall(0)}
            />
          )}
        </AnimatePresence>

        {bubbles.map((b) => (
          <motion.button
            key={b.id}
            className="bubble"
            style={{ left: `${b.x}%`, width: b.s, height: b.s }}
            initial={{ y: 40, opacity: 0, scale: 0.4 }}
            animate={{ y: -330, opacity: [0, 1, 1, 0.9], scale: 1, x: [0, 12, -12, 6] }}
            transition={{ duration: 6, delay: b.d, ease: 'linear' }}
            onAnimationComplete={() => setBubbles((bs) => bs.filter((x) => x.id !== b.id))}
            onPointerDown={() => popBubble(b.id)}
            aria-label="bubble"
          />
        ))}

        {sleeping && (
          <motion.button className="btn btn-primary wake-btn" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} onClick={wake}>
            ☀ {t.feed.wakeUp}
          </motion.button>
        )}
      </div>

      <div className="feed-panel">
        <div className="tabs" role="tablist">
          {(['treats', 'play', 'faces', 'combos'] as Tab[]).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); sfx('tap'); }}>
              {k === 'treats'
                ? t.feed.treats
                : k === 'play'
                  ? t.feed.play
                  : k === 'faces'
                    ? `${t.feed.collection} ${progress.feed.expressions.length}/${ALL_EXPRESSIONS.length}`
                    : `${t.feed.combosTab} ${(progress.feed.combos ?? []).length}/${FOOD_COMBOS.length}`}
            </button>
          ))}
        </div>

        {tab === 'treats' && (
          <>
            <p className="hint-text small">{t.feed.dragHint}</p>
            <div className="food-grid">
              {FOODS.map((f) => (
                <button
                  key={f.id}
                  className={`food-btn ${progress.feed.foodsTried.includes(f.id) ? 'tried' : ''}`}
                  onPointerDown={(e) => onFoodDown(e, f)}
                  onPointerMove={onFoodMove}
                  onPointerUp={onFoodUp}
                  onPointerCancel={() => { drag.current = null; setGhost(null); setOverYumori(false); }}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), feed(f))}
                  disabled={sleeping}
                  aria-label={t.feed.foods[f.id]}
                >
                  <ArtIcon id={f.id} size={44} />
                  <small>{t.feed.foods[f.id]}</small>
                </button>
              ))}
            </div>
          </>
        )}

        {tab === 'play' && (
          <div className="play-grid">
            <button className="play-btn" onClick={playBall} disabled={sleeping}><span className="pb-ball" />{t.feed.ball}</button>
            <button className="play-btn" onClick={playBubbles} disabled={sleeping}><span className="pb-bubble" />{t.feed.bubbles}</button>
            <button className="play-btn" onClick={dance} disabled={sleeping}><span className="pb-icon">♪</span>{t.feed.dance}</button>
            <button className="play-btn" onClick={sleeping ? wake : nap}><ArtIcon id="moon" size={34} />{sleeping ? t.feed.wakeUp : t.feed.nap}</button>
          </div>
        )}

        {tab === 'combos' && (
          <>
            <p className="hint-text small">{t.feed.combosHint}</p>
            <div className="combo-grid">
              {FOOD_COMBOS.map((c) => {
                const got = (progress.feed.combos ?? []).includes(c.id);
                return (
                  <div key={c.id} className={`combo-card ${got ? '' : 'locked'}`}>
                    <span className="combo-pair">
                      <ArtIcon id={c.a} size={30} />
                      <b>+</b>
                      {got ? <ArtIcon id={c.b} size={30} /> : <span className="combo-q">?</span>}
                    </span>
                    <small>{got ? t.feed.combos[c.id] : t.feed.comboSecret}</small>
                  </div>
                );
              })}
            </div>
            <p className="hint-text small">{t.feed.wishStatus(progress.feed.wishes ?? 0, Math.max(0, wishesLeft))}</p>
          </>
        )}

        {tab === 'faces' && (
          <div className="face-grid">
            {ALL_EXPRESSIONS.map((e) => {
              const got = progress.feed.expressions.includes(e);
              return (
                <button
                  key={e}
                  className={`face-btn ${got ? '' : 'locked'}`}
                  disabled={!got || sleeping}
                  onClick={() => { sfx('pop'); react(e, t.feed.expressions[e], 1800); }}
                  aria-label={got ? t.feed.expressions[e] : '?'}
                >
                  <Yumori expression={got ? e : 'idle'} size={44} alive={false} />
                  <small>{got ? t.feed.expressions[e] : '?'}</small>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {ghost && (
        <motion.div
          className={`food-ghost ${overYumori ? 'over' : ''}`}
          key={ghost.mode === 'fly' ? `fly${ghost.id}` : 'drag'}
          initial={{ left: ghost.x, top: ghost.y, scale: 1 }}
          animate={ghost.mode === 'fly' && target ? { left: [ghost.x, target.x], top: [ghost.y, target.y - 60, target.y], scale: [1, 1.2, 0.4] } : { left: ghost.x, top: ghost.y }}
          transition={ghost.mode === 'fly' ? { duration: 0.55, ease: 'easeInOut' } : { duration: 0 }}
          style={{ left: ghost.x, top: ghost.y }}
        >
          <ArtIcon id={ghost.art} size={64} />
        </motion.div>
      )}
    </div>
  );
}
