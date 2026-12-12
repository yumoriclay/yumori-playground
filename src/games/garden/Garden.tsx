import { useCallback, useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import GameHeader from '../../components/GameHeader';
import Modal, { ConfirmModal } from '../../components/Modal';
import Celebration from '../../components/Celebration';
import Yumori from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import {
  IconCheck, IconDownload, IconEdit, IconFlip, IconLayers, IconMinus, IconPlus, IconTrash,
} from '../../components/Icons';
import { todayKey, uid, type GardenDraft, type GardenItem, type SavedGarden, type SkyId } from '../../services/progress';
import { FLOWER_TYPES, WEATHERS, WEATHER_ICON, countFor, needIcon, wishForDay, wishMet } from './wishes';
import GardenCanvas from './GardenCanvas';
import { CATEGORIES, GH, GW, MAX_ITEMS, SKIES, baseScale, clampPos, spawnPoint } from './items';
import './garden.css';

type Mode = 'list' | 'edit' | 'view';

const emptyDraft = (name: string): GardenDraft => ({ editingId: null, name, sky: 'day', weather: 'clear', items: [], dirty: false });

/* ------------------------------------------------------------------ */
/* Saved gardens list                                                  */
/* ------------------------------------------------------------------ */
function GardenList({ onNew, onEdit, onView }: { onNew: () => void; onEdit: (g: SavedGarden) => void; onView: (g: SavedGarden) => void }) {
  const { t, lang, progress, update, sfx } = useApp();
  const [del, setDel] = useState<SavedGarden | null>(null);
  const gardens = progress.garden.gardens.slice().sort((a, b) => b.updatedAt - a.updatedAt);
  const fmt = (ts: number) => new Date(ts).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short' });
  return (
    <div className="garden-list">
      <motion.button className="new-garden" onClick={onNew} whileTap={{ scale: 0.96 }} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <span className="ng-art">
          <ArtIcon id="tulip" size={50} />
          <ArtIcon id="sparkle" size={28} />
        </span>
        <strong>{t.garden.newGarden}</strong>
        <IconPlus size={26} />
      </motion.button>

      <h2 className="section-title">{t.garden.myGardens}</h2>
      {gardens.length === 0 ? (
        <div className="empty-state">
          <Yumori expression="cozy" size={90} />
          <p>{t.garden.empty}</p>
        </div>
      ) : (
        <div className="garden-grid">
          <AnimatePresence>
            {gardens.map((g, i) => (
              <motion.div
                key={g.id}
                className="garden-card"
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ delay: i * 0.04 }}
              >
                <button className="garden-thumb" onClick={() => { sfx('pop'); onView(g); }} aria-label={`${t.garden.view}: ${g.name}`}>
                  <GardenCanvas items={g.items} sky={g.sky} weather={g.weather} idPrefix={`th-${g.id}`} />
                </button>
                <div className="garden-card-info">
                  <strong>{g.name}</strong>
                  <small>{t.garden.items(g.items.length)} · {fmt(g.updatedAt)}</small>
                </div>
                <div className="garden-card-actions">
                  <button className="icon-btn sm" onClick={() => { sfx('tap'); onEdit(g); }} aria-label={t.garden.edit}><IconEdit size={18} /></button>
                  <button className="icon-btn sm" onClick={() => { sfx('tap'); setDel(g); }} aria-label={t.common.delete}><IconTrash size={18} /></button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      <ConfirmModal
        open={!!del}
        danger
        title={t.garden.deleteConfirm}
        body={del ? `“${del.name}” — ${t.garden.deleteBody}` : undefined}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onCancel={() => setDel(null)}
        onConfirm={() => {
          const id = del!.id;
          sfx('remove');
          update((p) => ({
            ...p,
            garden: {
              ...p.garden,
              gardens: p.garden.gardens.filter((x) => x.id !== id),
              draft: p.garden.draft?.editingId === id ? null : p.garden.draft,
            },
          }));
          setDel(null);
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Completion / view screen                                            */
/* ------------------------------------------------------------------ */
async function exportPng(svg: SVGSVGElement, name: string) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('width', String(GW * 3));
  clone.setAttribute('height', String(GH * 3));
  clone.querySelectorAll('.sel-ring').forEach((n) => n.remove());
  const xml = new XMLSerializer().serializeToString(clone);
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('img'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = GW * 3;
    canvas.height = GH * 3 + 120;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff8ef';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, GW * 3, GH * 3);
    ctx.fillStyle = '#6b4a5a';
    ctx.font = '600 44px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, canvas.width / 2, GH * 3 + 58);
    ctx.font = '500 26px Fredoka, sans-serif';
    ctx.fillStyle = '#a88fe0';
    ctx.fillText("Yumori's Little World · YUMORI CLAY", canvas.width / 2, GH * 3 + 98);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    if (!blob) return;
    const file = new File([blob], `${name.replace(/[^\w\- ]+/g, '').trim() || 'yumori-garden'}.png`, { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (nav.canShare?.({ files: [file] }) && /android|iphone|ipad/i.test(navigator.userAgent)) {
      await navigator.share({ files: [file], title: name }).catch(() => undefined);
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const FRIEND_TYPES = new Set(CATEGORIES.find((c) => c.id === 'friends')!.items);

function GardenView({ garden, celebrate, onEdit, onDone }: { garden: SavedGarden; celebrate: boolean; onEdit: () => void; onDone: () => void }) {
  const { t, sfx, claimReward, update, pushToast } = useApp();
  const ref = useRef<SVGSVGElement>(null);
  const [poked, setPoked] = useState<Set<string>>(() => new Set());
  const [watering, setWatering] = useState(false);
  const [visitors, setVisitors] = useState<{ k: number; art: string; y: number; dir: 1 | -1 }[]>([]);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach((x) => window.clearTimeout(x)), []);
  useEffect(() => {
    if (celebrate) sfx('win');
  }, [celebrate, sfx]);

  const poke = (ids: string[]) => {
    setPoked((p) => new Set([...p, ...ids]));
    later(() => setPoked((p) => { const n = new Set(p); ids.forEach((i) => n.delete(i)); return n; }), 720);
  };
  const onItemTap = (it: GardenItem) => {
    if (poked.has(it.uid)) return;
    poke([it.uid]);
    if (FLOWER_TYPES.has(it.type)) sfx('grow');
    else if (FRIEND_TYPES.has(it.type)) sfx('bubble');
    else if (it.type === 'pond') sfx('water');
    else if (it.type === 'windChime' || it.type === 'star' || it.type === 'sparkle') sfx('twinkle');
    else sfx('pop');
  };

  const water = () => {
    if (watering) return;
    setWatering(true);
    sfx('water');
    const flowers = garden.items.filter((i) => FLOWER_TYPES.has(i.type));
    // flowers perk up one after another
    flowers.forEach((f, idx) => later(() => poke([f.uid]), 700 + idx * 90));
    later(() => sfx('grow'), 800);
    // a few little friends come to visit a watered garden
    const guests = Math.min(3, 1 + Math.floor(flowers.length / 3));
    later(() => {
      setVisitors(Array.from({ length: guests }, (_, i) => ({ k: Date.now() + i, art: i % 2 ? 'bee' : 'butterfly', y: 18 + i * 17 + Math.random() * 8, dir: i % 2 ? -1 : 1 })));
      sfx('sparkle');
    }, 1000);
    later(() => {
      setWatering(false);
      if (claimReward(`gardenWater:${todayKey()}`, 1)) {
        update((p) => ({ ...p, garden: { ...p.garden, watered: (p.garden.watered ?? 0) + 1 } }));
        pushToast({ kind: 'stars', text: t.garden.wateredToast, sub: t.common.starsEarned(1), art: 'tulip' });
      }
    }, 1600);
    later(() => setVisitors([]), 6200);
  };
  return (
    <div className="garden-view">
      {celebrate && <Celebration count={34} />}
      <motion.div className="garden-frame big" initial={{ scale: 0.85, opacity: 0, rotate: -2 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 180, damping: 16 }}>
        <GardenCanvas ref={ref} items={garden.items} sky={garden.sky} weather={garden.weather} poked={poked} onItemTap={onItemTap} animated idPrefix="view" />
        {watering && (
          <div className="water-rain" aria-hidden="true">
            {Array.from({ length: 26 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.12}s` }} />)}
          </div>
        )}
        {visitors.map((v) => (
          <motion.div
            key={v.k}
            className="visitor"
            style={{ top: `${v.y}%` }}
            initial={{ left: v.dir === 1 ? '-15%' : '105%', y: 0 }}
            animate={{ left: v.dir === 1 ? '105%' : '-15%', y: [0, -18, 8, -12, 0] }}
            transition={{ duration: 5, ease: 'easeInOut' }}
          >
            <div style={{ transform: v.dir === -1 ? 'scaleX(-1)' : undefined }}><ArtIcon id={v.art} size={40} /></div>
          </motion.div>
        ))}
      </motion.div>
      <p className="garden-tip">{t.garden.tapTip}</p>
      <motion.div className="garden-view-text" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 }}>
        <Yumori expression="sparkle" size={74} wave />
        <div>
          <h2>{celebrate ? t.garden.completeTitle : garden.name}</h2>
          <p>{celebrate ? `“${garden.name}” · ` : ''}{t.garden.completeBody(garden.items.length)}</p>
        </div>
      </motion.div>
      <div className="garden-view-actions">
        <button className="btn btn-soft" onClick={() => { sfx('tap'); if (ref.current) void exportPng(ref.current, garden.name); }}>
          <IconDownload size={18} /> {t.garden.downloadImage}
        </button>
        <button className="btn btn-soft" disabled={watering} onClick={water}>💧 {t.garden.water}</button>
        <button className="btn btn-soft" onClick={onEdit}><IconEdit size={18} /> {t.garden.keepEditing}</button>
        <button className="btn btn-primary" onClick={onDone}>{t.common.done}</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */
function Editor({
  initial, persist, onSaved, onExit,
}: {
  initial: GardenDraft;
  persist: (d: GardenDraft) => void;
  onSaved: (g: SavedGarden, finish: boolean) => void;
  onExit: (discard?: boolean) => void;
}) {
  const { t, sfx, pushToast, progress } = useApp();
  const today = todayKey();
  const wish = wishForDay(today);
  const wishClaimed = !!progress.claimed?.[`gardenWish:${today}`];
  // Local working copy for smooth dragging; auto-saved as a draft shortly after each change.
  const [draft, setDraft] = useState<GardenDraft>(initial);
  const latest = useRef(draft);
  latest.current = draft;
  const skipFlush = useRef(false);
  useEffect(() => {
    const id = window.setTimeout(() => persist(draft), 250);
    return () => window.clearTimeout(id);
  }, [draft, persist]);
  useEffect(
    () => () => {
      if (!skipFlush.current) persist(latest.current);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [cat, setCat] = useState(CATEGORIES[0].id);
  const [selected, setSelected] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [overTrash, setOverTrash] = useState(false);
  const [saveOpen, setSaveOpen] = useState<null | 'save' | 'finish'>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [name, setName] = useState(draft.name);
  const svgRef = useRef<SVGSVGElement>(null);
  const trashRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ uid: string; dx: number; dy: number; pointer: number } | null>(null);

  const sel = draft.items.find((i) => i.uid === selected) ?? null;

  const change = useCallback(
    (fn: (items: GardenItem[]) => GardenItem[]) => setDraft((d) => ({ ...d, items: fn(d.items), dirty: true })),
    [setDraft],
  );

  const toSvg = (clientX: number, clientY: number) => {
    const m = svgRef.current?.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const add = (type: string) => {
    if (draft.items.length >= MAX_ITEMS) {
      pushToast({ kind: 'info', text: t.garden.tooMany });
      sfx('miss');
      return;
    }
    const pos = spawnPoint(type, draft.items.length);
    const item: GardenItem = { uid: uid(), type, ...pos, s: baseScale(type), flip: Math.random() < 0.3 };
    change((items) => [...items, item]);
    setSelected(item.uid);
    const kind = CATEGORIES.find((c) => c.items.includes(type))?.id;
    if (kind === 'flowers' || kind === 'plants') {
      sfx('plant');
      window.setTimeout(() => sfx('grow'), 260);
    } else if (kind === 'mushrooms') sfx('soil');
    else if (type === 'pond') sfx('water');
    else sfx('place');
  };

  const onItemDown = (e: RPE<SVGGElement>, it: GardenItem) => {
    e.stopPropagation();
    svgRef.current?.setPointerCapture(e.pointerId);
    const p = toSvg(e.clientX, e.clientY);
    dragRef.current = { uid: it.uid, dx: p.x - it.x, dy: p.y - it.y, pointer: e.pointerId };
    setSelected(it.uid);
    sfx('tap');
  };

  const isOverTrash = (x: number, y: number) => {
    const r = trashRef.current?.getBoundingClientRect();
    return !!r && x > r.left - 10 && x < r.right + 10 && y > r.top - 10 && y < r.bottom + 10;
  };

  const onMove = (e: RPE<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d || d.pointer !== e.pointerId) return;
    if (!dragging) setDragging(true);
    const p = toSvg(e.clientX, e.clientY);
    const pos = clampPos(p.x - d.dx, p.y - d.dy);
    change((items) => items.map((i) => (i.uid === d.uid ? { ...i, ...pos } : i)));
    setOverTrash(isOverTrash(e.clientX, e.clientY));
  };

  const onUp = (e: RPE<SVGSVGElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (d && dragging && isOverTrash(e.clientX, e.clientY)) {
      change((items) => items.filter((i) => i.uid !== d.uid));
      setSelected(null);
      sfx('remove');
    } else if (d && dragging) {
      sfx('place');
    }
    setDragging(false);
    setOverTrash(false);
  };

  const modify = (patch: (i: GardenItem) => GardenItem) => {
    if (!sel) return;
    change((items) => items.map((i) => (i.uid === sel.uid ? patch(i) : i)));
  };

  const doSave = (finish: boolean) => {
    const now = Date.now();
    const g: SavedGarden = {
      id: draft.editingId ?? uid(),
      name: name.trim() || t.garden.untitled,
      sky: draft.sky,
      weather: draft.weather ?? 'clear',
      items: draft.items,
      createdAt: now,
      updatedAt: now,
    };
    setSaveOpen(null);
    setSelected(null);
    const clean: GardenDraft = { ...draft, editingId: g.id, name: g.name, dirty: false };
    // the editor may unmount right away (Finish); make sure its exit auto-save keeps the clean copy
    latest.current = clean;
    setDraft(clean);
    onSaved(g, finish);
  };

  const back = () => (draft.dirty ? setLeaveOpen(true) : onExit());

  return (
    <div className="game-screen garden-editor">
      <GameHeader title={draft.name || t.games.garden.name} onBack={back}>
        <div className="segmented small" role="radiogroup" aria-label={t.garden.sky}>
          {SKIES.map((s) => (
            <button key={s} role="radio" aria-checked={draft.sky === s} className={draft.sky === s ? 'on' : ''}
              onClick={() => { sfx('switch'); setDraft((d) => ({ ...d, sky: s as SkyId, dirty: true })); }}>
              {s === 'day' ? t.garden.skyDay : s === 'sunset' ? t.garden.skySunset : t.garden.skyNight}
            </button>
          ))}
        </div>
        <span className="stat"><b>{draft.items.length}</b><small>/{MAX_ITEMS}</small></span>
      </GameHeader>

      <div className={`garden-wish ${wishClaimed ? 'done' : wishMet(wish, draft.items) ? 'met' : ''}`} aria-live="polite">
        <span className="gw-label">{wishClaimed ? t.garden.wishDone : wishMet(wish, draft.items) ? t.garden.wishReady : t.garden.wishTitle}</span>
        <span className="gw-needs">
          {wish.map((w) => {
            const have = Math.min(w.n, countFor(w, draft.items));
            return (
              <span key={w.key} className={`gw-need ${have >= w.n ? 'ok' : ''}`} title={w.kind === 'cat' ? t.garden.categories[w.key] : undefined}>
                <ArtIcon id={needIcon(w)} size={20} />
                {w.kind === 'cat' && <small>{t.garden.categories[w.key]}</small>}
                {have}/{w.n}
              </span>
            );
          })}
        </span>
        {!wishClaimed && <span className="gw-reward">+3 ★</span>}
      </div>

      <div className="garden-stage">
        <div className="garden-frame">
          <GardenCanvas
            ref={svgRef}
            items={draft.items}
            sky={draft.sky}
            weather={draft.weather}
            selected={selected}
            idPrefix="edit"
            onItemDown={onItemDown}
            onBgDown={() => setSelected(null)}
            onMove={onMove}
            onUp={onUp}
          />
          {draft.items.length === 0 && (
            <div className="garden-empty-hint">
              <Yumori expression="happy" size={64} />
              <p>{t.garden.tapToAdd}</p>
            </div>
          )}
          <AnimatePresence>
            {dragging && (
              <motion.div ref={trashRef} className={`trash-zone ${overTrash ? 'over' : ''}`} initial={{ scale: 0, opacity: 0 }} animate={{ scale: overTrash ? 1.2 : 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}>
                <IconTrash size={26} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="item-tools">
          <AnimatePresence mode="wait">
            {sel ? (
              <motion.div key="tools" className="tool-row" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }}>
                <ArtIcon id={sel.type} size={34} />
                <button className="tool-btn" onClick={() => { sfx('pop'); modify((i) => ({ ...i, s: Math.min(2.6, +(i.s * 1.15).toFixed(3)) })); }} aria-label={t.garden.bigger}><IconPlus size={20} /><small>{t.garden.bigger}</small></button>
                <button className="tool-btn" onClick={() => { sfx('pop'); modify((i) => ({ ...i, s: Math.max(0.25, +(i.s / 1.15).toFixed(3)) })); }} aria-label={t.garden.smaller}><IconMinus size={20} /><small>{t.garden.smaller}</small></button>
                <button className="tool-btn" onClick={() => { sfx('whoosh'); modify((i) => ({ ...i, flip: !i.flip })); }} aria-label={t.garden.flip}><IconFlip size={20} /><small>{t.garden.flip}</small></button>
                <button className="tool-btn" onClick={() => { sfx('tap'); change((items) => [...items.filter((i) => i.uid !== sel.uid), sel]); }} aria-label={t.garden.front}><IconLayers size={20} /><small>{t.garden.front}</small></button>
                <button className="tool-btn danger" onClick={() => { sfx('remove'); change((items) => items.filter((i) => i.uid !== sel.uid)); setSelected(null); }} aria-label={t.garden.remove}><IconTrash size={20} /><small>{t.garden.remove}</small></button>
              </motion.div>
            ) : (
              <motion.div key="main" className="tool-row" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }}>
                <button className="btn btn-small btn-soft" disabled={!draft.items.length} onClick={() => setClearOpen(true)} aria-label={t.garden.clear}><IconTrash size={16} /></button>
                <button
                  className="btn btn-small btn-soft"
                  aria-label={`${t.garden.weatherLabel}: ${t.garden.weathers[draft.weather ?? 'clear']}`}
                  onClick={() => {
                    const w = draft.weather ?? 'clear';
                    const next = WEATHERS[(WEATHERS.indexOf(w) + 1) % WEATHERS.length];
                    sfx(next === 'clear' ? 'switch' : 'twinkle');
                    setDraft((d) => ({ ...d, weather: next, dirty: true }));
                  }}
                >
                  {WEATHER_ICON[draft.weather ?? 'clear']} {t.garden.weathers[draft.weather ?? 'clear']}
                </button>
                <button className="btn btn-small btn-soft" onClick={() => { setName(draft.name); setSaveOpen('save'); }}><IconCheck size={16} /> {t.common.save}</button>
                <button className="btn btn-small btn-primary" disabled={!draft.items.length} onClick={() => { setName(draft.name); setSaveOpen('finish'); }}>✿ {t.garden.finish}</button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="item-tray">
        <div className="cat-tabs" role="tablist">
          {CATEGORIES.map((c) => (
            <button key={c.id} role="tab" aria-selected={cat === c.id} className={cat === c.id ? 'on' : ''} onClick={() => { setCat(c.id); sfx('tap'); }}>
              <ArtIcon id={c.items[0]} size={22} /> {t.garden.categories[c.id]}
            </button>
          ))}
        </div>
        <motion.div key={cat} className="tray-items" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
          {CATEGORIES.find((c) => c.id === cat)!.items.map((it) => (
            <motion.button key={it} className="tray-item" onClick={() => add(it)} whileTap={{ scale: 0.85 }} aria-label={it}>
              <ArtIcon id={it} size={46} />
            </motion.button>
          ))}
        </motion.div>
      </div>

      <Modal open={!!saveOpen} onClose={() => setSaveOpen(null)} labelledBy="save-title">
        <ArtIcon id="tulip" size={60} />
        <h2 id="save-title" className="modal-title">{saveOpen === 'finish' ? t.garden.finish : t.common.save}</h2>
        <label className="field">
          <span>{t.garden.nameLabel}</span>
          <input value={name} maxLength={32} onChange={(e) => setName(e.target.value)} placeholder={t.garden.untitled} onKeyDown={(e) => e.key === 'Enter' && doSave(saveOpen === 'finish')} />
        </label>
        <div className="modal-actions">
          <button className="btn btn-soft" onClick={() => setSaveOpen(null)}>{t.common.cancel}</button>
          <button className="btn btn-primary" onClick={() => doSave(saveOpen === 'finish')}>{t.common.save}</button>
        </div>
      </Modal>

      <ConfirmModal
        open={clearOpen}
        danger
        title={t.garden.clearConfirm}
        confirmLabel={t.garden.clear}
        cancelLabel={t.common.cancel}
        onCancel={() => setClearOpen(false)}
        onConfirm={() => { change(() => []); setSelected(null); setClearOpen(false); sfx('remove'); }}
      />

      <Modal open={leaveOpen} onClose={() => setLeaveOpen(false)} labelledBy="leave-title">
        <Yumori expression="surprised" size={80} />
        <h2 id="leave-title" className="modal-title">{t.garden.unsavedTitle}</h2>
        <p className="modal-body">{t.garden.unsavedBody}</p>
        <div className="modal-actions stack">
          <button className="btn btn-primary" onClick={() => { setLeaveOpen(false); setName(draft.name); setSaveOpen('save'); }}>{t.common.save}</button>
          <button className="btn btn-danger-soft" onClick={() => { setLeaveOpen(false); skipFlush.current = true; onExit(true); }}>{t.garden.discard}</button>
          <button className="btn btn-soft" onClick={() => setLeaveOpen(false)}>{t.common.cancel}</button>
        </div>
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export default function Garden() {
  const { t, progress, update, markPlayed, awardStars, pushToast, sfx, track, claimReward } = useApp();
  const existingDraft = progress.garden.draft;
  const [mode, setMode] = useState<Mode>(existingDraft?.dirty ? 'edit' : 'list');
  const [viewing, setViewing] = useState<{ g: SavedGarden; celebrate: boolean } | null>(null);
  const restoredToast = useRef(false);

  useEffect(() => {
    markPlayed('garden');
    if (existingDraft?.dirty && !restoredToast.current) {
      restoredToast.current = true;
      pushToast({ kind: 'info', text: t.garden.draftRestored, art: 'tulip' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draft = progress.garden.draft ?? emptyDraft(t.garden.untitled);

  /** every change is auto-saved as a draft so nothing gets lost */
  const persist = useCallback(
    (d: GardenDraft) => update((p) => (p.garden.draft === d ? p : { ...p, garden: { ...p.garden, draft: d } })),
    [update],
  );

  const startNew = () => {
    sfx('pop');
    update((p) => ({ ...p, garden: { ...p.garden, draft: emptyDraft(t.garden.untitled) } }));
    setMode('edit');
  };
  const startEdit = (g: SavedGarden) => {
    update((p) => ({ ...p, garden: { ...p.garden, draft: { editingId: g.id, name: g.name, sky: g.sky, weather: g.weather ?? 'clear', items: g.items.map((i) => ({ ...i })), dirty: false } } }));
    setMode('edit');
  };

  const onSaved = (g: SavedGarden, finish: boolean) => {
    const isNew = !progress.garden.gardens.some((x) => x.id === g.id);
    update((p) => {
      const prev = p.garden.gardens.find((x) => x.id === g.id);
      const saved = { ...g, createdAt: prev?.createdAt ?? g.createdAt };
      const gardens = prev ? p.garden.gardens.map((x) => (x.id === g.id ? saved : x)) : [...p.garden.gardens, saved];
      return {
        ...p,
        garden: {
          ...p.garden,
          gardens,
          saves: p.garden.saves + 1,
          maxItems: Math.max(p.garden.maxItems, g.items.length),
          draft: { editingId: g.id, name: g.name, sky: g.sky, weather: g.weather, items: g.items, dirty: false },
        },
      };
    });
    if (isNew && g.items.length > 0) awardStars(2);
    pushToast({ kind: 'info', text: t.garden.saved, sub: isNew && g.items.length ? t.common.starsEarned(2) : g.name, art: 'tulip' });
    sfx('harvest');
    if (isNew && g.items.length > 0) track('create');
    // Yumori's wish for today: granted once a saved garden has everything on the list
    const day = todayKey();
    if (wishMet(wishForDay(day), g.items) && claimReward(`gardenWish:${day}`, 3)) {
      update((p) => ({ ...p, garden: { ...p.garden, wishes: (p.garden.wishes ?? 0) + 1 } }));
      window.setTimeout(() => {
        sfx('tada');
        pushToast({ kind: 'stars', text: t.garden.wishGranted, sub: t.common.starsEarned(3), art: 'treeSakura' });
      }, 500);
    }
    if (finish) {
      setViewing({ g, celebrate: true });
      setMode('view');
    }
  };

  const exitEditor = (discard?: boolean) => {
    if (discard) update((p) => ({ ...p, garden: { ...p.garden, draft: null } }));
    setMode('list');
  };

  const title = t.games.garden.name;

  if (mode === 'edit') {
    return <Editor initial={draft} persist={persist} onSaved={onSaved} onExit={exitEditor} />;
  }

  return (
    <div className="game-screen garden-home">
      <GameHeader title={title} onBack={() => (mode === 'view' ? setMode('list') : navigate('/game/garden'))} />
      {mode === 'view' && viewing ? (
        <GardenView
          garden={viewing.g}
          celebrate={viewing.celebrate}
          onEdit={() => startEdit(viewing.g)}
          onDone={() => setMode('list')}
        />
      ) : (
        <GardenList
          onNew={startNew}
          onEdit={startEdit}
          onView={(g) => {
            setViewing({ g, celebrate: false });
            setMode('view');
          }}
        />
      )}
    </div>
  );
}
