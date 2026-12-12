import { useCallback, useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import Modal, { ConfirmModal } from '../../components/Modal';
import Yumori from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { IconEdit, IconFlip, IconLayers, IconLock, IconMinus, IconPlus, IconStar, IconTrash } from '../../components/Icons';
import { todayKey, uid, type GardenItem, type SavedRoom } from '../../services/progress';
import RoomVisit from './RoomVisit';
import RoomCanvas from './RoomCanvas';
import { hasExtra } from '../../data/specials';
import { openSpecial, SpecialTag } from '../../components/SpecialLock';
import { FLOOR_Y, MAX_ROOM_ITEMS, ROOM_CATS, ROOM_MILESTONES, RH, RW, THEMES, roomItem, roomNeedCount, roomNeedIcon, roomWishFor, roomWishMet } from './roomData';
import './room.css';

type Draft = { editingId: string | null; name: string; theme: string; items: GardenItem[]; dirty: boolean; night?: boolean };

const ownsRoomItem = (owned: string[], id: string) => (roomItem(id)?.cost ?? 0) === 0 || owned.includes(id);

function Editor({ initial, onDone, onExit }: { initial: Draft; onDone: (room: SavedRoom, isNew: boolean) => void; onExit: () => void }) {
  const { t, progress, update, sfx, spendStars, balance, pushToast } = useApp();
  const [draft, setDraft] = useState<Draft>(initial);
  const [cat, setCat] = useState<(typeof ROOM_CATS)[number]['id'] | 'themes'>('furniture');
  const [selected, setSelected] = useState<string | null>(null);
  const [buy, setBuy] = useState<{ kind: 'item' | 'theme'; id: string; cost: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [leave, setLeave] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ uid: string; dx: number; dy: number } | null>(null);

  // auto-keep the draft (refresh-safe)
  useEffect(() => {
    const id = window.setTimeout(() => update((p) => ({ ...p, room: { ...p.room, draft } })), 300);
    return () => window.clearTimeout(id);
  }, [draft, update]);

  const change = useCallback((fn: (items: GardenItem[]) => GardenItem[]) => setDraft((d) => ({ ...d, items: fn(d.items), dirty: true })), []);
  const sel = draft.items.find((i) => i.uid === selected) ?? null;
  const modify = (fn: (i: GardenItem) => GardenItem) => sel && change((items) => items.map((i) => (i.uid === sel.uid ? fn(i) : i)));

  const toLocal = (e: { clientX: number; clientY: number }) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * RW, y: ((e.clientY - r.top) / r.height) * RH };
  };

  const onItemDown = (e: RPE<SVGGElement>, it: GardenItem) => {
    e.stopPropagation();
    try {
      svgRef.current?.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const p = toLocal(e);
    dragRef.current = { uid: it.uid, dx: p.x - it.x, dy: p.y - it.y };
    setSelected(it.uid);
    sfx('pickup');
  };
  const onMove = (e: RPE<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const p = toLocal(e);
    const x = Math.max(10, Math.min(RW - 10, p.x - d.dx));
    const y = Math.max(10, Math.min(RH - 6, p.y - d.dy));
    change((items) => items.map((i) => (i.uid === d.uid ? { ...i, x, y } : i)));
  };
  const onUp = () => {
    if (dragRef.current) sfx('place');
    dragRef.current = null;
  };

  const addItem = (id: string) => {
    const def = roomItem(id)!;
    if (!ownsRoomItem(progress.room.owned, id)) {
      sfx('select');
      setBuy({ kind: 'item', id, cost: def.cost });
      return;
    }
    if (draft.items.length >= MAX_ROOM_ITEMS) {
      sfx('wrong');
      pushToast({ kind: 'info', text: t.room.full, art: 'sofa' });
      return;
    }
    const n = draft.items.length;
    const slot = [0.2, 0.5, 0.8, 0.35, 0.65][n % 5];
    const item: GardenItem = {
      uid: uid(),
      type: id,
      x: RW * slot + ((n * 13) % 20) - 10,
      y: def.wall ? 70 + ((n * 23) % 90) : FLOOR_Y + 40 + ((n * 29) % 110),
      s: def.s,
      flip: false,
    };
    change((items) => [...items, item]);
    setSelected(item.uid);
    sfx('place');
  };

  const confirmBuy = () => {
    if (!buy) return;
    if (!spendStars(buy.cost)) {
      sfx('wrong');
      pushToast({ kind: 'info', text: t.dress.notEnough, art: 'star' });
      setBuy(null);
      return;
    }
    sfx('unlock');
    if (buy.kind === 'item') update((p) => ({ ...p, room: { ...p.room, owned: [...p.room.owned, buy.id] } }));
    else {
      update((p) => ({ ...p, room: { ...p.room, themes: [...p.room.themes, buy.id] } }));
      setDraft((d) => ({ ...d, theme: buy.id, dirty: true }));
    }
    pushToast({ kind: 'info', text: t.room.unlocked, art: buy.kind === 'item' ? buy.id : 'palette' });
    setBuy(null);
  };

  const save = () => {
    const now = Date.now();
    const isNew = !draft.editingId;
    const room: SavedRoom = {
      id: draft.editingId ?? uid(),
      name: draft.name.trim() || t.room.untitled,
      theme: draft.theme,
      items: draft.items,
      night: draft.night,
      createdAt: isNew ? now : progress.room.rooms.find((r) => r.id === draft.editingId)?.createdAt ?? now,
      updatedAt: now,
    };
    sfx('confirm');
    onDone(room, isNew);
  };

  const themeOwned = (id: string) => {
    const th = THEMES.find((x) => x.id === id);
    if (th?.special) return hasExtra(progress, `theme:${id}`);
    return (th?.cost ?? 0) === 0 || progress.room.themes.includes(id);
  };
  const catItems = cat === 'themes' ? [] : ROOM_CATS.find((c) => c.id === cat)!.items;
  const wish = roomWishFor(todayKey());
  const wishDone = !!progress.claimed?.[`roomWish:${todayKey()}`];
  const wishOk = roomWishMet(wish, draft.items);

  return (
    <div className="game-screen room-game">
      <GameHeader title={t.games.room.name} onBack={() => (draft.dirty ? setLeave(true) : onExit())}>
        <span className="stat"><small>{t.room.items}</small><b>{draft.items.length}/{MAX_ROOM_ITEMS}</b></span>
        <span className="stat"><small>{t.common.stars}</small><b><IconStar size={14} /> {balance}</b></span>
        <button className="btn btn-primary btn-small" onClick={() => setSaving(true)}>{t.common.save}</button>
      </GameHeader>

      <div className={`room-wish ${wishDone ? 'done' : wishOk ? 'met' : ''}`} aria-live="polite">
        <span>{wishDone ? t.garden.wishDone : wishOk ? t.garden.wishReady : t.room.wishTitle}</span>
        {wish.map((n) => {
          const have = Math.min(n.n, roomNeedCount(n, draft.items));
          return (
            <span key={n.key} className={`rw-need ${have >= n.n ? 'ok' : ''}`}>
              <ArtIcon id={roomNeedIcon(n)} size={20} />
              {n.kind === 'cat' && <small>{t.room.cats[n.key]}</small>}
              {have}/{n.n}
            </span>
          );
        })}
        {!wishDone && <em>+3 ★</em>}
      </div>
      <div className="room-wrap">
        <RoomCanvas
          ref={svgRef}
          items={draft.items}
          theme={draft.theme}
          selected={selected}
          idPrefix="edit"
          onItemDown={onItemDown}
          onBgDown={() => setSelected(null)}
          onMove={onMove}
          onUp={onUp}
        />
      </div>

      <AnimatePresence>
        {sel && (
          <motion.div className="item-tools" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}>
            <button className="tool-btn" onClick={() => { sfx('pop'); modify((i) => ({ ...i, s: Math.min(2.2, i.s * 1.15) })); }} aria-label={t.garden.bigger}><IconPlus size={20} /><small>{t.garden.bigger}</small></button>
            <button className="tool-btn" onClick={() => { sfx('pop'); modify((i) => ({ ...i, s: Math.max(0.3, i.s / 1.15) })); }} aria-label={t.garden.smaller}><IconMinus size={20} /><small>{t.garden.smaller}</small></button>
            <button className="tool-btn" onClick={() => { sfx('whoosh'); modify((i) => ({ ...i, flip: !i.flip })); }} aria-label={t.garden.flip}><IconFlip size={20} /><small>{t.garden.flip}</small></button>
            <button className="tool-btn" onClick={() => { sfx('tap'); change((items) => [...items.filter((i) => i.uid !== sel.uid), sel]); }} aria-label={t.garden.front}><IconLayers size={20} /><small>{t.garden.front}</small></button>
            <button className="tool-btn danger" onClick={() => { sfx('remove'); change((items) => items.filter((i) => i.uid !== sel.uid)); setSelected(null); }} aria-label={t.garden.remove}><IconTrash size={20} /><small>{t.garden.remove}</small></button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="tabs room-tabs" role="tablist">
        {ROOM_CATS.map((c) => (
          <button key={c.id} role="tab" aria-selected={cat === c.id} className={cat === c.id ? 'on' : ''} onClick={() => { sfx('switch'); setCat(c.id); }}>
            {t.room.cats[c.id]}
          </button>
        ))}
        <button role="tab" aria-selected={cat === 'themes'} className={cat === 'themes' ? 'on' : ''} onClick={() => { sfx('switch'); setCat('themes'); }}>
          {t.room.themes}
        </button>
      </div>
      <div className="room-palette">
        {catItems.map((it) => {
          const own = ownsRoomItem(progress.room.owned, it.id);
          return (
            <motion.button key={it.id} className={`pal-item ${own ? '' : 'locked'}`} onClick={() => addItem(it.id)} whileTap={{ scale: 0.88 }} aria-label={`${t.room.names[it.id] ?? it.id}${own ? '' : ` — ${it.cost} ${t.common.stars}`}`}>
              <ArtIcon id={it.id} size={46} />
              <small>{t.room.names[it.id] ?? it.id}</small>
              {!own && <span className="di-tag"><IconStar size={11} />{it.cost}</span>}
            </motion.button>
          );
        })}
        {cat === 'themes' &&
          THEMES.map((th) => {
            const own = themeOwned(th.id);
            const on = draft.theme === th.id;
            return (
              <button
                key={th.id}
                className={`pal-item theme ${on ? 'on' : ''} ${own ? '' : 'locked'}`}
                style={{ background: `linear-gradient(180deg, ${th.wall} 0 60%, ${th.floor} 60%)` }}
                onClick={() => {
                  if (!own) {
                    if (th.special) {
                      openSpecial({ pack: th.special, label: t.room.themeNames[th.id], art: <div className="theme-swatch" style={{ background: `linear-gradient(180deg, ${th.wall} 0 60%, ${th.floor} 60%)` }} /> });
                      return;
                    }
                    sfx('select');
                    setBuy({ kind: 'theme', id: th.id, cost: th.cost });
                    return;
                  }
                  sfx('whoosh');
                  setDraft((d) => ({ ...d, theme: th.id, dirty: true }));
                }}
                aria-pressed={on}
                aria-label={t.room.themeNames[th.id]}
              >
                <small>{t.room.themeNames[th.id]}</small>
                {!own && (th.special ? <SpecialTag pack={th.special} /> : <span className="di-tag"><IconStar size={11} />{th.cost}</span>)}
                {!own && <IconLock size={16} />}
              </button>
            );
          })}
      </div>
      <p className="muted-text center">{t.room.hint}</p>

      <Modal open={saving} onClose={() => setSaving(false)} labelledBy="room-save-title">
        <h2 id="room-save-title" className="modal-title">{t.room.nameTitle}</h2>
        <input className="text-input" value={draft.name} maxLength={28} placeholder={t.room.untitled} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} aria-label={t.room.nameTitle} />
        <div className="modal-actions">
          <button className="btn btn-soft" onClick={() => setSaving(false)}>{t.common.cancel}</button>
          <button className="btn btn-primary" onClick={() => { setSaving(false); save(); }}>{t.common.save}</button>
        </div>
      </Modal>
      <Modal open={!!buy} onClose={() => setBuy(null)} labelledBy="room-buy-title">
        {buy && (
          <div className="buy-sheet">
            {buy.kind === 'item' ? <ArtIcon id={buy.id} size={100} /> : <div className="theme-swatch" style={{ background: `linear-gradient(180deg, ${THEMES.find((x) => x.id === buy.id)!.wall} 0 60%, ${THEMES.find((x) => x.id === buy.id)!.floor} 60%)` }} />}
            <h2 id="room-buy-title" className="modal-title">{buy.kind === 'item' ? t.room.names[buy.id] : t.room.themeNames[buy.id]}</h2>
            <p className="modal-body">{t.dress.buyBody(buy.cost, balance)}</p>
            <div className="modal-actions">
              <button className="btn btn-soft" onClick={() => setBuy(null)}>{t.common.cancel}</button>
              <button className="btn btn-primary" onClick={confirmBuy} disabled={balance < buy.cost}><IconStar size={16} /> {buy.cost} · {t.dress.buy}</button>
            </div>
            {balance < buy.cost && <p className="muted-text center">{t.dress.earnMore}</p>}
          </div>
        )}
      </Modal>
      <ConfirmModal
        open={leave}
        title={t.garden.unsavedTitle}
        body={t.garden.unsavedBody}
        confirmLabel={t.garden.discard}
        cancelLabel={t.common.save}
        onCancel={() => { setLeave(false); setSaving(true); }}
        onConfirm={() => { update((p) => ({ ...p, room: { ...p.room, draft: null } })); onExit(); }}
      />
    </div>
  );
}

