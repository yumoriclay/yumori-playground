import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import Modal from '../components/Modal';
import Yumori from '../components/Yumori';
import { ArtIcon } from '../assets/art/art';
import { SENDERS, letterOf, type Sender } from './letters';
import { newMail, unreadMail } from './mail';

const INK = { stroke: '#6b4a5a', strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
function BoxArt({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 130 140" width="112" aria-hidden="true" overflow="visible">
      <ellipse cx={64} cy={134} rx={34} ry={5} fill="#6b4a5a" opacity={0.12} />
      <path d="M57 88 H73 V132 H57Z" fill="#e6b98a" {...INK} />
      <path d="M14 90 V48 C14 26 28 18 42 18 H92 C110 18 118 32 118 48 V90Z" fill="#ffa9c5" {...INK} />
      <path d="M14 90 V48 C14 26 28 18 42 18 C58 18 70 28 70 48 V90Z" fill={n ? '#8a5a70' : '#ffd0df'} {...INK} />
      {n > 0 && <g className="mb-letters">{Array.from({ length: Math.min(3, n) }, (_, i) => <g key={i} transform={`translate(${24 + i * 5} ${50 - i * 8}) rotate(${-6 + i * 5})`}><rect width={36} height={26} rx={4} fill={['#fff', '#fff3d1', '#e9f6ff'][i]} {...INK} strokeWidth={3} /><path d="M2 3 L18 15 L34 3" fill="none" {...INK} strokeWidth={2.4} /></g>)}</g>}
      <g className={`mb-flag ${n ? 'up' : ''}`}><path d="M96 60 V32 H112 V46 H96" fill="#ffe27a" {...INK} /><circle cx={96} cy={60} r={4} fill="#fff" {...INK} strokeWidth={3} /></g>
      <path d="M44 74 C38 69 40 63 44 67 C48 63 50 69 44 74Z" fill="#ff6f9b" opacity={n ? 0 : 1} />
    </svg>
  );
}
export const SenderFace = ({ id, size = 44 }: { id: Sender; size?: number }) => (id === 'yumori' ? <Yumori expression="happy" size={size * 1.05} alive={false} /> : <ArtIcon id={id} size={size} />);

export default function Mailbox() {
  const { t, progress, sfx } = useApp();
  const P = t.post;
  const mail = progress.messages.mail ?? newMail();
  const unread = unreadMail(mail);
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <button type="button" className={`mailbox card ${unread.length ? 'full' : ''}`} disabled={!unread.length} onClick={() => { sfx('open'); setOpen(unread[0]); }}>
        <BoxArt n={unread.length} />
        <span><strong>{unread.length ? P.mailNew(unread.length) : P.mailEmpty}</strong><small>{unread.length ? P.mailFrom(SENDERS[letterOf(unread[0]).from].name) : P.mailTomorrow}</small>{unread.length > 0 && <b className="btn btn-primary btn-small">{P.mailOpen}</b>}</span>
      </button>
      <LetterModal n={open} onClose={() => setOpen(null)} next={unread.filter((x) => x !== open)[0]} onNext={setOpen} />
    </>
  );
}

/** a friend's letter; answering it brings one more line back */
export function LetterModal({ n, onClose, next, onNext }: { n: number | null; onClose: () => void; next?: number; onNext?: (n: number) => void }) {
  const { t, lang, progress, update, sfx, voice, claimReward, pushToast } = useApp();
  const P = t.post;
  if (n === null) return createPortal(<Modal open={false}>{null}</Modal>, document.body);
  const l = letterOf(n);
  const who = SENDERS[l.from];
  const answer = progress.messages.mail?.read[n] ?? 0;
  const mark = (v: number) => update((p) => { const m = p.messages.mail ?? newMail(); return m.read[n] !== undefined && !v ? p : { ...p, messages: { ...p.messages, mail: { ...m, read: { ...m.read, [n]: v } } } }; });
  const reply = (v: 1 | 2) => {
    sfx('sparkle');
    if (l.from === 'yumori') window.setTimeout(() => voice('happy'), 250);
    mark(v);
    // a small thank-you with every sixth letter answered in order
    if (n % 6 === 5 && claimReward(`mail:${n}`, 2)) pushToast({ kind: 'info', text: P.mailGift(who.name), sub: P.mailGiftSub, art: 'star' });
  };
  const leave = (then?: () => void) => { mark(0); sfx('tap'); onClose(); then?.(); };
  return createPortal(
    <Modal open onClose={() => leave()} labelledBy="mail-title" className="mail-letter">
      <motion.div key={n} className="mail-paper" style={{ '--paper': who.paper, '--pen': who.ink } as React.CSSProperties} initial={{ y: 70, scaleY: 0.35, opacity: 0 }} animate={{ y: 0, scaleY: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 170, damping: 19 }}>
        <span className="mail-face"><SenderFace id={l.from} size={64} /></span>
        <h2 id="mail-title">{P.letterFrom(who.name)}</h2>
        <p className="mail-text">{l.text[lang]}</p>
        <span className="mail-art"><ArtIcon id={l.art} size={48} /></span>
        <p className="mail-sign">— {who.name}</p>
      </motion.div>
      <div aria-live="polite" className="mail-answers">
        {answer ? (
          <><motion.p className="mail-me" initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>{l.replies[answer - 1]?.[lang]}</motion.p>
            <motion.p className="mail-them" initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.45 }}><SenderFace id={l.from} size={26} /> <span>{l.back[answer - 1]?.[lang]}</span></motion.p></>
        ) : <><small>{P.answer}</small>{l.replies.map((r, i) => <button key={r.en} type="button" className="btn btn-soft" onClick={() => reply((i + 1) as 1 | 2)}>{r[lang]}</button>)}</>}
      </div>
      <div className="modal-actions">
        <button type="button" className="btn btn-soft" onClick={() => leave()}>{t.common.done}</button>
        {next !== undefined && onNext && <button type="button" className="btn btn-primary" onClick={() => { mark(0); sfx('rustle'); onNext(next); }}>{P.nextLetter}</button>}
      </div>
    </Modal>, document.body);
}
