import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { getQuery, navigate } from '../../hooks/useHashRoute';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ConfirmModal } from '../../components/Modal';
import Yumori from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { IconLock, IconTrash } from '../../components/Icons';
import {
  CUSTOMERS, DECOR, INGREDIENTS, INGREDIENT_SOUND, PATIENCE, RECIPES, SHIFT_SIZE, TIP_STREAK, rateOrder, todaysSpecial,
  type CafeLevel, type Ingredient, type Recipe,
} from './cafeData';
import './cafe.css';

interface Order {
  n: number;
  customer: (typeof CUSTOMERS)[number];
  recipe: Recipe;
  patience: number;
  /** today's special: worth a bonus star when made perfectly */
  special: boolean;
}

interface Served {
  hearts: number;
  exact: boolean;
  recipe: string;
  customer: string;
  left: boolean;
  special?: boolean;
  tip?: boolean;
}

function CafeScene({ cafeStars, children }: { cafeStars: number; children?: React.ReactNode }) {
  return (
    <div className="cafe-scene">
      <div className="cafe-wall">
        <span className="cafe-sign">Yumori Café</span>
        {DECOR.filter((d) => cafeStars >= d.need).map((d, i) => (
          <span key={d.id} className={`cafe-decor d-${d.id}`} style={{ animationDelay: `${i * 0.4}s` }}>
            <ArtIcon id={d.art} size={d.id === 'lights' ? 120 : 46} />
          </span>
        ))}
      </div>
      {children}
      <div className="cafe-counter" />
    </div>
  );
}

