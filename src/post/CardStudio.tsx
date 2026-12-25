import { STAMP_LIST, stampById, stampName } from './stamps';
import { hasStamp } from './stampRules';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as RPE } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import Modal, { ConfirmModal } from '../components/Modal';
import { ArtIcon } from '../assets/art/art';
import { navigate } from '../hooks/useHashRoute';
import CardArt, { Envelope, PictureArt, StampArt } from './CardArt';
import { CARD_STICKERS, H, MAX_MSG, MAX_NAME, MAX_STICKERS, PAPERS, PICTURES, W, cardLink, cardRoute, encodeCard, fixCard, hasLink, keepCard, loadDraft, newCard, saveDraft, stash, type Card } from './card';
import { OCCASIONS, PHRASES } from './phrases';
import { saveCardPicture } from './saveCard';

const TABS = ['words', 'paper', 'picture', 'sticker', 'stamp'] as const;

export default function CardStudio() {
  const { t, lang, progress, sfx, pushToast, update, claimReward } = useApp();
  const P = t.post;
  const [card, setCard] = useState<Card>(loadDraft);
  const [tab, setTab] = useState<(typeof TABS)[number]>('words');
  const [occ, setOcc] = useState<string>(OCCASIONS[0].id);
  /** the player's own words, kept when a ready-made line replaces them */
  const [mine, setMine] = useState(() => stash.msg);
  const [sel, setSel] = useState<number | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const link = useRef<HTMLInputElement>(null);
  const drag = useRef<{ i: number; id: number; dx: number; dy: number } | null>(null);
  useEffect(() => { const id = window.setTimeout(() => saveDraft(card), 250); return () => { window.clearTimeout(id); }; }, [card]);
  const latest = useRef(card);
  latest.current = card;
  useEffect(() => () => { saveDraft(latest.current); }, []);

  const shown = fixCard(card);
  const set = (p: Partial<Card>) => setCard((c) => ({ ...c, ...p }));
  const isPhrase = (s: string) => OCCASIONS.some((o) => PHRASES[o.id].some((x) => x.en === s || x.id === s));
  const useLine = (line: string) => {
    if (card.msg.trim() && !isPhrase(card.msg)) setMine(card.msg);
    sfx('pop');
    set({ msg: line });
  };
  const pickOcc = (id: string) => {
    const o = OCCASIONS.find((x) => x.id === id)!;
    sfx('switch');
    setOcc(id);
    // only dress a card nobody has designed yet
    if (OCCASIONS.some((x) => x.paper === card.paper && x.art === card.art) || (card.paper === 'rose' && card.art === 'y:happy')) set({ paper: o.paper, art: o.art });
  };

  // stickers
  const pt = (e: { clientX: number; clientY: number }) => { const r = svg.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  const move = (i: number, x: number, y: number) => setCard((c) => ({ ...c, stickers: c.stickers.map((s, k) => (k === i ? { ...s, x: Math.max(14, Math.min(W - 14, x)), y: Math.max(14, Math.min(H - 14, y)) } : s)) }));
  const down = (i: number, e: RPE<SVGGElement>) => {
    if (tab !== 'sticker') setTab('sticker');
    if (drag.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = pt(e);
    drag.current = { i, id: e.pointerId, dx: card.stickers[i].x - p.x, dy: card.stickers[i].y - p.y };
    setSel(i);
    sfx('pickup');
  };
  const drop = () => { if (drag.current) { drag.current = null; sfx('place'); } };
  const edit = (fn: (s: Card['stickers'][number]) => Card['stickers'][number]) => { sfx('tap'); setCard((c) => ({ ...c, stickers: c.stickers.map((s, k) => (k === sel ? fn(s) : s)) })); };
  const remove = () => { sfx('remove'); setCard((c) => ({ ...c, stickers: c.stickers.filter((_, k) => k !== sel) })); setSel(null); };
  const onKey = (i: number, e: KeyboardEvent) => {
    const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
    if (d) { e.preventDefault(); move(i, card.stickers[i].x + d[0], card.stickers[i].y + d[1]); setSel(i); }
    if (e.key === 'Enter') setSel(i);
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel === i) { e.preventDefault(); remove(); }
  };
  const add = (id: string) => {
    if (card.stickers.length >= MAX_STICKERS) { sfx('hint'); pushToast({ kind: 'info', text: P.full(MAX_STICKERS), art: 'star' }); return; }
    const n = card.stickers.length;
    const [x, y] = [[52, 120], [306, 190], [54, 410], [180, 48], [310, 400], [60, 200], [120, 66], [180, 430]][n];
    sfx('snap');
    setSel(n);
    set({ stickers: [...card.stickers, { id, x, y, s: 1, r: (n % 2 ? 1 : -1) * 10 }] });
  };

  // sending
  const finish = () => {
    if (!shown.msg) {
      sfx('hint');
      setTab('words');
      pushToast({ kind: 'info', text: P.needWords, art: 'heart' });
      window.setTimeout(() => box.current?.focus(), 60);
      return;
    }
    setSel(null);
    sfx('snap');
    saveDraft(card);
    setCode(encodeCard(card));
  };
  const url = code ? cardLink(code, lang) : '';
  const words = P.invite(shown.to);
  const sent = () => {
    if (!code || !keepCard('sent', code)) return;
    update((p) => ({ ...p, messages: { ...p.messages, cards: (p.messages.cards ?? 0) + 1 } }));
    if (claimReward('card:first', 3)) pushToast({ kind: 'info', text: P.firstCard, sub: P.firstCardSub, art: 'star' });
  };
  const share = async () => {
    try {
      await navigator.share({ title: t.appName, text: words, url });
      sfx('whoosh');
      sent();
    } catch (e) {
      if ((e as DOMException)?.name !== 'AbortError') copy();
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      sfx('confirm');
      pushToast({ kind: 'info', text: P.copied, art: 'heart' });
      sent();
    } catch {
      link.current?.select();
      pushToast({ kind: 'info', text: P.copyHand, art: 'heart' });
    }
  };
  const picture = async () => {
    if (!svg.current || busy) return;
    setBusy(true);
    setSel(null);
    sfx('snap');
    try { await saveCardPicture(svg.current, shown, { to: P.to, name: P.pictureName }); } catch { pushToast({ kind: 'info', text: P.saveFail, art: 'heart' }); }
    setBusy(false);
  };
  const cur = sel === null ? null : card.stickers[sel];
  const left = MAX_MSG - Array.from(card.msg).length;

  return (
    <section className="post-studio">
      <div className="post-preview" onPointerDown={(e) => { if (!(e.target as Element).closest('[data-sticker],.post-tools')) setSel(null); }}>
        <CardArt ref={svg} card={shown} sel={sel} onDown={down} onMove={(e) => { const d = drag.current; if (!d || d.id !== e.pointerId) return; const p = pt(e); move(d.i, p.x + d.dx, p.y + d.dy); }} onUp={drop} onKey={onKey} className={tab === 'sticker' ? 'hold' : ''} />
        {cur && (
          <div className={`post-tools ${cur.y > 330 ? 'up' : ''}`}>
            <button type="button" aria-label={P.smaller} onClick={() => edit((s) => ({ ...s, s: Math.max(0.6, s.s - 0.2) }))}>−</button>
            <button type="button" aria-label={P.bigger} onClick={() => edit((s) => ({ ...s, s: Math.min(2, s.s + 0.2) }))}>+</button>
            <button type="button" aria-label={P.turn} onClick={() => edit((s) => ({ ...s, r: (s.r + 20) % 360 }))}>⟳</button>
            <button type="button" aria-label={P.remove} onClick={remove}>✕</button>
          </div>
        )}
      </div>

      <div className="post-tabs" role="tablist" aria-label={P.make}>
        {TABS.map((x) => <button key={x} type="button" role="tab" aria-selected={tab === x} className={`chip sm ${tab === x ? 'on' : ''}`} onClick={() => { sfx('switch'); setTab(x); if (x !== 'sticker') setSel(null); }}>{P.tabs[x]}</button>)}
      </div>

      <div className="post-panel card" key={tab}>
        {tab === 'words' && (
          <>
            <div className="post-names">
              <label><span>{P.toLabel}</span><input value={card.to} maxLength={MAX_NAME} placeholder={P.toHint} autoComplete="off" onChange={(e) => set({ to: e.target.value })} /></label>
              <label><span>{P.fromLabel}</span><input value={card.from} maxLength={MAX_NAME} placeholder={P.fromHint} autoComplete="off" onChange={(e) => set({ from: e.target.value })} /></label>
            </div>
            <label><span>{P.msgLabel} <small className={left < 20 ? 'low' : ''}>{left}</small></span>
              <textarea ref={box} rows={3} value={card.msg} maxLength={MAX_MSG} placeholder={P.hint} onChange={(e) => set({ msg: e.target.value })} />
            </label>
            {hasLink(card.msg + ' ' + card.to + ' ' + card.from) && <p className="post-warn" role="status">{P.noLinks}</p>}
            <p className="post-sub">{P.ideas}</p>
            <div className="chip-row">
              {OCCASIONS.map((o) => <button key={o.id} type="button" aria-pressed={occ === o.id} className={`chip sm ${occ === o.id ? 'on' : ''}`} onClick={() => pickOcc(o.id)}><ArtIcon id={o.icon} size={20} /> {P.occ[o.id]}</button>)}
            </div>
            <div className="post-lines">
              {mine && mine !== card.msg && <button type="button" className="own" onClick={() => { sfx('pop'); set({ msg: mine }); }}>↺ {P.ownWords}: “{mine}”</button>}
              {PHRASES[occ].map((x) => <button key={x.en} type="button" aria-pressed={card.msg === x[lang]} className={card.msg === x[lang] ? 'on' : ''} onClick={() => useLine(x[lang])}>{x[lang]}</button>)}
            </div>
          </>
        )}
        {tab === 'paper' && <div className="post-grid">{PAPERS.map((p) => <button key={p.id} type="button" aria-label={P.papers[p.id]} aria-pressed={card.paper === p.id} className={card.paper === p.id ? 'on' : ''} onClick={() => { sfx('rustle'); set({ paper: p.id }); }}><CardArt card={{ ...newCard(), paper: p.id, msg: ' ', art: 'heart' }} /><small>{P.papers[p.id]}</small></button>)}</div>}
        {tab === 'picture' && <div className="post-grid">{PICTURES.map((id, i) => <button key={id} type="button" aria-label={P.pictureN(i + 1)} aria-pressed={card.art === id} className={card.art === id ? 'on' : ''} onClick={() => { sfx('pop'); set({ art: id }); }}><svg viewBox="-80 -88 160 176" aria-hidden="true"><PictureArt id={id} /></svg></button>)}</div>}
        {tab === 'sticker' && <><p className="post-sub">{P.stickerHow}</p><div className="post-grid six">{CARD_STICKERS.map((id, i) => <button key={id} type="button" aria-label={P.stickerN(i + 1)} onClick={() => add(id)}><ArtIcon id={id} size="100%" /></button>)}</div></>}
        {tab === 'stamp' && <><div className="post-grid">{STAMP_LIST.filter((d) => d.id === card.stamp || hasStamp(progress, d)).map((d) => d.id).map((id) => <button key={id} type="button" aria-label={stampName(stampById(id)!, lang)} aria-pressed={card.stamp === id} className={card.stamp === id ? 'on' : ''} onClick={() => { sfx('snap'); set({ stamp: id }); }}><svg viewBox="-34 -40 68 80" aria-hidden="true"><StampArt id={id} /></svg></button>)}</div><button type="button" className="link-btn" onClick={() => { sfx('tap'); navigate('/messages?tab=keep', true); }}>{P.albumTitle} ▸</button></>}
      </div>

      <div className="post-actions">
        <button type="button" className="btn btn-primary" onClick={finish}><ArtIcon id="heart" size={24} /> {P.send}</button>
        <div>
          <button type="button" className="btn btn-soft btn-small" disabled={busy} onClick={picture}>{P.savePicture}</button>
          <button type="button" className="btn btn-soft btn-small" onClick={() => { sfx('tap'); setAsk(true); }}>{P.startOver}</button>
        </div>
      </div>

      {createPortal(<>
      <ConfirmModal open={ask} title={P.startOverAsk} confirmLabel={P.startOver} cancelLabel={P.keep} onCancel={() => setAsk(false)} onConfirm={() => { sfx('rustle'); setCard(newCard()); setMine(''); setSel(null); setAsk(false); setTab('words'); }} />

      <Modal open={!!code} onClose={() => setCode(null)} labelledBy="post-send-title" className="post-send">
        <h2 id="post-send-title" className="modal-title">{P.ready}</h2>
        {code && <motion.div initial={{ scale: 0.7, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 13 }} className="post-send-env"><Envelope card={shown} step={0} /></motion.div>}
        <p className="post-sub">{P.readySub}</p>
        {typeof navigator.share === 'function' && <button type="button" className="btn btn-primary" onClick={share}>{P.share}</button>}
        <a className="btn post-wa" href={`https://wa.me/?text=${encodeURIComponent(`${words}\n${url}`)}`} target="_blank" rel="noopener noreferrer" onClick={() => { sfx('whoosh'); sent(); }}>WhatsApp</a>
        <div className="post-link"><input ref={link} readOnly value={url} aria-label={P.linkLabel} onFocus={(e) => e.currentTarget.select()} /><button type="button" className="btn btn-soft btn-small" onClick={copy}>{P.copy}</button></div>
        <button type="button" className="link-btn" onClick={() => { sfx('tap'); navigate(`${cardRoute(code!, lang)}&own=1`); }}>{P.peek} ▸</button>
        <p className="post-note">{P.privacy}</p>
        <div className="modal-actions"><button type="button" className="btn btn-soft" onClick={() => setCode(null)}>{t.common.done}</button></div>
      </Modal>
      </>, document.body)}
    </section>
  );
}
