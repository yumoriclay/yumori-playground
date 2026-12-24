import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import GameHeader from '../../components/GameHeader';
import { ConfirmModal } from '../../components/Modal';
import { ArtIcon } from '../../assets/art/art';
import { costOf, masteryOf, starsFor, type CafeRecipe } from './cafeRecipes';
import { GUESTS, PACE, guestsPerDay, type Guest } from './cafeWorld';
import type { DayResult } from './cafeSave';
import type { CafeStore } from './useCafeStore';
import KitchenStation from './kitchen/KitchenStation';
import { KITCHEN, PREP } from './kitchen/menu';
import CakeBench from './lab/CakeBench';
import type { BenchOutcome } from './lab/benchKit';
import { judgeTaste, type Mood } from './lab/guestTaste';
import DrinkBench from './lab/DrinkBench';
import DessertBench from './lab/DessertBench';
import RiceBench from './lab/RiceBench';
import { CafeChef, CafeScene, StoryDialog, useChef, type StoryLine } from './CafeScene';

interface Visit {
  guest: Guest;
  recipe: CafeRecipe;
  favorite: boolean;
  patience: number;
}

interface Served {
  guest: string;
  recipe: string;
  stars: number;
  coins: number;
  tip: number;
  cost: number;
  left: boolean;
  rep: number;
  /** how the guest felt about a hand-made dish */
  mood?: Mood;
  ing?: string;
}

/** a dish made to the recipe, for the guest's own taste to judge */
const plainDish = (r: CafeRecipe, quality: number) => ({ quality, creation: { ings: r.ings, flavors: [] }, matchesOrder: true, harmony: { clash: [] } }) as unknown as BenchOutcome;

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** choose today's next guest and what they would like */
function nextVisit(store: CafeStore, n: number, lastGuest: string | null): Visit {
  const { cafe, lvl, recipes } = store;
  const pool = GUESTS.filter((g) => lvl.level >= g.level && !g.rare && g.id !== lastGuest);
  const rare = GUESTS.filter((g) => g.rare && lvl.level >= g.level && Math.random() < (g.id === 'snail' ? 0.12 : 0.08) + cafe.rep / 1000);
  const guest = rare.length && n > 1 ? rare[0] : pick(pool.length ? pool : GUESTS.slice(0, 4));
  const favChance = cafe.upgrades.includes('menuBoard') ? 0.5 : 0.35;
  const favs = recipes.filter((r) => r.id === guest.favFood || r.id === guest.favDrink);
  let recipe: CafeRecipe;
  if (favs.length && Math.random() < favChance) recipe = pick(favs);
  else {
    const easy = n < 2 ? recipes.filter((r) => r.difficulty <= 2) : recipes;
    // a guest asks for the flavours they enjoy, and never for one they dislike
    const weighted = easy.filter((r) => !r.ings.some((i) => guest.dislikes.includes(i))).flatMap((r) => Array(1 + (r.kind === guest.likes ? 1 : 0) + (r.ings.some((i) => guest.loves.includes(i)) ? 1 : 0)).fill(r) as CafeRecipe[]);
    recipe = pick(weighted.length ? weighted : recipes);
  }
  const pace = PACE[cafe.pace];
  const patience = (pace.base + pace.perStep * ((recipe.bench === 'cake' ? 14 : recipe.bench ? 9 : 0) + ((KITCHEN[recipe.id] ?? PREP[recipe.id])?.length ?? 0) * 1.25)) * guest.patience * (cafe.upgrades.includes('seats') ? 1.2 : 1);
  return { guest, recipe, favorite: recipe.id === guest.favFood || recipe.id === guest.favDrink, patience };
}

