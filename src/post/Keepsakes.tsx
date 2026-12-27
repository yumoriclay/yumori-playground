import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import Modal, { ConfirmModal } from '../components/Modal';
import Yumori from '../components/Yumori';
import Celebration from '../components/Celebration';
import { Art, ArtIcon } from '../assets/art/art';
import { openSpecial } from '../components/SpecialLock';
import { StampArt } from './CardArt';
import { STAMP_GROUPS, STAMP_LIST, stampHow, stampName, type StampDef } from './stamps';
import { hasStamp } from './stampRules';
import { mailDay } from './mail';
import { JAR_SIZE, LATER_ROOM, MAX_LATER, MAX_NOTE, PER_DAY, WAITS, addLater, addNote, allJars, currentJar, dropLater, dropNote, inJar, isReady, monthOf, nextJar, readLater, todayCount, useNotes, type Later, type Note } from './notes';

const COLORS = ['#ffe27a', '#ffb7cf', '#c9b6f7', '#a9e6cc', '#a9d8fb'];
const PAPER = ['#fff7d6', '#ffe9f0', '#f1eaff', '#e6f8ef', '#e6f4ff'];
const STAR = 'M0 -15 C3 -15 5 -7 8 -6 C12 -5 17 -5 16 -1 C15 3 10 5 9 8 C9 12 11 16 8 17 C4 18 2 13 0 13 C-2 13 -4 18 -8 17 C-11 16 -9 12 -9 8 C-10 5 -15 3 -16 -1 C-17 -5 -12 -5 -8 -6 C-5 -7 -3 -15 0 -15Z';
const spot = (i: number) => { const row = Math.floor(i / 5); return { x: 47 + (i % 5) * 25 + (row % 2 ? 6 : 0), y: 198 - row * 38 - ((i * 7) % 5), r: (i * 47) % 70 - 35 }; };
const Star = ({ c }: { c: number }) => <><path d={STAR} fill={COLORS[c]} stroke="#6b4a5a" strokeWidth={3} strokeLinejoin="round" /><path d="M-7 -3 Q0 3 7 -3" stroke="#fff" strokeWidth={2.4} fill="none" opacity={0.75} strokeLinecap="round" /></>;

/** ribbon, lid and charm for January … December */
const MONTHS: [string, string, string][] = [
  ['#8fc4ee', '#d9edff', 'snowflake'], ['#ff7fa6', '#ffd6e2', 'heart'], ['#b79af0', '#e8dcff', 'flower'], ['#ff9dbd', '#ffe3ec', 'treeSakura'],
  ['#6fc9a0', '#d3f3e2', 'butterfly'], ['#f5b942', '#fff0b8', 'sun'], ['#ff9a76', '#ffdfd0', 'balloon'], ['#ef6b6b', '#ffd9d9', 'flagRedWhite'],
  ['#d98a5b', '#ffe2c9', 'mushroom'], ['#8d7bd6', '#ddd5fb', 'moon'], ['#5fb6b0', '#d2f1ee', 'teacup'], ['#e8567f', '#ffe9a8', 'star'],
];
function Jar({ notes, drop, small, month }: { notes: Note[]; drop?: string; small?: boolean; month: number }) {
  const [ribbon, lid, charm] = MONTHS[month % 12];
  return (
    <svg viewBox="0 0 200 236" width={small ? 62 : 176} aria-hidden="true" overflow="visible">
      <ellipse cx={100} cy={228} rx={70} ry={6} fill="#6b4a5a" opacity={0.12} />
      <path d="M44 38 H156 C184 58 186 80 184 120 V196 C184 216 172 224 156 224 H44 C28 224 16 216 16 196 V120 C14 80 16 58 44 38Z" fill="#eefaff" stroke="#6b4a5a" strokeWidth={small ? 7 : 4} />
      {notes.map((n, i) => { const p = spot(i); return <g key={n.id} transform={`translate(${p.x} ${p.y}) rotate(${p.r}) scale(1.26)`}><g className={drop === n.id ? 'jar-drop' : ''}><Star c={n.c} /></g></g>; })}
      <path d="M32 84 V170" stroke="#fff" strokeWidth={8} strokeLinecap="round" opacity={0.85} />
      <path d="M40 20 H160 V40 H40Z" fill={lid} stroke="#6b4a5a" strokeWidth={small ? 7 : 4} strokeLinejoin="round" />
      <path d="M50 40 C80 50 120 50 150 40" fill="none" stroke={ribbon} strokeWidth={6} strokeLinecap="round" />
      <g fill={lid} stroke="#6b4a5a" strokeWidth={small ? 5 : 3} strokeLinejoin="round"><path d="M100 48 L80 38 Q75 48 80 59 Z M100 48 L120 38 Q125 48 120 59 Z" /><circle cx={100} cy={48} r={5.5} fill={ribbon} /></g>
      <g transform="translate(152 74) rotate(9)"><path d="M-36 -22 L-14 -10" stroke={ribbon} strokeWidth={3} /><circle r={24} fill="#fff" stroke="#6b4a5a" strokeWidth={small ? 5 : 3} /><g transform="scale(.4)"><Art id={charm} /></g></g>
    </svg>
  );
}
const useFmt = () => { const { lang } = useApp(); return (t: number) => new Date(t).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
const dayStart = (d: number) => { const u = new Date(d * 86400000); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()).getTime(); };
const isIosBrowser = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !(navigator as Navigator & { standalone?: boolean }).standalone;

