import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import GameHeader from '../../../components/GameHeader';
import { ArtIcon } from '../../../assets/art/art';
import { saveSvgPhoto } from '../../../services/photo';
import { todayKey } from '../../../services/progress';
import { guestById } from '../cafeWorld';
import type { Creation } from '../cafeSave';
import type { CafeStore } from '../useCafeStore';
import IngIcon from '../cook/IngIcon';
import CakeBench, { CREAMS } from '../lab/CakeBench';
import CreationView from '../lab/CreationView';
import type { CakeLook } from '../lab/CakeArt';
import PartyScene, { type Candle, type PartyPhase } from './PartyScene';
import { WISH_STAGE, coinsFor, granted, heartsFor, letterAt, type Made, type Wish } from './partyData';
import './party.css';

type Result = { met: boolean[]; hearts: number; coins: number; stars: number };
const DAY_STARS = 2;

const lookOf = (c: Creation): CakeLook => ({ sponge: c.sponge ?? '#f6d8a8', cream: c.cream ?? '#fffaf0', cells: c.creamCover ?? 1, swirls: c.swirls ?? 0, side: c.side, pipes: c.pipes, toppings: c.toppings ?? [] });
/** which cream it was (null: hardly any) */
const creamOf = (c: Creation) => ((c.creamCover ?? 0) < 0.3 ? null : Object.keys(CREAMS).find((k) => CREAMS[k].color === c.cream) ?? null);

