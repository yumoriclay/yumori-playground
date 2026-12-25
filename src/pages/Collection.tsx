import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { BADGES, type BadgeDef } from '../data/badges';
import { ArtIcon } from '../assets/art/art';
import Yumori, { ALL_EXPRESSIONS } from '../components/Yumori';
import { IconLock, IconStar } from '../components/Icons';
import Modal from '../components/Modal';
import { MESSAGES } from '../data/messages';
import { getQuery } from '../hooks/useHashRoute';
import { DRESS_ITEMS, OutfitLayers } from '../games/dress/outfit';
import { CATCHER_ITEMS, Sky, itemKey, ownsCatcherItem, type SkyId } from '../games/catcher/skyData';
import { TrailThumb } from '../games/catcher/CatcherStudio';
import { DYES, DyePot, ownsDye } from '../games/dress/dye';
import { ownsItem } from '../games/dress/shop';
import { RECIPES } from '../games/cafe/cafeRecipes';
import { ROOM_ITEMS } from '../games/room/roomData';
import { PUZZLES } from '../games/puzzle/puzzles';
import { SEEK_LOCATIONS } from '../games/seek/seekData';
import { DESIGNS, CakePreview } from '../games/stack/designs';
import { DECO, DecoThumb, decoKey, ownsDeco } from '../games/stack/deco';
import { RHYTHM_ITEMS, itemKey as rhythmKey, ownsRhythmItem } from '../games/rhythm/rhythmData';
import { RhythmThumb } from '../games/rhythm/RhythmStudio';
import { BACKS, ownsBack } from '../games/memory/backs';
import { BackThumb } from '../games/memory/CardStudio';
import { DECKS } from '../games/memory/logic';
import { LOCATIONS } from '../data/world';
import { PACKS, hasExtra } from '../data/specials';

interface Cell { key: string; got: boolean; art: ReactNode; label: string; count?: number }

function Shelf({ id, title, cells }: { id: string; title: string; cells: Cell[] }) {
  const { t } = useApp();
  const got = cells.filter((c) => c.got).length;
  return (
    <section className="card shelf" id={`shelf-${id}`}>
      <h2 className="card-title">{title} <small>({t.treasures.progress(got, cells.length)})</small></h2>
      <div className="mini-progress"><span style={{ width: `${(got / Math.max(1, cells.length)) * 100}%` }} /></div>
      <div className="treasure-grid">
        {cells.map((c) => (
          <div key={c.key} className={`treasure-cell ${c.got ? '' : 'locked'}`} title={c.got ? c.label : '?'}>
            <span className="tc-art">{c.art}{!c.got && <span className="badge-lock"><IconLock size={14} /></span>}</span>
            <small>{c.got ? c.label : '?'}</small>
            {c.got && !!c.count && c.count > 1 && <em className="tc-count">×{c.count}</em>}
          </div>
        ))}
      </div>
      {got === 0 && <p className="muted-text center">{t.treasures.emptyHint}</p>}
    </section>
  );
}