/** papers unfolded again; deleting asks once more on the spot */
function Papers({ notes }: { notes: Note[] }) {
  const { t, sfx } = useApp();
  const fmt = useFmt();
  const [ask, setAsk] = useState('');
  return (
    <ul className="jar-papers">
      {notes.map((n, i) => (
        <motion.li key={n.id} style={{ background: PAPER[n.c] }} initial={{ opacity: 0, scale: 0.6, rotate: -5 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: Math.min(i, 12) * 0.05 }}>
          <p>{n.text}</p>
          <div><small>{fmt(n.t)}</small>
            {ask === n.id ? <span><button type="button" className="link-btn" onClick={() => { sfx('remove'); dropNote(n.id); }}>{t.post.delete}</button><button type="button" className="link-btn" onClick={() => setAsk('')}>{t.post.keep}</button></span>
              : <button type="button" className="icon-btn sm ghost" aria-label={t.post.delete} onClick={() => { sfx('tap'); setAsk(n.id); }}>✕</button>}</div>
        </motion.li>
      ))}
    </ul>
  );
}

function StarJar() {
  const { t, lang, sfx, voice, update, claimReward, pushToast } = useApp();
  const P = t.post;
  const reduce = useReducedMotion();
  const all = useNotes();
  const jar = currentJar(all);
  const mine = inJar(all);
  const month = mine.length ? monthOf(mine[0].t) : monthOf();
  const jars = allJars(all);
  const nameOf = (m: number, nth = 1) => `${new Date(Math.floor(m / 12), m % 12, 1).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { month: 'long', year: 'numeric' })}${nth > 1 ? ` · ${nth}` : ''}`;
  const label = (j: number) => { const x = jars.find((k) => k.j === j); return x ? nameOf(x.month, x.nth) : P.jarTitle; };
  const nthNow = jars.find((k) => k.j === jar)?.nth ?? jars.filter((k) => k.month === month).length + 1;
  const full = mine.length >= JAR_SIZE;
  const left = PER_DAY - todayCount(all);
  const [words, setWords] = useState('');
  const [idea, setIdea] = useState(() => mailDay() % P.ideasGood.length);
  const [fold, setFold] = useState('');
  const [drop, setDrop] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const [party, setParty] = useState(false);
  const save = () => {
    const w = words.trim();
    if (!w || fold) return;
    sfx('rustle');
    const land = () => {
      setFold('');
      if (!addNote(w)) { pushToast({ kind: 'info', text: P.notSaved, art: 'heart' }); return; }
      setWords('');
      setDrop('last');
      sfx('sparkle');
      window.setTimeout(() => voice('happy'), 350);
      update((p) => ({ ...p, messages: { ...p.messages, notes: (p.messages.notes ?? 0) + 1 } }));
    };
    if (reduce) { land(); return; }
    setFold(w);
    window.setTimeout(land, 950);
  };
  const pour = () => {
    const j = jar;
    if (!nextJar()) { pushToast({ kind: 'info', text: P.notSaved, art: 'heart' }); return; }
    sfx('sparkle');
    setDrop('');
    setParty(true);
    setOpen(j);
    if (claimReward(`jar:${j}`, 5)) {
      update((p) => ({ ...p, messages: { ...p.messages, jars: (p.messages.jars ?? 0) + 1 } }));
      pushToast({ kind: 'info', text: P.jarGift, sub: P.jarGiftSub, art: 'star' });
    }
  };
  const olds = jars.filter((k) => k.j !== jar).reverse();
  const years = [...new Set(olds.map((k) => Math.floor(k.month / 12)))];
  const moved = !mine.length && olds[0] && olds[0].month < month ? olds[0] : null;
  return (
    <section className="card keep">
      <h2>{P.jarTitle}</h2>
      <p>{full ? P.jarFull : moved ? P.jarMoved(nameOf(moved.month, moved.nth)) : P.jarSub}</p>
      <div className="jar-stage">
        <button type="button" aria-label={P.jarRead} disabled={!mine.length || full} onClick={() => { sfx('open'); setDrop(''); setParty(false); setOpen(jar); }}><Jar month={month} notes={mine} drop={drop ? mine[mine.length - 1]?.id : undefined} /></button>
        {fold && <div className="jar-fold" aria-hidden="true"><span>{fold}</span><svg viewBox="-20 -20 40 40" width={54}><Star c={0} /></svg></div>}
      </div>
      <p className="jar-count"><span className="jar-tag" style={{ background: MONTHS[month % 12][1] }}>{nameOf(month, nthNow)}</span><b>{mine.length}</b> / {JAR_SIZE}{mine.length > 0 && !full && <small>{P.jarTap}</small>}</p>
      {full ? <button type="button" className="btn btn-primary" onClick={pour}>{P.jarOpen}</button> : left <= 0 ? <p className="keep-rest">{P.jarRest}</p> : (
        <>
          <label className="keep-field"><span>{P.ideasGood[idea]}</span><textarea rows={2} maxLength={MAX_NOTE} value={words} disabled={!!fold} placeholder={P.jarHint} onChange={(e) => setWords(e.target.value)} /></label>
          <div className="modal-actions"><button type="button" className="btn btn-soft" onClick={() => { sfx('tap'); setIdea((i) => (i + 1) % P.ideasGood.length); }}>{P.otherIdea}</button><button type="button" className="btn btn-primary" disabled={!words.trim() || !!fold} onClick={save}>{P.foldStar}</button></div>
        </>
      )}
      {years.map((y) => <div key={y} className="jar-year"><h3>{P.jarShelf(y)}</h3><div className="jar-shelf">{olds.filter((k) => Math.floor(k.month / 12) === y).map((k) => <button key={k.j} type="button" aria-label={`${nameOf(k.month, k.nth)}, ${P.starsN(k.notes.length)}`} onClick={() => { sfx('open'); setParty(false); setOpen(k.j); }}><Jar month={k.month} notes={k.notes} small /><b>{new Date(y, k.month % 12, 1).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { month: 'long' })}{k.nth > 1 && ` · ${k.nth}`}</b><small>{P.starsN(k.notes.length)}</small></button>)}</div></div>)}
      {createPortal(
        <Modal open={open !== null} onClose={() => setOpen(null)} labelledBy="jar-title">
          {open !== null && <>{party && <Celebration />}<h2 id="jar-title" className="modal-title">{label(open)}</h2>{party && <p className="modal-body">{P.jarAll}</p>}
            {inJar(all, open).length ? <Papers notes={inJar(all, open)} /> : <p>{P.jarEmpty}</p>}
            <div className="modal-actions"><button type="button" className="btn btn-primary" onClick={() => { sfx('tap'); setOpen(null); }}>{t.common.done}</button></div></>}
        </Modal>, document.body)}
    </section>
  );
}