/** Party orders: read the letter, bake the cake by hand, then light the candles at the party. */
export default function PartyOrder({ store, onBack }: { store: CafeStore; onBack: () => void }) {
  const { t, sfx, voice, awardStars } = useApp();
  const L = t.lab.party;
  const party = store.cafe.party;
  const [view, setView] = useState<'letter' | 'bake' | 'party'>(party.cake ? 'party' : 'letter');
  // the letter of this visit: stays the same while the party is being finished
  const [at, setAt] = useState(party.at);
  const letter = letterAt(at);
  const guest = guestById(letter.guest)!;
  const name = t.cafe2.guests[guest.id]?.name ?? guest.id;
  const [cake, setCake] = useState<Creation | undefined>(party.cake);
  const [phase, setPhase] = useState<PartyPhase>('place');
  const [candles, setCandles] = useState<Candle[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [shown, setShown] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const given = useRef(false);

  const wishText = (w: Wish) => {
    const ing = 'id' in w ? t.cafe2.ing[w.id] ?? w.id : '';
    switch (w.k) {
      case 'flavor': return L.wish.flavor(ing);
      case 'cream': return L.wish.cream(t.lab.creams[w.id] ?? ing);
      case 'top': return L.wish.top(w.n, ing);
      case 'pipe': return w.shape === undefined ? L.wish.pipe(w.n) : L.wish.pipeShape(w.n, L.shapes[w.shape]);
      case 'side': return L.wish.side;
      case 'kinds': return L.wish.kinds(w.n);
      case 'avoid': return L.wish.avoid(ing);
      case 'candles': return L.wish.candles(w.n);
    }
  };
  const WishIcon = ({ w, size = 26 }: { w: Wish; size?: number }) =>
    w.k === 'flavor' || w.k === 'top' || w.k === 'avoid' ? <IngIcon id={w.id} size={size} />
      : w.k === 'cream' ? <i className="pt-dab" style={{ background: CREAMS[w.id].color }} />
        : <span className="pt-emoji" aria-hidden>{w.k === 'candles' ? '🕯️' : w.k === 'pipe' ? '🍦' : w.k === 'side' ? '🎂' : '🌈'}</span>;

  // a short tune of our own while the lights are low, then the wish
  useEffect(() => {
    if (view !== 'party' || phase !== 'wish') return;
    const tune = [1, 1.25, 1.5, 1.25, 1.68, 1.5, 1.25, 1.12, 1];
    const ids = tune.map((p, i) => window.setTimeout(() => sfx('twinkle', { pitch: p }), 500 + i * 330));
    ids.push(window.setTimeout(() => setPhase('blow'), 500 + tune.length * 330 + 500));
    return () => ids.forEach(clearTimeout);
  }, [view, phase, sfx]);

  // the candles are out: the guest looks at every wish, one after the other
  useEffect(() => {
    if (phase !== 'cheer' || !cake || given.current) return;
    given.current = true;
    const made: Made = { cream: creamOf(cake), candles: candles.length, cake };
    const met = letter.wishes.map((w) => granted(w, made));
    const n = met.filter(Boolean).length;
    const hearts = heartsFor(n, met.length, cake.quality);
    const coins = coinsFor(n, met.length, hearts);
    const stars = party.starDay !== todayKey() && hearts >= 3 ? DAY_STARS : 0;
    store.finishParty({ at: Date.now(), letter: at, guest: letter.guest, hearts, met: n, all: met.length, candles: candles.length, cake }, coins, 8 + n * 4, stars ? todayKey() : undefined);
    if (stars) awardStars(stars);
    setResult({ met, hearts, coins, stars });
  }, [phase, cake, candles.length, letter, party.starDay, store, at, awardStars]);
  useEffect(() => {
    if (!result || shown > result.met.length) return;
    const id = window.setTimeout(() => {
      if (shown < result.met.length) sfx(result.met[shown] ? 'correct' : 'select', { pitch: 1 + shown * 0.06 });
      else { sfx('win'); voice(result.hearts >= 4 ? 'happy' : 'hello'); }
      setShown((s) => s + 1);
    }, shown === 0 ? 1700 : 560);
    return () => window.clearTimeout(id);
  }, [result, shown, sfx, voice]);

  // every new page starts at the top
  useEffect(() => { window.scrollTo(0, 0); }, [view, at]);

  const evenly = () => {
    const w = letter.wishes.find((x) => x.k === 'candles') as { n: number };
    sfx('place');
    setCandles(() => Array.from({ length: w.n }, (_, i) => {
      const a = (i / w.n) * Math.PI * 2 + Math.PI / 2, r = w.n === 1 ? 0 : 0.6;
      return { x: 180 + Math.cos(a) * 82 * r, y: 288.8 + Math.sin(a) * 36 * r, lit: false, life: 1 };
    }));
  };
  const lightAll = () => { sfx('flame'); setCandles((l) => l.map((c) => ({ ...c, lit: true }))); window.setTimeout(() => setPhase('wish'), 600); };
  const photo = async () => {
    if (!svg.current) return;
    sfx('confirm');
    const copy = svg.current.cloneNode(true) as SVGSVGElement;
    copy.querySelectorAll('.pt-conf').forEach((e, i) => { e.setAttribute('y', String(30 + ((i * 67) % 150))); e.setAttribute('opacity', '0.9'); });
    copy.querySelectorAll('.bench-svg').forEach((e) => { e.setAttribute('width', '300'); e.setAttribute('height', '210'); });
    await saveSvgPhoto(copy, { w: 360, h: 420, name: L.photoName(name), fallback: 'yumori-party' }).catch(() => undefined);
  };
  const again = () => {
    given.current = false;
    setAt(store.cafe.party.at); setCake(undefined); setCandles([]); setPhase('place'); setResult(null); setShown(0); setView('letter');
    sfx('open');
  };

  if (view === 'bake') {
    return (
      <div className="cook-overlay solo">
        <CakeBench mode="order" store={store} onCancel={() => { sfx('select'); setView('letter'); }}
          note={(stage) => {
            const now = letter.wishes.filter((w) => (stage === 'mix' || stage === 'mold' || stage === 'oven' ? false : WISH_STAGE[w.k] === stage || (w.k === 'avoid' && (stage === 'decorate' || stage === 'cream'))));
            return now.length ? <div className="pt-note" aria-label={L.wishes}>{now.map((w, i) => <span key={i}><WishIcon w={w} size={20} />{wishText(w)}</span>)}</div> : null;
          }}
          onFinish={(o) => { store.holdCake(o.creation); setCake(o.creation); sfx('bell'); setView('party'); }} />
      </div>
    );
  }

  if (view === 'party' && cake) {
    const done = !!result && shown > result.met.length;
    return (
      <div className="game-screen lab-home">
        <GameHeader title={L.title} onBack={onBack} />
        <div className="lab-body pt-body">
          <PartyScene letter={letter} look={lookOf(cake)} phase={phase} setPhase={setPhase} candles={candles} setCandles={setCandles} svgRef={svg} />
          {!result && <p className="pt-hint" aria-live="polite">{L.hints[phase]}</p>}
          {phase === 'place' && (
            <>
              <div className="pt-note center">{letter.wishes.filter((w) => w.k === 'candles').map((w) => <span key="c">🕯️ {candles.length} / {(w as { n: number }).n}</span>)}</div>
              <div className="bench-row wrap">
                <button className="btn btn-ghost sm" onClick={evenly}>🍄 {t.kitchen.help}</button>
                <button className="btn btn-primary" disabled={!candles.length} onClick={() => { sfx('confirm'); setPhase('light'); }}>{L.toLight} ▸</button>
              </div>
            </>
          )}
          {phase === 'light' && <div className="bench-row wrap"><button className="btn btn-ghost sm" disabled={candles.every((c) => c.lit)} onClick={lightAll}>🍄 {t.kitchen.help}</button></div>}
          {result && (
            <div className="card pt-result">
              <ul className="pt-wishes">
                {letter.wishes.map((w, i) => (
                  <li key={i} className={i < shown ? (result.met[i] ? 'yes' : 'no') : 'wait'}><WishIcon w={w} /><span>{wishText(w)}</span><b>{i < shown ? (result.met[i] ? '♥' : '♡') : '…'}</b></li>
                ))}
              </ul>
              {done && (
                <motion.div className="pt-end" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="pt-hearts" role="img" aria-label={`${result.hearts} / 5`}>{[0, 1, 2, 3, 4].map((i) => <span key={i} className={i < result.hearts ? 'on' : ''}>♥</span>)}</div>
                  <p>“{L.says[result.hearts >= 5 ? 'wow' : result.hearts >= 3 ? 'good' : 'kind']}”<small>{name}</small></p>
                  <p className="coin-text center">+{result.coins} ●{result.stars ? ` · +${result.stars} ★` : ''}</p>
                  <div className="bench-row wrap">
                    <button className="btn btn-soft" onClick={photo}>📷 {L.photo}</button>
                    <button className="btn btn-primary" onClick={again}>{L.next} ▸</button>
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="game-screen lab-home">
      <GameHeader title={L.title} onBack={onBack} />
      <div className="lab-body">
        <motion.div key={at} className="pt-letter" initial={{ opacity: 0, y: 26, rotate: -3 }} animate={{ opacity: 1, y: 0, rotate: -0.6 }} transition={{ type: 'spring', stiffness: 160, damping: 17 }}>
          <div className="pt-from"><ArtIcon id={guest.art} size={64} /><span><small>{L.from}</small><strong>{name}</strong></span></div>
          <p>{L.letters[letter.id]}</p>
          <small className="bench-label">{L.wishes}</small>
          <ul className="pt-wishes">{letter.wishes.map((w, i) => <li key={i}><WishIcon w={w} /><span>{wishText(w)}</span></li>)}</ul>
        </motion.div>
        <button className="btn btn-primary btn-big" onClick={() => { sfx('start'); setView('bake'); }}>🎂 {L.bake}</button>
        <button className="btn btn-ghost sm pt-skip" onClick={() => { sfx('flip'); store.nextLetter(); setAt(at + 1); }}>{L.other}</button>
        <p className="muted-text center small">{L.starNote(DAY_STARS)}</p>

        <h3 className="lab-h">{L.album(party.done)}</h3>
        {party.album.length === 0 ? <p className="muted-text center">{L.empty}</p> : (
          <div className="lab-gallery">
            {party.album.map((p) => (
              <div key={p.at} className="lab-card">
                <CreationView c={p.cake} />
                <strong>{t.cafe2.guests[p.guest]?.name ?? p.guest}</strong>
                <small className="pt-hearts sm" role="img" aria-label={`${p.hearts} / 5`}>{[0, 1, 2, 3, 4].map((i) => <span key={i} className={i < p.hearts ? 'on' : ''}>♥</span>)}</small>
                <small className="muted-text">{new Date(p.at).toLocaleDateString()}</small>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