export default function MyRoom() {
  const { t, progress, update, sfx, awardStars, claimReward, track, markPlayed, pushToast } = useApp();
  const [editing, setEditing] = useState<Draft | null>(() => (progress.room.draft ? { ...progress.room.draft, dirty: progress.room.draft.dirty } : null));
  const [done, setDone] = useState<null | { room: SavedRoom; earned: number }>(null);
  const [del, setDel] = useState<SavedRoom | null>(null);
  const [visiting, setVisiting] = useState<SavedRoom | null>(null);
  const restoredToast = useRef(false);

  useEffect(() => {
    markPlayed('room');
    if (progress.room.draft && !restoredToast.current) {
      restoredToast.current = true;
      pushToast({ kind: 'info', text: t.garden.draftRestored, art: 'sofa' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finish = (room: SavedRoom, isNew: boolean) => {
    let earned = 0;
    update((p) => {
      const rooms = isNew ? [room, ...p.room.rooms] : p.room.rooms.map((r) => (r.id === room.id ? room : r));
      return { ...p, room: { ...p.room, rooms, draft: null, saves: p.room.saves + (isNew ? 1 : 0), maxItems: Math.max(p.room.maxItems, room.items.length) } };
    });
    if (isNew && room.items.length > 0) {
      awardStars(2);
      earned += 2;
    }
    for (const m of ROOM_MILESTONES) {
      if (room.items.length >= m && claimReward(`room:items:${m}`, 2)) earned += 2;
    }
    const day = todayKey();
    if (roomWishMet(roomWishFor(day), room.items) && claimReward(`roomWish:${day}`, 3)) {
      earned += 3;
      update((p) => ({ ...p, room: { ...p.room, wishes: (p.room.wishes ?? 0) + 1 } }));
    }
    track('create');
    sfx('harvest');
    setEditing(null);
    setDone({ room, earned });
  };

  const editRoom = (r: SavedRoom) => setEditing({ editingId: r.id, name: r.name, theme: r.theme, items: r.items, night: r.night, dirty: false });

  if (visiting && !editing) {
    const live = progress.room.rooms.find((r) => r.id === visiting.id) ?? visiting;
    return (
      <RoomVisit
        key={live.id}
        room={live}
        onBack={() => setVisiting(null)}
        onEdit={() => { sfx('open'); setVisiting(null); editRoom(live); }}
        onToggleNight={(night) => update((p) => ({ ...p, room: { ...p.room, rooms: p.room.rooms.map((x) => (x.id === live.id ? { ...x, night } : x)) } }))}
      />
    );
  }

  if (editing) {
    return <Editor key={editing.editingId ?? 'new'} initial={editing} onDone={finish} onExit={() => setEditing(null)} />;
  }

  return (
    <div className="game-screen">
      <GameHeader title={t.games.room.name} onBack={() => navigate('/game/room')} />
      <div className="room-menu">
        <div className="pz-menu-head">
          <Yumori expression="cozy" size={84} />
          <div>
            <h2>{t.room.myRooms}</h2>
            <p className="muted-text">{t.room.subtitle}</p>
          </div>
        </div>
        <button className="btn btn-primary btn-big" onClick={() => { sfx('open'); setEditing({ editingId: null, name: '', theme: 'peach', items: [], dirty: false }); }}>
          + {t.room.newRoom}
        </button>
        {!progress.room.rooms.length && (
          <div className="empty-state">
            <ArtIcon id="sofa" size={80} />
            <p>{t.room.empty}</p>
          </div>
        )}
        <div className="room-list">
          {progress.room.rooms.map((r, i) => (
            <motion.div key={r.id} className="room-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <button className="room-thumb" onClick={() => { sfx('pop'); setVisiting(r); }} aria-label={`${t.room.visit}: ${r.name}`}>
                <RoomCanvas items={r.items} theme={r.theme} night={r.night} idPrefix={`th-${r.id}`} />
              </button>
              <div className="room-card-foot">
                <span><strong>{r.name}</strong><small>{t.garden.items(r.items.length)}</small></span>
                <button className="icon-btn sm" onClick={() => { sfx('tap'); editRoom(r); }} aria-label={t.garden.edit}><IconEdit size={16} /></button>
                <button className="icon-btn sm" onClick={() => { sfx('tap'); setDel(r); }} aria-label={t.common.delete}><IconTrash size={16} /></button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <WinScreen
        open={!!done}
        title={t.room.doneTitle}
        body={done ? t.room.doneBody(done.room.items.length) : ''}
        earned={done?.earned}
        expression="cozy"
        extra={done ? <div className="room-done-preview"><RoomCanvas items={done.room.items} theme={done.room.theme} idPrefix="done" /></div> : undefined}
        primary={{ label: t.room.visit, onClick: () => { const r = done!.room; setDone(null); setVisiting(r); } }}
        secondary={{ label: t.garden.keepEditing, onClick: () => { const r = done!.room; setDone(null); editRoom(r); } }}
      />
      <ConfirmModal
        open={!!del}
        danger
        title={t.room.deleteTitle}
        body={t.garden.deleteBody}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onCancel={() => setDel(null)}
        onConfirm={() => {
          const r = del!;
          update((p) => ({ ...p, room: { ...p.room, rooms: p.room.rooms.filter((x) => x.id !== r.id) } }));
          sfx('remove');
          setDel(null);
        }}
      />
    </div>
  );
}