function LaterLetters() {
  const { t, sfx, voice, update, pushToast } = useApp();
  const P = t.post;
  const fmt = useFmt();
  const all = useNotes();
  const list = [...all.later].sort((a, b) => Number(!!a.read) - Number(!!b.read) || a.open - b.open);
  const [write, setWrite] = useState(false);
  const [words, setWords] = useState('');
  const [days, setDays] = useState(30);
  const [show, setShow] = useState<Later | null>(null);
  const [del, setDel] = useState<Later | null>(null);
  const seal = () => {
    const w = words.trim();
    if (!w) return;
    if (!addLater(w, days)) { pushToast({ kind: 'info', text: P.notSaved, art: 'heart' }); return; }
    sfx('snap');
    setWords('');
    setWrite(false);
    pushToast({ kind: 'info', text: P.laterSealed, sub: P.laterOpens(fmt(dayStart(mailDay() + days))), art: 'letter' });
  };
  const open = (l: Later) => {
    if (!isReady(l)) { sfx('tap'); pushToast({ kind: 'info', text: P.laterNotYet, sub: P.laterOpens(fmt(dayStart(l.open))), art: 'moon' }); return; }
    sfx('open');
    setShow(l);
    if (!l.read && readLater(l.id)) {
      window.setTimeout(() => voice('love'), 400);
      update((p) => ({ ...p, messages: { ...p.messages, opened: (p.messages.opened ?? 0) + 1 } }));
    }
  };
  return (
    <section className="card keep">
      <h2>{P.laterTitle}</h2>
      <p>{P.laterSub}</p>
      {list.length > 0 && <ul className="later-list">{list.map((l) => {
        const ready = isReady(l);
        return <li key={l.id} className={ready && !l.read ? 'ready' : ''}>
          <button type="button" onClick={() => open(l)}>
            <svg viewBox="0 0 60 44" width={52} aria-hidden="true"><rect x={3} y={5} width={54} height={36} rx={6} fill={l.read ? '#fff' : '#e6dafd'} stroke="#6b4a5a" strokeWidth={3} /><path d={l.read ? 'M5 8 L30 22 L55 8' : 'M5 8 L30 27 L55 8'} fill="none" stroke="#6b4a5a" strokeWidth={3} strokeLinejoin="round" />{!l.read && <circle cx={30} cy={26} r={7} fill="#e8567f" stroke="#6b4a5a" strokeWidth={2.5} />}</svg>
            <span><b>{l.read ? P.laterRead : ready ? P.laterReady : P.laterLeft(l.open - mailDay())}</b><small>{P.laterFrom(fmt(l.t))}</small></span>
          </button>
          <button type="button" className="icon-btn sm ghost" aria-label={P.delete} onClick={() => { sfx('tap'); setDel(l); }}>✕</button>
        </li>;
      })}</ul>}
      {write ? (
        <>
          <label className="keep-field"><span>{P.laterDear}</span><textarea rows={6} maxLength={MAX_LATER} value={words} placeholder={P.laterHint} onChange={(e) => setWords(e.target.value)} /></label>
          <div className="later-days" role="group" aria-label={P.laterWhen}>{WAITS.map((d) => <button key={d} type="button" aria-pressed={days === d} className={`chip ${days === d ? 'on' : ''}`} onClick={() => { sfx('switch'); setDays(d); }}>{P.daysN(d)}</button>)}</div>
          <div className="modal-actions"><button type="button" className="btn btn-soft" onClick={() => { sfx('tap'); setWrite(false); }}>{P.laterPause}</button><button type="button" className="btn btn-primary" disabled={!words.trim()} onClick={seal}>{P.laterSeal}</button></div>
        </>
      ) : all.later.length >= LATER_ROOM ? <p className="keep-rest">{P.laterFull}</p> : <button type="button" className="btn btn-primary" onClick={() => { sfx('rustle'); setWrite(true); }}>{words ? P.laterGoOn : P.laterWrite}</button>}
      {createPortal(<>
        <Modal open={!!show} onClose={() => setShow(null)} labelledBy="later-title" className="mail-letter">
          {show && <><motion.div className="mail-paper" style={{ '--paper': '#f3eeff', '--pen': '#8a68cf' } as React.CSSProperties} initial={{ y: 70, scaleY: 0.35, opacity: 0 }} animate={{ y: 0, scaleY: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 170, damping: 19 }}>
            <span className="mail-face"><Yumori expression="love" size={66} alive={false} /></span>
            <h2 id="later-title">{P.laterPast}</h2><p className="mail-text later-text">{show.text}</p><p className="mail-sign">{fmt(show.t)}</p>
          </motion.div><p className="post-note">{P.laterProud}</p>
          <div className="modal-actions"><button type="button" className="btn btn-primary" onClick={() => { sfx('tap'); setShow(null); }}>{t.common.done}</button></div></>}
        </Modal>
        <ConfirmModal open={!!del} title={P.laterDelete} confirmLabel={P.delete} cancelLabel={P.keep} danger onCancel={() => setDel(null)} onConfirm={() => { sfx('remove'); if (del) dropLater(del.id); setDel(null); }} />
      </>, document.body)}
    </section>
  );
}