export default function Collection() {
  const { t, lang, progress, sfx } = useApp();
  const [open, setOpen] = useState<BadgeDef | null>(null);
  const [tab, setTab] = useState<'badges' | 'treasures'>(() => (getQuery('tab') === 'treasures' ? 'treasures' : 'badges'));
  useEffect(() => {
    const sync = () => { if (getQuery('tab') === 'treasures') setTab('treasures'); };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    const c = getQuery('c');
    if (tab !== 'treasures' || !c) return;
    const id = window.setTimeout(() => document.getElementById(`shelf-${c}`)?.scrollIntoView({ behavior: 'auto', block: 'start' }), 350);
    return () => window.clearTimeout(id);
  }, [tab]);
  const unlocked = BADGES.filter((b) => progress.badges[b.id]).length;
  const fmt = (ts: number) => new Date(ts).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="page">
      <header className="page-head">
        <ArtIcon id="star" size={64} />
        <div>
          <h1>{t.collection.title}</h1>
          <p>{t.collection.subtitle}</p>
        </div>
      </header>

      <section className="treasure card">
        <div className="treasure-star">
          <motion.span animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 4 }}>
            <IconStar size={54} />
          </motion.span>
          <div>
            <b className="big-num">{progress.totalStarsEarned}</b>
            <small>{t.collection.totalStars}</small>
          </div>
        </div>
        <div className="mini-stats">
          <span><b>{unlocked}</b>/{BADGES.length} {t.home.badges}</span>
          <span><b>{progress.messages.seen.length}</b>/{MESSAGES.length} {t.collection.messages}</span>
          <span><b>{progress.garden.gardens.length}</b> {t.collection.gardens}</span>
        </div>
        <div className="progress-bar" aria-hidden="true">
          <motion.span initial={{ width: 0 }} animate={{ width: `${(unlocked / BADGES.length) * 100}%` }} transition={{ duration: 1, ease: 'easeOut' }} />
        </div>
        <p className="muted-text center">{t.collection.badgesUnlocked(unlocked, BADGES.length)}</p>
      </section>

      <div className="segmented wide tabs" role="tablist">
        {(['badges', 'treasures'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { sfx('switch'); setTab(k); }}>
            {k === 'badges' ? t.treasures.badgesTab : t.treasures.treasuresTab}
          </button>
        ))}
      </div>

      {tab === 'badges' ? (
      <div className="badge-grid">
        {BADGES.map((b, i) => {
          const got = !!progress.badges[b.id];
          return (
            <motion.button
              key={b.id}
              className={`badge ${got ? 'got' : 'locked'}`}
              style={got ? { background: `radial-gradient(circle at 50% 35%, #fff, ${b.color})` } : undefined}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.03, type: 'spring', stiffness: 300, damping: 20 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                sfx(got ? 'sparkle' : 'tap');
                setOpen(b);
              }}
              aria-label={`${t.badges[b.id].name}${got ? '' : ` — ${t.collection.locked}`}`}
            >
              <span className="badge-art">
                <ArtIcon id={b.art} size={50} />
                {!got && <span className="badge-lock"><IconLock size={18} /></span>}
              </span>
              <span className="badge-name">{t.badges[b.id].name}</span>
              {!got && b.progress && (() => {
                const [value, goal] = b.progress(progress); const pr = { value, goal };
                return pr.goal > 1 ? <span className="mini-progress" aria-hidden="true"><span style={{ width: `${(pr.value / pr.goal) * 100}%` }} /></span> : null;
              })()}
            </motion.button>
          );
        })}
      </div>
      ) : (
        <Treasures />
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} labelledBy="badge-title">
        {open && (
          <div className="badge-detail">
            <motion.div
              className={`badge-big ${progress.badges[open.id] ? 'got' : 'locked'}`}
              style={progress.badges[open.id] ? { background: `radial-gradient(circle at 50% 35%, #fff, ${open.color})` } : undefined}
              initial={{ rotateY: 180 }}
              animate={{ rotateY: 0 }}
              transition={{ type: 'spring', stiffness: 120, damping: 14 }}
            >
              <ArtIcon id={open.art} size={90} />
            </motion.div>
            <h2 id="badge-title" className="modal-title">{t.badges[open.id].name}</h2>
            <p className="modal-body">
              {progress.badges[open.id] ? t.collection.unlockedOn(fmt(progress.badges[open.id])) : `${t.collection.howTo}:`}
            </p>
            <p className="badge-desc">{t.badges[open.id].desc}</p>
            {!progress.badges[open.id] && open.progress && (() => {
              const [value, goal] = open.progress(progress); const pr = { value, goal };
              return (
                <div className="badge-progress">
                  <span className="mini-progress"><span style={{ width: `${(pr.value / pr.goal) * 100}%` }} /></span>
                  <small>{pr.value} / {pr.goal}</small>
                </div>
              );
            })()}
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={() => setOpen(null)}>{t.common.close}</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

/** recipe ids of the first café, for players who cooked them there */
const OLD_RECIPE: Record<string, string> = { honeyMilk: 'warmMilk', fluffyPancakes: 'pancakes', hotCocoa: 'cocoa', strawberryShortcake: 'shortcake', fruitParfait: 'parfait', strawberryMilk: 'strawberryMilk', honeyToast: 'honeyToast', matchaLatte: 'matchaLatte', peachSoda: 'peachSoda' };

function Treasures() {
  const { t, progress } = useApp();
  const p = progress;
  const hidden = [...new Set(SEEK_LOCATIONS.flatMap((l) => l.pool))];
  const shelves: { id: string; cells: Cell[] }[] = [
    { id: 'exclusive', cells: PACKS.map((k) => ({ key: k.id, got: !!p.extras.packs[k.id], art: <ArtIcon id={k.art} size={44} />, label: t.special.packs[k.id].name })) },
    { id: 'expressions', cells: ALL_EXPRESSIONS.map((e) => ({ key: e, got: p.feed.expressions.includes(e), art: <Yumori expression={p.feed.expressions.includes(e) ? e : 'idle'} size={46} alive={false} />, label: t.feed.expressions[e] })) },
    { id: 'outfits', cells: DRESS_ITEMS.map((it) => ({ key: it.id, got: ownsItem(p, it), art: <Yumori expression="happy" size={50} alive={false} {...OutfitLayers({ [it.slot]: it.id })} />, label: t.dress.items[it.id] })) },
    { id: 'dyes', cells: DYES.map((d) => ({ key: d.id, got: ownsDye(p, d), art: <DyePot dye={d} size={46} />, label: t.dress.dyes[d.id] })) },
    { id: 'recipes', cells: RECIPES.map((r) => ({ key: r.id, got: p.cafe.recipes.includes(r.id) || p.cafe.recipes.includes(OLD_RECIPE[r.id] ?? '-'), art: <ArtIcon id={r.art} size={44} />, label: t.cafe2.recipes[r.id]?.[0] ?? r.id })) },
    { id: 'furniture', cells: ROOM_ITEMS.map((it) => ({ key: it.id, got: it.cost === 0 || p.room.owned.includes(it.id), art: <ArtIcon id={it.id} size={44} />, label: t.room.names[it.id] })) },
    { id: 'puzzles', cells: PUZZLES.map((z) => ({ key: z.id, got: p.puzzle.done.includes(z.id), art: <ArtIcon id={z.thumb} size={44} />, label: t.puzzle.pictures[z.id] })) },
    { id: 'hidden', cells: hidden.map((a) => ({ key: a, got: p.seek.found.includes(a), art: <ArtIcon id={a} size={40} />, label: '✓' })) },
    { id: 'special', cells: ['starRainbow', 'starMoon', 'starHeart'].map((k) => ({ key: k, got: (p.catcher.special[k] ?? 0) > 0, art: <ArtIcon id={k} size={44} />, label: `×${p.catcher.special[k] ?? 0}` })) },
    { id: 'skyStudio', cells: CATCHER_ITEMS.filter((i) => i.id !== 'none').map((i) => ({ key: itemKey(i), got: ownsCatcherItem(p, i), art: i.slot === 'trail' ? <TrailThumb id={i.id} size={46} /> : <span className="sc-sky-thumb" style={{ width: 42, height: 46 }}><Sky id={i.id as SkyId} /></span>, label: t.catcher.sky.items[i.slot][i.id] })) },
    { id: 'cakes', cells: DESIGNS.map((d) => ({ key: d.id, got: d.special ? hasExtra(p, `cake:${d.id}`) : p.stack.best >= d.need, art: <CakePreview design={d.id} size={50} />, label: t.stack.designNames[d.id] })) },
    { id: 'cakeDeco', cells: DECO.filter((d) => d.id !== 'none').map((d) => ({ key: decoKey(d), got: ownsDeco(p, d), art: <DecoThumb item={d} design={p.stack.design} size={44} />, label: t.stack.deco[d.slot][d.id] })) },
    { id: 'cardStudio', cells: [
      ...DECKS.map((d) => ({ key: `deck:${d.id}`, got: p.memory.wins >= d.need, art: <ArtIcon id={d.art} size={44} />, label: t.memory.decks[d.id] })),
      ...BACKS.filter((b) => b.id !== 'deck').map((b) => ({ key: b.id, got: ownsBack(p, b), art: <BackThumb id={b.id} size={34} />, label: t.memory.backs[b.id] })),
    ] },
    { id: 'instruments', cells: [
      ...RHYTHM_ITEMS.filter((i) => i.slot.startsWith('pad')).map((i) => ({ key: rhythmKey(i), got: ownsRhythmItem(p, i), art: <ArtIcon id={i.id} size={44} />, label: t.rhythm.instruments[i.id] })),
      { key: 'balloon', got: p.rhythm.cleared.includes('festival'), art: <ArtIcon id="balloon" size={44} />, label: t.rhythm.instruments.balloon },
    ] },
    { id: 'bandStudio', cells: RHYTHM_ITEMS.filter((i) => !i.slot.startsWith('pad')).map((i) => ({ key: rhythmKey(i), got: ownsRhythmItem(p, i), art: <RhythmThumb item={i} size={44} />, label: t.rhythm.items[i.slot][i.id] })) },
    { id: 'keepsakes', cells: LOCATIONS.map((l) => ({ key: l.id, got: !!p.locations[l.id], art: <ArtIcon id={l.keepsake} size={44} />, label: t.world2.places[l.id].name })) },
  ];
  return (
    <>
      {shelves.map((sh) => (
        <Shelf key={sh.id} id={sh.id} title={t.treasures.sections[sh.id]} cells={sh.cells} />
      ))}
    </>
  );
}
