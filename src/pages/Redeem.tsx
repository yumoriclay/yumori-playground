import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { ArtIcon } from '../assets/art/art';
import Yumori from '../components/Yumori';
import Celebration from '../components/Celebration';
import { IconStar } from '../components/Icons';
import { getQuery, navigate } from '../hooks/useHashRoute';
import { formatCode, looksComplete, lookupCode } from '../services/codes';
import { codePacks, grantPack, packById } from '../data/specials';
import { SpecialItemArt } from '../components/SpecialItemArt';

type Result = { kind: 'ok' | 'already'; pack: string } | { kind: 'used' | 'invalid' | 'wait' | 'noCrypto' };

const MAX_TRIES = 5;
const LOCK_MS = 30_000;

export default function Redeem() {
  const { t, progress, update, claimReward, sfx, voice } = useApp();
  const [code, setCode] = useState(() => formatCode(getQuery('code') ?? ''));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [party, setParty] = useState(0);
  const fails = useRef<number[]>([]);
  const [lockLeft, setLockLeft] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  // a code link opened while this page is already showing
  useEffect(() => {
    const sync = () => {
      const q = getQuery('code');
      if (q) {
        setCode(formatCode(q));
        setResult(null);
      }
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  useEffect(() => {
    if (!lockLeft) return;
    const id = window.setTimeout(() => setLockLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [lockLeft]);

  const submit = async () => {
    if (busy || !looksComplete(code)) return;
    if (lockLeft > 0) return setResult({ kind: 'wait' });
    if (!window.crypto?.subtle) return setResult({ kind: 'noCrypto' });
    setBusy(true);
    sfx('tap');
    try {
      const found = await lookupCode(code);
      if (!found) {
        const now = Date.now();
        fails.current = [...fails.current.filter((x) => now - x < LOCK_MS), now];
        if (fails.current.length >= MAX_TRIES) {
          fails.current = [];
          setLockLeft(LOCK_MS / 1000);
        }
        sfx('wrong');
        setResult({ kind: 'invalid' });
        return;
      }
      if (progress.extras.codes[found.fp]) {
        sfx('wrong');
        setResult({ kind: 'used' });
        return;
      }
      const had = !!progress.extras.packs[found.pack];
      update((p) => grantPack({ ...p, extras: { ...p.extras, codes: { ...p.extras.codes, [found.fp]: Date.now() } } }, found.pack));
      if (!had) claimReward(`pack:${found.pack}`, packById(found.pack)?.stars ?? 0);
      sfx(had ? 'pop' : 'unlock');
      if (!had) {
        voice('excited');
        setParty((n) => n + 1);
      }
      setResult({ kind: had ? 'already' : 'ok', pack: found.pack });
      setCode('');
    } catch {
      setResult({ kind: 'noCrypto' });
    } finally {
      setBusy(false);
    }
  };

  const msg = (r: Result) => {
    switch (r.kind) {
      case 'ok': return t.special.okBody(t.special.packs[r.pack].name);
      case 'already': return t.special.already;
      case 'used': return t.special.used;
      case 'invalid': return t.special.invalid;
      case 'wait': return t.special.tooMany(lockLeft);
      case 'noCrypto': return t.special.noCrypto;
    }
  };
  const won = result && (result.kind === 'ok' || result.kind === 'already') ? packById(result.pack) : null;

  return (
    <div className="page redeem">
      <header className="page-head">
        <ArtIcon id="secretCard" size={64} />
        <div>
          <h1>{t.special.title}</h1>
          <p>{t.special.subtitle}</p>
        </div>
      </header>

      <form
        className="card redeem-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <label htmlFor="secret-code" className="card-kicker">{t.special.inputLabel}</label>
        <input
          id="secret-code"
          ref={input}
          className="code-input"
          value={code}
          onChange={(e) => {
            setCode(formatCode(e.target.value));
            if (result && result.kind !== 'ok') setResult(null);
          }}
          placeholder={t.special.placeholder}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          maxLength={14}
          aria-describedby="code-msg"
        />
        <button className="btn btn-primary btn-big" type="submit" disabled={busy || !looksComplete(code) || lockLeft > 0}>
          {busy ? t.special.checking : lockLeft > 0 ? `${lockLeft}s` : t.special.redeem}
        </button>
        <AnimatePresence mode="wait">
          {result && !won && (
            <motion.p key={result.kind} id="code-msg" className={`code-msg ${result.kind}`} role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0, x: [0, -6, 6, -3, 0] }} exit={{ opacity: 0 }}>
              {msg(result)}
            </motion.p>
          )}
        </AnimatePresence>
        <p className="muted-text small">{t.special.privacy}</p>
      </form>

      <AnimatePresence>
        {won && result && (
          <motion.section key={result.kind + won.id} className="card redeem-win" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} role="status" id="code-msg">
            <motion.div className="pack-art" style={{ background: `radial-gradient(circle at 50% 40%, #fff, ${won.color})` }} initial={{ rotate: -12 }} animate={{ rotate: [0, -6, 6, 0] }} transition={{ duration: 0.8 }}>
              <ArtIcon id={won.art} size={86} />
            </motion.div>
            <h2 className="modal-title">{result.kind === 'ok' ? t.special.ok : t.special.packs[won.id].name}</h2>
            <p className="modal-body">{msg(result)}</p>
            {result.kind === 'ok' && won.stars > 0 && <p className="win-stars"><IconStar size={20} /> +{won.stars}</p>}
            <p className="card-kicker">{t.special.youGot}</p>
            <div className="pack-items">
              {won.items.map((k) => (
                <SpecialItemArt key={k} itemKey={k} withLabel />
              ))}
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={() => { setResult(null); input.current?.focus(); }}>{t.special.enterCode}</button>
              <button className="btn btn-primary" onClick={() => navigate('/play/dress')}>{t.special.tryIt} ▸</button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <section className="card">
        <h2 className="card-title">{t.special.packsTitle}</h2>
        <p className="muted-text">{t.special.packsHint}</p>
        <div className="pack-grid">
          {codePacks().map((k) => {
            const got = !!progress.extras.packs[k.id];
            return (
              <div key={k.id} className={`pack-cell ${got ? 'got' : 'locked'}`}>
                <span className="pack-art small" style={got ? { background: `radial-gradient(circle at 50% 40%, #fff, ${k.color})` } : undefined}>
                  {got ? <ArtIcon id={k.art} size={48} /> : <Yumori expression="curious" size={48} alive={false} />}
                </span>
                <b>{got ? t.special.packs[k.id].name : t.special.mystery}</b>
                <small>{got ? t.special.packs[k.id].desc : '?'}</small>
              </div>
            );
          })}
        </div>
      </section>
      {party > 0 && <Celebration key={party} />}
    </div>
  );
}