export const StampIcon = ({ id, size = 58 }: { id: string; size?: number }) => <svg viewBox="-34 -40 68 80" width={size} aria-hidden="true"><StampArt id={id} /></svg>;

function StampAlbum({ onUse }: { onUse: (id: string) => void }) {
  const { t, lang, progress, sfx } = useApp();
  const P = t.post;
  const own = useMemo(() => new Set(STAMP_LIST.filter((d) => hasStamp(progress, d)).map((d) => d.id)), [progress]);
  const [pick, setPick] = useState<StampDef | null>(null);
  return (
    <section className="card keep album">
      <h2>{P.albumTitle}</h2>
      <p>{P.albumSub(own.size, STAMP_LIST.length)}</p>
      {STAMP_GROUPS.map((g) => <div key={g}>
        <h3>{P.stampGroups[g]}</h3>
        <div className="stamp-row">{STAMP_LIST.filter((d) => d.group === g).map((d) => {
          const has = own.has(d.id);
          return <button key={d.id} type="button" aria-label={has ? stampName(d, lang) : `${P.stampLocked}: ${stampName(d, lang)}`} aria-pressed={pick?.id === d.id} className={`${has ? 'has' : 'no'} ${pick?.id === d.id ? 'on' : ''}`} onClick={() => {
            if (!has && d.pack) { openSpecial({ pack: d.pack, label: stampName(d, lang), art: <StampIcon id={d.id} size={84} /> }); return; }
            sfx(has ? 'pop' : 'tap');
            setPick(pick?.id === d.id ? null : d);
          }}><StampIcon id={d.id} /></button>;
        })}</div>
        {pick?.group === g && <div className="stamp-info" aria-live="polite"><span><b>{stampName(pick, lang)}</b>{!own.has(pick.id) && <small>{stampHow(pick, lang)}</small>}</span>{own.has(pick.id) && <button type="button" className="btn btn-primary btn-small" onClick={() => onUse(pick.id)}>{P.stampUse}</button>}</div>}
      </div>)}
    </section>
  );
}

export default function Keepsakes({ onStamp }: { onStamp: (id: string) => void }) {
  const { t } = useApp();
  return (
    <>
      <StarJar />
      <LaterLetters />
      <p className="keep-safe"><ArtIcon id="heart" size={22} /> <span>{t.post.onlyHere}{isIosBrowser() && ` ${t.post.onlyHereIos}`}</span></p>
      <StampAlbum onUse={onStamp} />
    </>
  );
}