export default function CafeDay({ store, onClose }: { store: CafeStore; onClose: (r: DayResult & { results: Served[]; xp: number; auto: number }) => void }) {
  const { t, sfx, voice } = useApp();
  const { cafe, lvl } = store;
  const total = useMemo(() => guestsPerDay(lvl.level, cafe.upgrades.includes('terrace')), [cafe.upgrades, lvl.level]);
  const [n, setN] = useState(0);
  const lastGuest = useRef<string | null>(null);
  const [visit, setVisit] = useState<Visit>(() => nextVisit(store, 0, null));
  const [phase, setPhase] = useState<'arrive' | 'story' | 'order' | 'cook' | 'auto' | 'react' | 'gap'>('arrive');
  const [story, setStory] = useState<StoryLine[] | null>(null);
  const [reaction, setReaction] = useState<Served | null>(null);
  const [seated, setSeated] = useState<string[]>([]);
  const [leave, setLeave] = useState(false);
  /** how well the preparation went, before a free-style station */
  const [prepped, setPrepped] = useState<number | null>(null);
  const results = useRef<Served[]>([]);
  const xpGained = useRef(0);
  const autoCooks = useRef(0);
  const repStart = useRef(cafe.rep);
  const chef = useChef();
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);

  // patience: a ref-driven bar so the screen doesn't re-render every frame
  const barRef = useRef<HTMLSpanElement>(null);
  const left = useRef(1);
  const startedAt = useRef(0);
  const pausedFor = useRef(0);
  const [low, setLow] = useState(false);

  const finishGuest = useCallback(
    (s: Served) => {
      results.current.push(s);
      setReaction(s);
      setPhase('react');
      window.setTimeout(() => {
        if (!alive.current) return;
        setReaction(null);
        if (!s.left) setSeated((x) => [s.guest, ...x].slice(0, 2));
        if (results.current.length >= total) {
          close();
          return;
        }
        setPhase('gap');
        window.setTimeout(() => {
          if (!alive.current) return;
          const nv = nextVisit(store, results.current.length, lastGuest.current);
          setVisit(nv);
          setN((x) => x + 1);
          setPhase('arrive');
        }, 1600);
      }, 2300);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, total],
  );

  // a guest walks in → maybe a story scene → the order
  useEffect(() => {
    if (phase !== 'arrive') return;
    lastGuest.current = visit.guest.id;
    sfx('bell');
    chef.say('look', 1400, t.cafe2.chef.welcome);
    const visits = store.visit(visit.guest.id);
    const id = window.setTimeout(() => {
      const gs = visit.guest.story.indexOf(visits);
      const lines = gs >= 0 ? (t.cafe2.guests[visit.guest.id]?.story?.[gs] as StoryLine[] | undefined) : undefined;
      // a guest's story can bring a recipe as a gift
      if (gs >= 0) {
        if (visit.guest.id === 'bear' && gs === 1) store.gift('hotCocoa');
        if (visit.guest.id === 'kitty' && gs === 1) store.gift('peachSoda');
      }
      if (visit.guest.rare && !store.cafe.story.rareVisitor) {
        store.seeStory('rareVisitor');
        setStory([...(t.cafe2.story.rareVisitor as StoryLine[]), ...(lines ?? [])]);
        setPhase('story');
      } else if (lines) {
        setStory(lines);
        setPhase('story');
      } else {
        sfx('order');
        startedAt.current = performance.now();
        setPhase('order');
      }
    }, 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, n]);

  // the patience bar runs while ordering and cooking
  useEffect(() => {
    if (phase !== 'order' && phase !== 'cook' && phase !== 'auto') return;
    let raf = 0;
    let lastLow = false;
    const tick = () => {
      const p = 1 - (performance.now() - startedAt.current - pausedFor.current) / 1000 / visit.patience;
      left.current = Math.max(0, p);
      if (barRef.current) barRef.current.style.width = `${left.current * 100}%`;
      if ((p < 0.3) !== lastLow) {
        lastLow = p < 0.3;
        setLow(lastLow);
      }
      if (p <= 0) {
        sfx('leave');
        chef.say('oops', 1600, t.cafe2.chef.sorry);
        const s: Served = { guest: visit.guest.id, recipe: visit.recipe.id, stars: 0, coins: 0, tip: 0, cost: 0, left: true, rep: -1 };
        store.recordOrder({ day: cafe.day, guest: s.guest, recipe: s.recipe, stars: 0, coins: 0, tip: 0, left: true, favorite: false, repDelta: -1, xp: 0, cost: 0 });
        finishGuest(s);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, visit]);

  // Yumori keeps busy on its own when nothing is happening
  useEffect(() => {
    if (phase === 'cook' || phase === 'auto') return;
    const id = window.setInterval(() => {
      if (performance.now() < chef.busyUntil.current) return;
      const quiet = phase === 'gap' || phase === 'arrive';
      const acts = quiet ? (['nap', 'taste', 'flour', 'stir', 'look'] as const) : (['stir', 'taste', 'look', 'flour'] as const);
      const a = pick([...acts]);
      chef.say(a, a === 'nap' ? 3000 : 2200, t.cafe2.chef.idle[a] ?? '');
      if (a === 'flour') window.setTimeout(() => voice('sneeze'), 500);
      if (a === 'taste') window.setTimeout(() => voice('yum'), 300);
    }, 6500 + Math.random() * 3000);
    return () => window.clearInterval(id);
  }, [chef, phase, t, voice]);

  const serve = useCallback(
    (rawQuality: number, auto = false, dish?: BenchOutcome) => {
      const r = visit.recipe;
      const taste = dish ? judgeTaste(visit.guest, dish, r.price) : auto ? null : judgeTaste(visit.guest, plainDish(r, rawQuality), r.price);
      const quality = taste?.quality ?? rawQuality;
      const stars = starsFor(quality);
      const speed = left.current;
      const pace = PACE[cafe.pace];
      const coins = Math.round(r.price * (0.5 + 0.5 * quality) * pace.coins * (visit.favorite ? 1.2 : 1));
      const tipBase = (stars === 3 && speed > 0.4) || (visit.favorite && stars >= 2) || (stars === 3 && Math.random() < cafe.rep / 160);
      const tip = (tipBase && taste?.mood !== 'dislike' ? Math.max(1, Math.round(r.price * 0.25 * (cafe.upgrades.includes('tipJar') ? 1.5 : 1))) : 0) + (taste?.tipBonus ?? 0);
      const rep = (stars === 3 ? 2 + (visit.favorite ? 1 : 0) : stars === 2 ? 1 : 0) + (taste?.repBonus ?? 0);
      const xp = 4 + stars * 3 + r.difficulty * 2;
      const cost = costOf(r);
      xpGained.current += xp;
      if (auto) autoCooks.current += 1;
      sfx('serve');
      window.setTimeout(() => sfx(stars === 3 ? 'happy' : stars === 2 ? 'coin' : 'select'), 300);
      if (tip) window.setTimeout(() => sfx('coin'), 800);
      if (taste?.mood === 'dislike') chef.say('oops', 2000, t.lab.taste.chefDislike);
      else if (taste?.mood === 'love' || taste?.mood === 'special') chef.say('dance', 2200, t.lab.taste.chefLove);
      else if (tip >= 4) chef.say('dance', 2200, t.cafe2.chef.bigTip);
      else if (stars === 3) chef.say('cheer', 1800, t.cafe2.chef.yay);
      else if (stars === 1) chef.say('oops', 1800, t.cafe2.chef.oops);
      else chef.say(r.difficulty >= 3 ? 'heavy' : 'carry', 1600);
      voice(taste?.mood === 'dislike' ? 'shy' : stars === 3 ? 'happy' : stars === 2 ? 'hum' : 'shy');
      const s: Served = { guest: visit.guest.id, recipe: r.id, stars, coins, tip, cost, left: false, rep, mood: taste?.mood, ing: taste?.ing };
      store.recordOrder({ day: cafe.day, guest: s.guest, recipe: r.id, stars, coins, tip, favorite: visit.favorite, repDelta: rep, xp, cost, tastes: taste?.learned });
      finishGuest(s);
    },
    [cafe.day, cafe.pace, cafe.rep, cafe.upgrades, chef, finishGuest, sfx, store, t, visit, voice],
  );

  const letYumoriCook = () => {
    setPhase('auto');
    chef.say('cook', 2600, t.cafe2.chef.onIt);
    sfx('sizzle');
    window.setTimeout(() => alive.current && serve(0.8, true), 2600);
  };

  const close = () => {
    const res = results.current;
    const served = res.filter((r) => !r.left);
    const best = [...served].sort((a, b) => b.stars - a.stars || b.coins - a.coins)[0];
    onClose({
      day: cafe.day,
      date: Date.now(),
      served: served.length,
      guests: res.length,
      sales: served.reduce((a, b) => a + b.coins, 0),
      tips: served.reduce((a, b) => a + b.tip, 0),
      costs: served.reduce((a, b) => a + b.cost, 0),
      stars: served.reduce((a, b) => a + b.stars, 0),
      maxStars: res.length * 3,
      rep: Math.round((store.cafe.rep - repStart.current) * 10) / 10,
      best: best?.recipe,
      results: res,
      xp: xpGained.current,
      auto: autoCooks.current,
    });
  };

  const mastered = masteryOf(cafe.recipes[visit.recipe.id]?.perfect ?? 0) >= 3;
  const g = visit.guest;
  const gName = t.cafe2.guests[g.id]?.name ?? g.id;
  const lineIdx = (n + cafe.day) % 3;

  return (
    <div className="game-screen cafe2-day">
      <GameHeader title={t.cafe2.dayTitle(cafe.day)} onBack={() => setLeave(true)}>
        <span className="stat"><small>{t.cafe2.guestsShort}</small><b>{Math.min(results.current.length + 1, total)}/{total}</b></span>
        <span className="stat"><small>{t.cafe2.coins}</small><b className="coin-text">● {cafe.coins}</b></span>
      </GameHeader>

      <CafeScene placed={cafe.placed} seated={seated} terrace={cafe.upgrades.includes('terrace')} chef={<CafeChef act={chef.act} line={chef.line} size={86} />}>
        <AnimatePresence>
          {phase !== 'gap' && (
            <motion.div key={`g${n}`} className="c2-guest" initial={{ x: 200, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -260, opacity: 0 }} transition={{ type: 'spring', stiffness: 110, damping: 16 }}>
              <motion.span animate={phase === 'react' && reaction && reaction.stars >= 2 ? { y: [0, -16, 0] } : { y: [0, -4, 0] }} transition={{ duration: phase === 'react' ? 0.5 : 1.6, repeat: Infinity }}>
                <ArtIcon id={g.art} size={84} />
              </motion.span>
              {phase === 'react' && reaction && (
                <motion.span className="c2-react" initial={{ scale: 0, y: 0 }} animate={{ scale: 1, y: -18 }}>
                  {reaction.left ? '💭' : reaction.mood === 'love' || reaction.mood === 'special' ? `♥ ${'★'.repeat(reaction.stars)}` : reaction.mood === 'dislike' ? `😣 ${'★'.repeat(reaction.stars)}` : '★'.repeat(reaction.stars)}
                </motion.span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        {(phase === 'order' || phase === 'auto') && (
          <motion.div className="c2-bubble" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} key={`o${n}`}>
            <p className="c2-greet">“{t.cafe2.guests[g.id]?.lines?.[lineIdx] ?? ''}”</p>
            <div className="c2-dish">
              <ArtIcon id={visit.recipe.art} size={50} />
              <div>
                <strong>{t.cafe2.recipes[visit.recipe.id]?.[0]}</strong>
                {visit.favorite && <small className="c2-fav">♥ {cafe.guests[g.id]?.knowsFav ? t.cafe2.favorite : t.cafe2.favoriteNew}</small>}
                {(cafe.guests[g.id]?.tastes ?? []).length > 0 && (
                  <small className="c2-tastes">
                    {(cafe.guests[g.id]?.tastes ?? []).map((x) => <span key={x} className={x[0] === '+' ? 'love' : 'nope'}>{x[0] === '+' ? '♥' : '✕'} {t.cafe2.ing[x.slice(1)] ?? x.slice(1)}</span>)}
                  </small>
                )}
              </div>
            </div>
            <div className={`patience ${low ? 'low' : ''}`} aria-label={t.cafe2.patience}><span ref={barRef} /></div>
          </motion.div>
        )}
        {phase === 'react' && reaction && (
          <motion.div className="c2-bubble small" initial={{ scale: 0.6 }} animate={{ scale: 1 }}>
            <strong>{reaction.left ? t.cafe2.leftLine : reaction.mood && reaction.mood !== 'plain' ? t.lab.taste.say[reaction.mood](t.cafe2.ing[reaction.ing ?? ''] ?? '') : t.cafe2.react[reaction.stars - 1]}</strong>
            {!reaction.left && (
              <span className="c2-earn">
                <span className="coin-text">+{reaction.coins - reaction.cost} ●</span>
                {reaction.tip > 0 && <motion.span className="c2-tip" initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ delay: 0.5 }}>{t.cafe2.tip} +{reaction.tip}</motion.span>}
              </span>
            )}
          </motion.div>
        )}
      </CafeScene>

      <div className="c2-actions">
        {phase === 'order' && (
          <>
            <p className="muted-text center">{t.cafe2.wants(gName)}</p>
            <button className="btn btn-primary btn-big" onClick={() => { sfx('start'); chef.say('stir', 800); setPrepped(null); setPhase('cook'); }}>
              🍳 {t.cafe2.cookIt}
            </button>
            {mastered && (
              <button className="btn btn-soft" onClick={letYumoriCook}>👩‍🍳 {t.cafe2.letYumori}</button>
            )}
          </>
        )}
        {phase === 'auto' && <p className="muted-text center">{t.cafe2.yumoriCooking}</p>}
        {(phase === 'arrive' || phase === 'gap' || phase === 'react') && <p className="muted-text center">{phase === 'gap' ? t.cafe2.waiting : '…'}</p>}
        <button className="btn btn-ghost c2-close" onClick={() => setLeave(true)}>{t.cafe2.closeEarly}</button>
      </div>

      {phase === 'cook' && (
        <div className="cook-overlay">
          <div className="cook-patience">
            <ArtIcon id={g.art} size={34} />
            <div className={`patience ${low ? 'low' : ''}`}><span ref={barRef} /></div>
          </div>
          {visit.recipe.bench && (prepped !== null || !PREP[visit.recipe.id]) ? (
            (() => {
              const Bench = { cake: CakeBench, drink: DrinkBench, dessert: DessertBench, japanese: RiceBench }[visit.recipe.bench];
              return <Bench mode="order" recipe={visit.recipe} store={store} onFinish={(o) => { const q = prepped === null ? o.quality : o.quality * 0.72 + prepped * 0.28; serve(q, false, { ...o, quality: q }); }} onCancel={() => setPhase('order')} />;
            })()
          ) : (
            <KitchenStation recipe={visit.recipe} steps={KITCHEN[visit.recipe.id] ?? PREP[visit.recipe.id]} prep={!KITCHEN[visit.recipe.id]} upgrades={cafe.upgrades} onFinish={(q) => (KITCHEN[visit.recipe.id] ? serve(q) : setPrepped(q))} onCancel={() => setPhase('order')} />
          )}
        </div>
      )}

      <StoryDialog
        lines={phase === 'story' ? story : null}
        title={t.cafe2.guests[g.id]?.name}
        onDone={() => {
          setStory(null);
          sfx('order');
          startedAt.current = performance.now();
          pausedFor.current = 0;
          setPhase('order');
        }}
      />

      <ConfirmModal
        open={leave}
        title={t.cafe2.closeTitle}
        body={t.cafe2.closeBody}
        confirmLabel={t.cafe2.closeNow}
        cancelLabel={t.common.stay}
        onCancel={() => setLeave(false)}
        onConfirm={() => { setLeave(false); close(); }}
      />
    </div>
  );
}
