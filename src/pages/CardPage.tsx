import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import Yumori from '../components/Yumori';
import Celebration from '../components/Celebration';
import { getQuery, navigate } from '../hooks/useHashRoute';
import CardArt, { Envelope } from '../post/CardArt';
import { decodeCard, encodeCard, keepCard, loadBox, startCard } from '../post/card';
import { saveCardPicture } from '../post/saveCard';
import '../post/post.css';

const read = () => ({ code: getQuery('c') ?? '', own: getQuery('own') === '1', kept: getQuery('kept') === '1' });

/** what a friend sees: a sealed envelope that opens into the card */
export default function CardPage() {
  const [q, setQ] = useState(read);
  useEffect(() => {
    const on = () => window.location.hash.startsWith('#/card') && setQ(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return <CardView key={q.code} {...q} />;
}

function CardView({ code, own, kept }: ReturnType<typeof read>) {
  const { t, sfx, voice, pushToast } = useApp();
  const P = t.post;
  const reduce = useReducedMotion();
  const [card] = useState(() => decodeCard(code));
  /** 0 sealed … 3 letter rising, 4 the card in full */
  const [step, setStep] = useState(kept ? 4 : 0);
  const [busy, setBusy] = useState(false);
  const timers = useRef<number[]>([]);
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [step === 4]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!card) {
    return (
      <div className="page"><div className="empty-state post-lost">
        <Yumori expression="curious" size={130} />
        <h1>{P.lost}</h1><p>{P.lostSub}</p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>{P.enter}</button>
      </div></div>
    );
  }
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const done = () => {
    setStep(4);
    sfx('sparkle');
    later(() => voice('happy'), 350);
    // your own card, opened to look at it, is not "received"
    const clean = encodeCard(card);
    if (!own && !loadBox().sent.some((k) => k.code === clean)) keepCard('got', clean);
  };
  const open = () => {
    if (step) return;
    sfx('snap');
    if (reduce) { done(); return; }
    setStep(1);
    later(() => { setStep(2); sfx('open'); }, 520);
    later(() => { setStep(3); sfx('rustle'); }, 1050);
    later(done, 2150);
  };
  const picture = async () => {
    if (!svg.current || busy) return;
    setBusy(true);
    sfx('snap');
    try { await saveCardPicture(svg.current, card, { to: P.to, name: P.pictureName }); } catch { pushToast({ kind: 'info', text: P.saveFail, art: 'heart' }); }
    setBusy(false);
  };
  const back = own || kept;
  return (
    <div className="page post-open">
      <AnimatePresence mode="wait" initial={false}>
        {step < 4 ? (
          <motion.div key="env" className="post-arrive" exit={{ opacity: 0, transition: { duration: 0.18 } }}>
            <h1>{card.to ? P.arrivedFor(card.to) : P.arrived}</h1>
            <button type="button" className={`post-env-btn ${step ? '' : 'wait'}`} onClick={open} aria-label={P.openIt}><Envelope card={card} step={step} /></button>
            <p className="post-tap">{step ? '\u00a0' : P.openIt}</p>
            <div className="post-carrier"><Yumori expression={step ? 'sparkle' : 'happy'} size={110} wave={!step} /></div>
          </motion.div>
        ) : (
          <motion.div key="card" className="post-shown" initial={kept || reduce ? false : { scale: 0.62, y: 40, rotate: -3 }} animate={{ scale: 1, y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 190, damping: 17 }}>
            {!kept && <Celebration />}
            <h1 className="sr-only">{card.to ? P.arrivedFor(card.to) : P.arrived}</h1>
            <CardArt ref={svg} card={card} className="post-full" />
          </motion.div>
        )}
      </AnimatePresence>
      {step === 4 && (
        <div className="post-after">
          {back ? <button className="btn btn-primary" onClick={() => { sfx('tap'); navigate(own ? '/messages?tab=send' : '/messages?tab=box'); }}>{P.back}</button>
            : <button className="btn btn-primary" onClick={() => { sfx('tap'); startCard({ to: card.from }, true); navigate('/messages?tab=send'); }}>{card.from ? P.replyTo(card.from) : P.reply}</button>}
          <div><button className="btn btn-soft btn-small" disabled={busy} onClick={picture}>{P.savePicture}</button>{!back && <button className="btn btn-soft btn-small" onClick={() => { sfx('tap'); navigate('/'); }}>{P.enter}</button>}</div>
          {!own && <p className="post-note">{P.fromFriend}{!kept && ` ${P.keptHere}`}</p>}
        </div>
      )}
    </div>
  );
}