function Shift({ level, onDone, onExit }: { level: CafeLevel; onDone: (s: Served[]) => void; onExit: () => void }) {
  const { t, sfx, progress } = useApp();
  const served0 = progress.cafe.served;
  const [orders] = useState<Order[]>(() => {
    const recipes = RECIPES.filter((r) => served0 >= r.need);
    const customers = CUSTOMERS.filter((c) => served0 >= c.need);
    const special = todaysSpecial(served0);
    // today's special is ordered once in every shift (on order 2-4)
    const specialAt = 2 + Math.floor(Math.random() * 3);
    // later orders of a shift are a bit more complex & a bit less patient
    return Array.from({ length: SHIFT_SIZE }, (_, n) => {
      const pool = n < 2 ? recipes.filter((r) => r.steps.length <= 3) : recipes;
      const recipe = n === specialAt ? special : pool[Math.floor(Math.random() * pool.length)];
      return {
        n,
        recipe,
        special: n === specialAt,
        customer: customers[Math.floor(Math.random() * customers.length)],
        patience: PATIENCE[level] * (1 - n * 0.05) + recipe.steps.length * 2,
      };
    });
  });
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<'arrive' | 'order' | 'react' | 'done'>('arrive');
  const [made, setMade] = useState<Ingredient[]>([]);
  const [left, setLeft] = useState(1);
  const [reaction, setReaction] = useState<Served | null>(null);
  const [showSteps, setShowSteps] = useState(true);
  const [leave, setLeave] = useState(false);
  const results = useRef<Served[]>([]);
  const streak = useRef(0);
  const [tipPop, setTipPop] = useState(0);
  const order = orders[idx];
  const startedAt = useRef(0);
  const leftRef = useRef(1);
  const barRef = useRef<HTMLSpanElement>(null);
  const alive = useRef(true);
  useEffect(() => () => {
    alive.current = false;
  }, []);

  // customer arrives → order appears
  useEffect(() => {
    if (phase !== 'arrive') return;
    sfx('bell');
    const id = window.setTimeout(() => {
      setPhase('order');
      sfx('order');
      startedAt.current = performance.now();
      setShowSteps(true);
    }, 900);
    return () => window.clearTimeout(id);
  }, [phase, idx, sfx]);

  // hard mode: memorise the recipe
  useEffect(() => {
    if (phase !== 'order' || level !== 'hard') return;
    const id = window.setTimeout(() => setShowSteps(false), 3200);
    return () => window.clearTimeout(id);
  }, [phase, level, idx]);

  const finishOrder = useCallback(
    (res: Served) => {
      results.current.push(res);
      setReaction(res);
      setPhase('react');
      window.setTimeout(() => {
        if (!alive.current) return;
        setMade([]);
        setReaction(null);
        if (idx + 1 >= orders.length) {
          setPhase('done');
          onDone(results.current);
        } else {
          setIdx((i) => i + 1);
          setPhase('arrive');
          setLeft(1);
        }
      }, 1700);
    },
    [idx, orders.length, onDone],
  );

  // patience timer
  useEffect(() => {
    if (phase !== 'order') return;
    let raf = 0;
    let lastState = 0;
    const tick = () => {
      const p = 1 - (performance.now() - startedAt.current) / 1000 / order.patience;
      leftRef.current = Math.max(0, p);
      if (barRef.current) barRef.current.style.width = `${leftRef.current * 100}%`;
      const now = performance.now();
      if (now - lastState > 250) {
        lastState = now;
        setLeft(leftRef.current);
      }
      if (p <= 0) {
        sfx('leave');
        streak.current = 0;
        finishOrder({ hearts: 0, exact: false, recipe: order.recipe.id, customer: order.customer.id, left: true });
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, order, finishOrder, sfx]);

  const add = (ing: Ingredient) => {
    if (phase !== 'order' || made.length >= 5) return;
    sfx(INGREDIENT_SOUND[ing]);
    setMade((m) => [...m, ing]);
  };

  const serve = () => {
    if (phase !== 'order' || !made.length) return;
    const r = rateOrder(made, order.recipe.steps, leftRef.current);
    // three perfect orders in a row: the customer leaves a tip
    streak.current = r.hearts === 3 ? streak.current + 1 : 0;
    const tip = r.hearts === 3 && streak.current % TIP_STREAK === 0;
    if (tip) {
      setTipPop((n) => n + 1);
      window.setTimeout(() => sfx('coin'), 900);
    }
    sfx('serve');
    window.setTimeout(() => sfx(r.hearts >= 2 ? 'happy' : r.hearts === 1 ? 'coin' : 'wrong'), 250);
    if (r.hearts === 3) window.setTimeout(() => sfx('coin'), 650);
    finishOrder({ hearts: r.hearts, exact: r.exact, recipe: order.recipe.id, customer: order.customer.id, left: false, special: order.special && r.hearts === 3, tip });
  };

  const step = made.length;
  const want = order.recipe.steps;
  const heartsSoFar = results.current.reduce((a, b) => a + b.hearts, 0);

  return (
    <div className="game-screen cafe-game">
      <GameHeader title={t.games.cafe.name} onBack={() => setLeave(true)}>
        <span className="stat"><small>{t.cafe.order}</small><b>{Math.min(idx + 1, orders.length)}/{orders.length}</b></span>
        <span className="stat"><small>{t.cafe.hearts}</small><b className="pink">♥ {heartsSoFar}</b></span>
      </GameHeader>

      <CafeScene cafeStars={progress.cafe.cafeStars}>
        <AnimatePresence mode="wait">
          {phase !== 'done' && (
            <motion.div
              key={idx}
              className="cafe-customer"
              initial={{ x: 220, opacity: 0 }}
              animate={{ x: 0, opacity: 1, y: [0, -6, 0] }}
              exit={{ x: -240, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 120, damping: 16 }}
            >
              <ArtIcon id={order.customer.art} size={96} />
              <AnimatePresence>
                {reaction && (
                  <motion.span className="cafe-react" initial={{ scale: 0, y: 0 }} animate={{ scale: 1, y: -20 }} exit={{ opacity: 0 }}>
                    {reaction.left ? '💭' : '♥'.repeat(reaction.hearts) || '…'}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {phase === 'order' && (
          <motion.div className="cafe-bubble" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} key={`b${idx}`}>
            <p className="cb-greet">“{t.cafe.greets[order.customer.id]?.[order.n % 3] ?? t.cafe.greets.bunny[0]}”</p>
            {order.special && <span className="cb-special">★ {t.cafe.special}</span>}
            <div className="cb-dish">
              <ArtIcon id={order.recipe.art} size={54} />
              <strong>{t.cafe.recipes[order.recipe.id]}</strong>
            </div>
            <div className="cb-steps" aria-label={t.cafe.steps}>
              {want.map((ing, i) => (
                <span key={i} data-ing={ing} className={`cb-step ${i < step ? (made[i] === ing ? 'ok' : 'bad') : ''} ${level === 'easy' && i === step ? 'next' : ''}`}>
                  {showSteps || i < step ? <ArtIcon id={ing} size={26} /> : <b>?</b>}
                </span>
              ))}
            </div>
            <div className={`patience ${left < 0.3 ? 'low' : ''}`} aria-label={t.cafe.patience}>
              <span ref={barRef} style={{ width: `${left * 100}%` }} />
            </div>
          </motion.div>
        )}
        {phase === 'react' && reaction && (
          <motion.div className="cafe-bubble small" initial={{ scale: 0.6 }} animate={{ scale: 1 }}>
            <strong>{reaction.left ? t.cafe.leftLine : t.cafe.lines[Math.min(3, reaction.hearts)]}</strong>
            {reaction.special && <small className="cb-bonus">★ {t.cafe.specialDone}</small>}
          </motion.div>
        )}
        <AnimatePresence>
          {tipPop > 0 && phase === 'react' && reaction?.tip && (
            <motion.div key={tipPop} className="cafe-tip" initial={{ y: 0, opacity: 0, scale: 0.6 }} animate={{ y: -50, opacity: 1, scale: 1.1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }}>
              <ArtIcon id="honey" size={30} /> {t.cafe.tip}
            </motion.div>
          )}
        </AnimatePresence>
      </CafeScene>

      <div className="cafe-tray">
        <div className="cafe-made" aria-live="polite" aria-label={t.cafe.tray}>
          <Yumori expression={phase === 'react' ? (reaction && reaction.hearts >= 2 ? 'happy' : 'blush') : made.length ? 'yum' : 'idle'} size={52} alive={false} />
          <div className="made-list">
            <AnimatePresence>
              {made.map((m, i) => (
                <motion.span key={`${i}-${m}`} initial={{ y: -30, opacity: 0, scale: 0.5 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ scale: 0 }}>
                  <ArtIcon id={m} size={34} />
                </motion.span>
              ))}
            </AnimatePresence>
            {!made.length && <span className="muted-text">{t.cafe.empty}</span>}
          </div>
          <button className="icon-btn sm" onClick={() => { if (made.length) { sfx('remove'); setMade([]); } }} aria-label={t.cafe.trash} disabled={!made.length}>
            <IconTrash size={18} />
          </button>
        </div>
        <motion.button className="btn btn-primary cafe-serve" onClick={serve} disabled={phase !== 'order' || !made.length} whileTap={{ scale: 0.95 }}>
          {t.cafe.serve} ▸
        </motion.button>
      </div>

      <div className="ingredients" role="group" aria-label={t.cafe.ingredients}>
        {INGREDIENTS.map((ing) => (
          <motion.button key={ing} data-ing={ing} className="ing" onClick={() => add(ing)} whileTap={{ scale: 0.88, rotate: -4 }} disabled={phase !== 'order'}>
            <ArtIcon id={ing} size={40} />
            <small>{t.cafe.ing[ing]}</small>
          </motion.button>
        ))}
      </div>

      <ConfirmModal open={leave} title={t.common.leaveTitle} body={t.common.leaveBody} confirmLabel={t.common.leave} cancelLabel={t.common.stay} onCancel={() => setLeave(false)} onConfirm={onExit} />
    </div>
  );
}

export default function Cafe() {
  const { t, progress, update, awardStars, track, sfx, markPlayed, pushToast } = useApp();
  const q = getQuery('d') as CafeLevel | null;
  const [level, setLevel] = useState<CafeLevel>(q && q in PATIENCE ? q : 'easy');
  const [shift, setShift] = useState(0);
  const [summary, setSummary] = useState<null | { served: number; hearts: number; max: number; earned: number; perfect: number; news: string[]; specials: number; tips: number }>(null);
  const c = progress.cafe;

  const onDone = useCallback(
    (res: Served[]) => {
      const hearts = res.reduce((a, b) => a + b.hearts, 0);
      const served = res.filter((r) => r.hearts > 0).length;
      const perfect = res.filter((r) => r.hearts === 3).length;
      const specials = res.filter((r) => r.special).length;
      const tips = res.filter((r) => r.tip).length;
      const earned = Math.floor(hearts / 4) + (perfect === res.length ? 2 : 0) + (served > 0 ? 1 : 0) + specials + tips;
      const before = progress.cafe.served;
      const after = before + served;
      const news = [
        ...RECIPES.filter((r) => r.need > before && r.need <= after).map((r) => t.cafe.newRecipe(t.cafe.recipes[r.id])),
        ...CUSTOMERS.filter((x) => x.need > before && x.need <= after).map((x) => t.cafe.newCustomer(t.cafe.customers[x.id])),
        ...DECOR.filter((d) => d.need > progress.cafe.cafeStars && d.need <= progress.cafe.cafeStars + hearts).map((d) => t.cafe.newDecor(t.cafe.decor[d.id])),
      ];
      update((p) => ({
        ...p,
        cafe: {
          served: p.cafe.served + served,
          perfect: p.cafe.perfect + perfect,
          cafeStars: p.cafe.cafeStars + hearts,
          customers: [...new Set([...p.cafe.customers, ...res.map((r) => r.customer)])],
          recipes: [...new Set([...p.cafe.recipes, ...res.filter((r) => r.exact).map((r) => r.recipe)])],
          bestShift: Math.max(p.cafe.bestShift, hearts),
          shifts: p.cafe.shifts + 1,
          happy: p.cafe.happy + served,
        },
      }));
      awardStars(earned);
      if (served) track('cafe', served);
      if (news.length) window.setTimeout(() => { sfx('unlock'); news.forEach((n) => pushToast({ kind: 'info', text: n, art: 'chefHat' })); }, 1600);
      setSummary({ served, hearts, max: res.length * 3, earned, perfect, news, specials, tips });
    },
    [awardStars, progress.cafe.cafeStars, progress.cafe.served, pushToast, sfx, t, track, update],
  );

  if (shift && !summary) {
    return <Shift key={shift} level={level} onDone={onDone} onExit={() => setShift(0)} />;
  }

  const satisfaction = c.shifts ? Math.round((c.happy / (c.shifts * SHIFT_SIZE)) * 100) : 0;

  return (
    <div className="game-screen cafe-menu-screen">
      <GameHeader title={t.games.cafe.name} onBack={() => navigate('/game/cafe')} />
      <CafeScene cafeStars={c.cafeStars}>
        <motion.div className="cafe-host" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <Yumori expression="happy" size={110} wave over={<g transform="translate(100 -4)"><path d="M-30 8 C -54 8 -54 -34 -26 -28 C -26 -52 6 -56 10 -38 C 30 -54 56 -30 34 -6 L30 8Z" fill="#fff" stroke="#6b4a5a" strokeWidth={3.5} /><rect x={-30} y={6} width={60} height={20} rx={6} fill="#fff6e9" stroke="#6b4a5a" strokeWidth={3.5} /></g>} />
        </motion.div>
      </CafeScene>
      <div className="cafe-menu">
        <div className="cafe-stats card">
          <span><b>{c.served}</b><small>{t.cafe.servedTotal}</small></span>
          <span><b>♥ {c.cafeStars}</b><small>{t.cafe.cafeStars}</small></span>
          <span><b>{satisfaction}%</b><small>{t.cafe.satisfaction}</small></span>
        </div>
        <div className="segmented wide" role="radiogroup" aria-label={t.hub.difficulty}>
          {(['easy', 'normal', 'hard'] as CafeLevel[]).map((l) => (
            <button key={l} role="radio" aria-checked={level === l} className={level === l ? 'on' : ''} onClick={() => { sfx('switch'); setLevel(l); }}>
              {t.hub.levels[l]}
            </button>
          ))}
        </div>
        <p className="muted-text center">{t.cafe.levelHint[level]}</p>
        {(() => {
          const sp = todaysSpecial(c.served);
          return (
            <div className="card cafe-today">
              <ArtIcon id={sp.art} size={52} />
              <div>
                <span className="card-kicker">★ {t.cafe.special}</span>
                <strong>{t.cafe.recipes[sp.id]}</strong>
                <small>{t.cafe.specialHint}</small>
              </div>
            </div>
          );
        })()}
        <button className="btn btn-primary btn-big" onClick={() => { sfx('bell'); markPlayed('cafe'); setSummary(null); setShift((s) => s + 1); }}>
          {t.cafe.open} ▸
        </button>

        <h2 className="section-title">{t.cafe.recipeBook}</h2>
        <div className="recipe-book">
          {RECIPES.map((r) => {
            const open = c.served >= r.need;
            return (
              <div key={r.id} className={`recipe ${open ? '' : 'locked'}`}>
                <ArtIcon id={r.art} size={48} />
                <div>
                  <strong>{open ? t.cafe.recipes[r.id] : '???'}</strong>
                  {open ? (
                    <span className="recipe-steps">{r.steps.map((s, i) => <ArtIcon key={i} id={s} size={22} />)}</span>
                  ) : (
                    <small><IconLock size={12} /> {t.cafe.serveToUnlock(r.need)}</small>
                  )}
                </div>
                {c.recipes.includes(r.id) && <span className="recipe-made">✓</span>}
              </div>
            );
          })}
        </div>
        <h2 className="section-title">{t.cafe.guests}</h2>
        <div className="guest-row">
          {CUSTOMERS.map((x) => (
            <span key={x.id} className={`guest ${c.customers.includes(x.id) ? '' : 'unmet'}`} title={t.cafe.customers[x.id]}>
              <ArtIcon id={x.art} size={44} />
              <small>{c.served >= x.need ? t.cafe.customers[x.id] : `${x.need}+`}</small>
            </span>
          ))}
        </div>
      </div>

      <WinScreen
        open={!!summary}
        title={summary && summary.hearts >= summary.max * 0.7 ? t.cafe.greatShift : t.cafe.shiftDone}
        body={summary ? t.cafe.summary(summary.served, summary.hearts, summary.max) : ''}
        earned={summary?.earned}
        expression="happy"
        extra={
          summary && (summary.news.length || summary.specials || summary.tips) ? (
            <ul className="cafe-news">
              {summary.specials > 0 && <li>★ {t.cafe.specialBonus(summary.specials)}</li>}
              {summary.tips > 0 && <li>🍯 {t.cafe.tipBonus(summary.tips)}</li>}
              {summary.news.map((n) => <li key={n}>{n}</li>)}
            </ul>
          ) : undefined
        }
        primary={{ label: t.cafe.again, onClick: () => { markPlayed('cafe'); setSummary(null); setShift((s) => s + 1); } }}
        secondary={{ label: t.common.close, onClick: () => { setSummary(null); setShift(0); } }}
      />
    </div>
  );
}
