import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/Modal';
import { ArtIcon } from '../../assets/art/art';
import { IconLock } from '../../components/Icons';
import { activeEvents } from '../../data/events';
import { DISH_KINDS, MASTERY, RECIPES, costOf, masteryOf, type CafeRecipe, type DishKind } from './cafeRecipes';
import { CAFE_ACHIEVEMENTS, CHAPTERS, GUESTS, SHOP, SHOP_CATS, UPGRADES, levelFromXp, shopItem, type ShopCat } from './cafeWorld';
import type { CafeStore } from './useCafeStore';
import IngIcon from './cook/IngIcon';
import type { StoryLine } from './CafeScene';

const Coin = ({ n }: { n: number | string }) => <span className="coin-text">● {n}</span>;

function Stars({ n, of = 3 }: { n: number; of?: number }) {
  return <span className="mini-stars" aria-label={`${n}/${of}`}>{Array.from({ length: of }, (_, i) => <b key={i} className={i < n ? 'on' : ''}>★</b>)}</span>;
}

/* ───────────── recipe book ───────────── */
export function RecipeBook({ open, onClose, store }: { open: boolean; onClose: () => void; store: CafeStore }) {
  const { t, sfx } = useApp();
  const [kind, setKind] = useState<DishKind | 'all'>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const unlocked = new Set(store.recipes.map((r) => r.id));
  const list = RECIPES.filter((r) => kind === 'all' || r.kind === kind);
  const lockText = (r: CafeRecipe) =>
    'level' in r.unlock ? t.cafe2.unlockLevel(r.unlock.level) : t.cafe2.unlockGuest(t.cafe2.guests[r.unlock.guest]?.name ?? r.unlock.guest, r.unlock.visits);
  const favOf = (id: string) => GUESTS.filter((g) => (g.favFood === id || g.favDrink === id) && store.cafe.guests[g.id]?.knowsFav);
  return (
    <Modal open={open} onClose={onClose} className="cafe-sheet" labelledBy="c2-book">
      <h2 id="c2-book" className="modal-title">{t.cafe2.tiles.recipes}</h2>
      <p className="muted-text center">{t.cafe2.bookCount(unlocked.size, RECIPES.length)}</p>
      <div className="chip-row" role="tablist">
        {(['all', ...DISH_KINDS] as const).map((k) => (
          <button key={k} role="tab" aria-selected={kind === k} className={`chip sm ${kind === k ? 'on' : ''}`} onClick={() => { sfx('select'); setKind(k); }}>
            {t.cafe2.kinds[k]}
          </button>
        ))}
      </div>
      <div className="c2-recipes">
        {list.map((r) => {
          const got = unlocked.has(r.id);
          const st = store.cafe.recipes[r.id];
          const m = masteryOf(st?.perfect ?? 0);
          const ings = [...new Set(r.steps.flatMap((s) => (s.t === 'pick' || s.t === 'top' ? s.items : s.t === 'pour' && s.what !== 'batter' ? [s.what] : s.t === 'tap' ? [s.what] : [])))];
          const expanded = openId === r.id && got;
          return (
            <motion.button layout key={r.id} className={`c2-recipe ${got ? '' : 'locked'} ${expanded ? 'open' : ''}`} onClick={() => { if (got) { sfx('tap'); setOpenId(expanded ? null : r.id); } }} aria-expanded={got ? expanded : undefined}>
              <span className="c2r-art"><ArtIcon id={r.art} size={52} /></span>
              <span className="c2r-text">
                <strong>{got ? t.cafe2.recipes[r.id]?.[0] : '???'}</strong>
                {got ? (
                  <small>
                    {t.cafe2.kinds[r.kind]} · <Coin n={r.price} /> · {'●'.repeat(r.difficulty)}<span className="dim">{'●'.repeat(3 - r.difficulty)}</span>
                  </small>
                ) : (
                  <small><IconLock size={12} /> {lockText(r)}</small>
                )}
                {got && <span className="c2r-mastery"><Stars n={m} /> {m >= 3 ? t.cafe2.signature : t.cafe2.masteryNext(st?.perfect ?? 0, MASTERY[Math.min(m, 2)])}</span>}
              </span>
              {expanded && (
                <span className="c2r-detail">
                  <em>{t.cafe2.recipes[r.id]?.[1]}</em>
                  <span className="c2r-ings">{ings.map((i) => <span key={i} title={t.cafe2.ing[i]}><IngIcon id={i} size={26} /></span>)}</span>
                  <ol className="c2r-steps">{r.steps.map((s, k) => <li key={k}>{t.cafe2.cook.stepNames[s.t]}</li>)}</ol>
                  <small>{t.cafe2.cooked(st?.cooked ?? 0)} · {t.cafe2.costLine(costOf(r))}</small>
                  {favOf(r.id).length > 0 && <small className="c2-fav">♥ {favOf(r.id).map((g) => t.cafe2.guests[g.id]?.name).join(', ')}</small>}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </Modal>
  );
}

/* ───────────── guests ───────────── */
export function GuestBook({ open, onClose, store, onStory }: { open: boolean; onClose: () => void; store: CafeStore; onStory: (lines: StoryLine[], title: string) => void }) {
  const { t } = useApp();
  return (
    <Modal open={open} onClose={onClose} className="cafe-sheet" labelledBy="c2-guests">
      <h2 id="c2-guests" className="modal-title">{t.cafe2.tiles.guests}</h2>
      <div className="c2-guests">
        {GUESTS.map((g) => {
          const st = store.cafe.guests[g.id];
          const tg = t.cafe2.guests[g.id];
          if (!st) {
            return (
              <div key={g.id} className="c2-guest-card locked">
                <span className="c2g-art"><ArtIcon id={g.art} size={54} /></span>
                <div>
                  <strong>???</strong>
                  <small>{g.rare ? t.cafe2.rareGuest(g.level) : t.cafe2.unlockLevel(g.level)}</small>
                </div>
              </div>
            );
          }
          const seen = g.story.filter((v) => st.visits >= v).length;
          const fav = (id: string) => (st.knowsFav ? t.cafe2.recipes[id]?.[0] : '???');
          return (
            <div key={g.id} className="c2-guest-card">
              <span className="c2g-art"><ArtIcon id={g.art} size={54} /></span>
              <div>
                <strong>{tg?.name}</strong>
                <em>{tg?.about}</em>
                <small>{t.cafe2.visits(st.visits)} · {t.cafe2.happyVisits(st.happy)}{g.rare ? ` · ${t.cafe2.rare}` : ''}</small>
                <small>♥ {fav(g.favFood)} · {fav(g.favDrink)}</small>
                <small className="c2-tastes">
                  <b>{t.lab.taste.learned}:</b>{' '}
                  {(st.tastes ?? []).length
                    ? (st.tastes ?? []).map((x) => <span key={x} className={x[0] === '+' ? 'love' : 'nope'}>{x[0] === '+' ? '♥' : '✕'} {t.cafe2.ing[x.slice(1)] ?? x.slice(1)}</span>)
                    : <span className="dim">{t.lab.taste.none}</span>}
                </small>
                {seen > 0 && (
                  <span className="c2g-stories">
                    {Array.from({ length: seen }, (_, k) => (
                      <button key={k} className="chip sm" onClick={() => onStory((tg?.story?.[k] ?? []) as StoryLine[], tg?.name ?? '')}>📖 {k + 1}</button>
                    ))}
                    {seen < g.story.length && <small className="dim">{t.cafe2.moreStory(g.story[seen])}</small>}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/* ───────────── decoration shop ───────────── */
export function Shop({ open, onClose, store }: { open: boolean; onClose: () => void; store: CafeStore }) {
  const { t, sfx } = useApp();
  const [cat, setCat] = useState<ShopCat>('wallpaper');
  const [note, setNote] = useState('');
  const events = useMemo(() => activeEvents().map((e) => e.def.id), []);
  const { cafe, lvl } = store;
  const items = SHOP.filter((s) => s.cat === cat && (!s.event || events.includes(s.event) || cafe.owned.includes(s.id)) && (!s.needs || cafe.upgrades.includes(s.needs)));
  const optional = !['wallpaper', 'floor', 'tables', 'chairs', 'counter', 'windows', 'outdoor'].includes(cat);
  const act = (id: string) => {
    const it = shopItem(id)!;
    setNote('');
    if (cafe.owned.includes(id)) {
      const on = cafe.placed[cat] === id;
      if (on && optional) { sfx('remove'); store.place(cat, null); }
      else if (!on) { sfx('place'); store.place(cat, id); }
      return;
    }
    if (it.level > lvl.level) { sfx('wrong'); setNote(t.cafe2.unlockLevel(it.level)); return; }
    if (cafe.coins < it.price) { sfx('wrong'); setNote(t.cafe2.notEnough(it.price - cafe.coins)); return; }
    if (store.buy(id)) { sfx('coin'); window.setTimeout(() => sfx('confirm'), 200); }
  };
  return (
    <Modal open={open} onClose={onClose} className="cafe-sheet" labelledBy="c2-shop">
      <h2 id="c2-shop" className="modal-title">{t.cafe2.tiles.shop}</h2>
      <p className="center"><Coin n={cafe.coins} /></p>
      <div className="chip-row" role="tablist">
        {SHOP_CATS.map((c) => (
          <button key={c} role="tab" aria-selected={cat === c} className={`chip sm ${cat === c ? 'on' : ''}`} onClick={() => { sfx('select'); setCat(c); setNote(''); }}>
            {t.cafe2.cats[c]}
          </button>
        ))}
      </div>
      {cat === 'seasonal' && !items.length && <p className="muted-text center">{t.cafe2.noSeason}</p>}
      <div className="c2-shop-grid">
        {items.map((it) => {
          const owned = cafe.owned.includes(it.id);
          const on = cafe.placed[cat] === it.id;
          const locked = !owned && it.level > lvl.level;
          return (
            <motion.button key={it.id} whileTap={{ scale: 0.94 }} className={`c2-item ${on ? 'on' : ''} ${locked ? 'locked' : ''}`} onClick={() => act(it.id)} aria-pressed={on}>
              <span className="c2-item-art">
                {it.swatch ? <span className="c2-swatch" style={{ background: `linear-gradient(135deg, ${it.swatch[0]}, ${it.swatch[1]})` }} /> : <ArtIcon id={it.art ?? 'sparkle'} size={46} />}
              </span>
              <strong>{t.cafe2.items[it.id] ?? it.id}</strong>
              <small>{on ? (optional ? t.cafe2.inUseTap : t.cafe2.inUse) : owned ? t.cafe2.use : locked ? <><IconLock size={11} /> Lv {it.level}</> : <Coin n={it.price} />}</small>
            </motion.button>
          );
        })}
      </div>
      {note && <p className="c2-note" role="status">{note}</p>}
    </Modal>
  );
}

/* ───────────── kitchen upgrades ───────────── */
export function Kitchen({ open, onClose, store }: { open: boolean; onClose: () => void; store: CafeStore }) {
  const { t, sfx } = useApp();
  const [note, setNote] = useState('');
  const { cafe, lvl } = store;
  return (
    <Modal open={open} onClose={onClose} className="cafe-sheet" labelledBy="c2-kitchen">
      <h2 id="c2-kitchen" className="modal-title">{t.cafe2.tiles.kitchen}</h2>
      <p className="center"><Coin n={cafe.coins} /></p>
      <div className="c2-upgrades">
        {UPGRADES.map((u) => {
          const owned = cafe.upgrades.includes(u.id);
          const locked = u.level > lvl.level;
          return (
            <div key={u.id} className={`c2-upgrade ${owned ? 'owned' : ''} ${locked ? 'locked' : ''}`}>
              <ArtIcon id={u.art} size={48} />
              <div>
                <strong>{t.cafe2.upgrades[u.id]?.[0]}</strong>
                <small>{t.cafe2.upgrades[u.id]?.[1]}</small>
              </div>
              {owned ? <span className="c2-owned">✓</span> : (
                <button className="btn btn-primary sm" disabled={locked} onClick={() => {
                  setNote('');
                  if (cafe.coins < u.price) { sfx('wrong'); setNote(t.cafe2.notEnough(u.price - cafe.coins)); return; }
                  if (store.buyUpgrade(u.id)) sfx('tada');
                }}>
                  {locked ? <><IconLock size={12} /> Lv {u.level}</> : <Coin n={u.price} />}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {note && <p className="c2-note" role="status">{note}</p>}
    </Modal>
  );
}

/* ───────────── diary: story, days, orders, totals ───────────── */
export function Diary({ open, onClose, store, onStory }: { open: boolean; onClose: () => void; store: CafeStore; onStory: (lines: StoryLine[], title: string) => void }) {
  const { t } = useApp();
  const [tab, setTab] = useState<'story' | 'days' | 'orders' | 'stats'>('story');
  const { cafe } = store;
  const c = cafe.counters;
  const visits = c.orders + c.left;
  return (
    <Modal open={open} onClose={onClose} className="cafe-sheet" labelledBy="c2-diary">
      <h2 id="c2-diary" className="modal-title">{t.cafe2.tiles.diary}</h2>
      <div className="chip-row" role="tablist">
        {(['story', 'days', 'orders', 'stats'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`chip sm ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{t.cafe2.diaryTabs[k]}</button>
        ))}
      </div>
      {tab === 'story' && (
        <ol className="c2-chapters">
          {CHAPTERS.map((ch, i) => {
            const seen = Object.keys(cafe.story).some((k) => k === ch || k.startsWith(`${ch}:`));
            return (
              <li key={ch} className={seen ? '' : 'locked'}>
                <span className="c2-ch-num">{i + 1}</span>
                <div>
                  <strong>{seen ? t.cafe2.chapters[ch][0] : '???'}</strong>
                  <small>{seen ? t.cafe2.chapters[ch][1] : t.cafe2.chapterHint[ch]}</small>
                </div>
                {seen && <button className="chip sm" onClick={() => onStory(t.cafe2.story[ch] as StoryLine[], t.cafe2.chapters[ch][0])}>📖</button>}
              </li>
            );
          })}
        </ol>
      )}
      {tab === 'days' && (
        cafe.history.length ? (
          <ul className="c2-list">
            {[...cafe.history].reverse().map((d) => (
              <li key={d.day}>
                <strong>{t.cafe2.dayTitle(d.day)}</strong>
                <small>{t.cafe2.dayLine(d.served, d.guests)} · <Stars n={Math.round((d.stars / Math.max(1, d.maxStars)) * 3)} /></small>
                <span><Coin n={d.sales + d.tips - d.costs} /></span>
              </li>
            ))}
          </ul>
        ) : <p className="muted-text center">{t.cafe2.noDays}</p>
      )}
      {tab === 'orders' && (
        cafe.log.length ? (
          <ul className="c2-list">
            {[...cafe.log].reverse().map((o, i) => (
              <li key={i}>
                <ArtIcon id={GUESTS.find((g) => g.id === o.guest)?.art ?? 'bunny'} size={30} />
                <span className="grow"><strong>{t.cafe2.recipes[o.recipe]?.[0]}</strong><small>{t.cafe2.guests[o.guest]?.name} · {t.cafe2.dayTitle(o.day)}</small></span>
                {o.left ? <small>{t.cafe2.leftShort}</small> : <span><Stars n={o.stars} /> <Coin n={o.coins + o.tip} /></span>}
              </li>
            ))}
          </ul>
        ) : <p className="muted-text center">{t.cafe2.noOrders}</p>
      )}
      {tab === 'stats' && (
        <div className="c2-stats">
          {[
            [t.cafe2.stats.earned, <Coin key="e" n={cafe.coinsEarned} />],
            [t.cafe2.stats.sales, <Coin key="s" n={cafe.totals.sales} />],
            [t.cafe2.stats.tips, <Coin key="t" n={cafe.totals.tips} />],
            [t.cafe2.stats.costs, <Coin key="c" n={cafe.totals.costs} />],
            [t.cafe2.stats.orders, c.orders],
            [t.cafe2.stats.perfect, c.perfect],
            [t.cafe2.stats.days, c.days],
            [t.cafe2.stats.satisfaction, `${visits ? Math.round((Object.values(cafe.guests).reduce((a, g) => a + g.happy, 0) / visits) * 100) : 0}%`],
            [t.cafe2.stats.recipes, `${Object.keys(cafe.recipes).length}/${RECIPES.length}`],
            [t.cafe2.stats.guests, `${Object.keys(cafe.guests).length}/${GUESTS.length}`],
          ].map(([k, v], i) => (
            <div key={i}><small>{k}</small><b>{v}</b></div>
          ))}
        </div>
      )}
    </Modal>
  );
}

/* ───────────── café achievements ───────────── */
export function Awards({ open, onClose, store }: { open: boolean; onClose: () => void; store: CafeStore }) {
  const { t } = useApp();
  const { cafe } = store;
  const ctx = {
    counters: cafe.counters,
    recipes: Object.keys(cafe.recipes).length,
    guests: Object.keys(cafe.guests).length,
    maxVisits: Math.max(0, ...Object.values(cafe.guests).map((g) => g.visits)),
    earned: cafe.coinsEarned,
    owned: cafe.owned.filter((o) => (shopItem(o)?.price ?? 0) > 0).length,
    level: levelFromXp(cafe.xp).level,
    mastered: store.mastered,
  };
  return (
    <Modal open={open} onClose={onClose} className="cafe-sheet" labelledBy="c2-awards">
      <h2 id="c2-awards" className="modal-title">{t.cafe2.tiles.awards}</h2>
      <p className="muted-text center">{Object.keys(cafe.achievements).length}/{CAFE_ACHIEVEMENTS.length}</p>
      <div className="c2-awards">
        {CAFE_ACHIEVEMENTS.map((a) => {
          const got = !!cafe.achievements[a.id];
          const v = Math.min(a.goal, a.value(ctx));
          return (
            <div key={a.id} className={`c2-award ${got ? 'got' : ''}`}>
              <span className="c2a-art"><ArtIcon id={a.art} size={40} /></span>
              <div>
                <strong>{t.cafe2.awards[a.id]?.[0]}</strong>
                <small>{t.cafe2.awards[a.id]?.[1]}</small>
                {!got && <span className="c2a-bar"><span style={{ width: `${(v / a.goal) * 100}%` }} /></span>}
              </div>
              <span className="c2a-reward">{got ? '✓' : <Coin n={a.coins} />}</span>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

