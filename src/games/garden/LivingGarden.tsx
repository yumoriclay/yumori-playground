import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPE, type RefObject } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/Modal';
import { Art, ArtIcon } from '../../assets/art/art';
import { todayKey, type GardenItem, type SavedGarden, type SkyId } from '../../services/progress';
import GardenCanvas from './GardenCanvas';
import { GH, GW, SKIES } from './items';
import { FLOWER_TYPES } from './wishes';
import { FRIEND_AT, GUESTS, whoCanCome } from './guests';
import { GardenLife } from './life';

const SKY_ART: Record<SkyId, string> = { day: 'sun', sunset: 'cloud', night: 'moon' };
const GLOW: Record<string, [string, number]> = { stoneLantern: ['#ffe9a0', 46], paperLantern: ['#ffc9a0', 46], mushroomLav: ['#d9c4ff', 34], mushroom: ['#ffc2d6', 30], mushroomHouse: ['#ffe9a0', 54], lamp: ['#ffe9a0', 50], star: ['#fff6b0', 30], moon: ['#fff6d0', 60], starMoon: ['#fff6b0', 36] };
const MAX_GUESTS = 4;
const RAIN_MS = 13000;
const BOW_MS = 12000;

const GRASS = Array.from({ length: 46 }, (_, i) => ({ x: (i * 61 + 13) % GW, y: 316 + ((i * 37) % 158), h: 9 + (i % 4) * 2.4, c: ['#7fcfa3', '#93dab2', '#6fc497'][i % 3] })).sort((a, b) => a.y - b.y);

export default function LivingGarden({ garden, svgRef }: { garden: SavedGarden; svgRef: RefObject<SVGSVGElement | null> }) {
  const { t, sfx, progress, update, claimReward, pushToast } = useApp();
  const L = t.garden.life;
  const calm = !!useReducedMotion();
  const [sky, setSky] = useState<SkyId>(garden.sky);
  const [rain, setRain] = useState(false);
  const [bow, setBow] = useState(false);
  const [guests, setGuests] = useState<string[]>([]);
  const [poked, setPoked] = useState<Set<string>>(() => new Set());
  const [blooming, setBlooming] = useState(true);
  const [book, setBook] = useState(false);
  const life = useRef<GardenLife | null>(null);
  const timers = useRef<number[]>([]);
  const later = useCallback((f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); }, []);
  const wet = rain || bow;
  const seen = progress.garden.guests ?? {};

  const surprise = useRef<(it: GardenItem) => void>(() => undefined);
  surprise.current = () => {
    sfx('twinkle');
    if (claimReward(`gardenShake:${todayKey()}`, 1)) pushToast({ kind: 'stars', text: L.surprise, sub: t.common.starsEarned(1), art: 'treeRound' });
  };
  const sound = useRef(sfx);
  sound.current = sfx;
  useEffect(() => {
    const e = new GardenLife(svgRef.current!, garden.items, calm, {
      gone: (id) => setGuests((g) => g.filter((x) => x !== id)),
      surprise: (it) => surprise.current(it),
      sound: (n) => sound.current(n),
    });
    life.current = e;
    const id = window.setTimeout(() => setBlooming(false), 2700);
    const list = timers;
    return () => { e.stop(); life.current = null; window.clearTimeout(id); list.current.forEach(window.clearTimeout); };
  }, [garden, calm, svgRef]);
  useLayoutEffect(() => { life.current?.lights(); }, [sky]);
  useEffect(() => { if (life.current) life.current.raining = rain; }, [rain]);
  useLayoutEffect(() => { guests.forEach((g) => life.current?.arrive(g)); }, [guests]);

  /* who comes and goes */
  const can = useMemo(() => whoCanCome(garden.items, sky, wet), [garden.items, sky, wet]);
  const now = useRef({ can, guests, seen });
  now.current = { can, guests, seen };
  const welcome = useRef<(id: string) => void>(() => undefined);
  welcome.current = (id) => {
    const day = todayKey();
    const old = seen[id];
    setGuests((g) => (g.includes(id) ? g : [...g, id]));
    if (old?.day === day) return;
    const n = (old?.n ?? 0) + 1;
    update((p) => (p.garden.guests?.[id]?.day === day ? p : { ...p, garden: { ...p.garden, guests: { ...p.garden.guests, [id]: { n, day } } } }));
    const name = L.guests[id].name;
    if (n === 1 && claimReward(`gardenGuest:${id}`, 1)) { sfx('found'); pushToast({ kind: 'stars', text: L.newGuest(name), sub: t.common.starsEarned(1), art: id }); }
    if (n === FRIEND_AT) { sfx('unlock'); pushToast({ kind: 'info', text: L.friend(name), sub: L.gift, art: GUESTS.find((g) => g.id === id)!.gift }); }
  };
  useEffect(() => {
    const since: Record<string, number> = {};
    const rest: Record<string, number> = {};
    let clock = 0;
    let next = 2;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      clock += 0.5;
      const { can, guests, seen } = now.current;
      for (const g of guests) {
        since[g] ??= clock;
        if (!can.includes(g) || clock - since[g] > 45) { life.current?.leave(g); rest[g] = clock + 18; }
      }
      Object.keys(since).forEach((g) => { if (!guests.includes(g)) delete since[g]; });
      if (clock < next || guests.length >= MAX_GUESTS) return;
      const pool = can.filter((g) => !guests.includes(g) && (rest[g] ?? 0) <= clock);
      if (!pool.length) return;
      const fresh = pool.filter((g) => seen[g]?.day !== todayKey());
      const from = fresh.length ? fresh : pool;
      welcome.current(from[Math.floor(Math.random() * from.length)]);
      next = clock + (fresh.length ? 3 : 7);
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  /* touching */
  const at = (e: RPE<Element>) => {
    const m = svgRef.current?.getScreenCTM();
    return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : null;
  };
  const poke = (ids: string[]) => {
    setPoked((p) => new Set([...p, ...ids]));
    later(() => setPoked((p) => { const n = new Set(p); ids.forEach((i) => n.delete(i)); return n; }), 720);
  };
  const tapItem = (it: GardenItem) => {
    if (poked.has(it.uid)) return;
    poke([it.uid]);
    if (it.type === 'pond') { sfx('water'); life.current?.ripple(it.x, it.y, 40 * it.s); later(() => life.current?.ripple(it.x, it.y, 28 * it.s), 220); }
    else if (FLOWER_TYPES.has(it.type)) { sfx('grow'); life.current?.puff(it.x, it.y - 20 * it.s, 'star', ['#ffe27a', '#ffc2d6', '#fff'], 4, 40); }
    else if (['windChime', 'star', 'sparkle', 'moon'].includes(it.type)) sfx('twinkle');
    else sfx('pop');
  };
  const petGuest = (id: string) => { if (life.current?.pet(id)) sfx(id === 'frog' || id === 'bunny' ? 'boing' : id === 'duck' ? 'water' : 'giggle'); };

  /* weather */
  const changeSky = (s: SkyId) => { if (s === sky) return; sfx(s === 'night' ? 'twinkle' : 'switch'); setSky(s); if (s === 'night') setBow(false); };
  const makeRain = () => {
    if (rain) return;
    setRain(true); setBow(false);
    sfx('water');
    garden.items.filter((i) => FLOWER_TYPES.has(i.type)).forEach((f, k) => later(() => poke([f.uid]), 900 + k * 110));
    later(() => sfx('grow'), 1000);
    later(() => {
      if (claimReward(`gardenWater:${todayKey()}`, 1)) {
        update((p) => ({ ...p, garden: { ...p.garden, watered: (p.garden.watered ?? 0) + 1 } }));
        pushToast({ kind: 'stars', text: t.garden.wateredToast, sub: t.common.starsEarned(1), art: 'tulip' });
      }
    }, 1800);
    later(() => { setRain(false); setBow(true); sfx('sparkle'); }, RAIN_MS);
    later(() => setBow(false), RAIN_MS + BOW_MS);
  };

  const grass = useMemo(() => <g pointerEvents="none">{GRASS.map((g, i) => <path key={i} className="lv-grass" data-x={g.x} data-y={g.y} transform={`translate(${g.x} ${g.y})`} d={`M-5 0 Q-6 ${-g.h * 0.6} -8 ${-g.h * 0.8} Q-3 ${-g.h * 0.6} -2 0Z M-2 0 Q-1 ${-g.h * 0.8} 1 ${-g.h * 1.25} Q3 ${-g.h * 0.7} 2 0Z M2 0 Q4 ${-g.h * 0.6} 8 ${-g.h * 0.85} Q7 ${-g.h * 0.4} 5 0Z`} fill={g.c} />)}</g>, []);
  const skyLayer = (
    <g pointerEvents="none">
      {sky === 'night' && Array.from({ length: 18 }, (_, i) => <circle key={i} className="lv-star" cx={(i * 97 + 20) % GW} cy={14 + ((i * 53) % 220)} r={i % 3 ? 1.4 : 2.2} fill="#fff6d0" style={{ animationDelay: `${(i % 6) * 0.5}s` }} />)}
      {bow && sky !== 'night' && ['#ffb0c4', '#ffd6a0', '#fff0a8', '#b9ecd0', '#b9d8ff', '#d3c1fa'].map((c, i) => <path key={c} className="lv-bow" d={`M${30 + i * 9} 300 A ${150 - i * 9} ${150 - i * 9} 0 0 1 ${330 - i * 9} 300`} pathLength={1} fill="none" stroke={c} strokeWidth={9.5} style={{ ['--d' as string]: `${i * 0.12}s` }} />)}
    </g>
  );
  const front = (
    <>
      <g pointerEvents="none">
        {sky === 'night' && (
          <>
            <defs>{Object.entries(GLOW).map(([k, [c]]) => <radialGradient key={k} id={`lvg-${k}`}><stop offset="0" stopColor={c} stopOpacity={0.6} /><stop offset="0.5" stopColor={c} stopOpacity={0.26} /><stop offset="1" stopColor={c} stopOpacity={0} /></radialGradient>)}</defs>
            {garden.items.filter((i) => GLOW[i.type]).map((i) => <circle key={i.uid} className="lv-glow" cx={i.x} cy={i.y - 4} r={GLOW[i.type][1] * 1.3 * i.s} fill={`url(#lvg-${i.type})`} />)}
          </>
        )}
        {Array.from({ length: 10 }, (_, i) => <ellipse key={i} className="lv-ring" fill="none" stroke="#fff" strokeWidth={1.6} opacity={0} />)}
      </g>
      {guests.map((g) => (
        <g key={g} data-guest={g} className="lv-guest" transform="translate(-99 0)" role="button" aria-label={L.guests[g].name} onPointerDown={() => petGuest(g)}>
          <g><Art id={g} /></g>
          <circle r={30} fill="transparent" />
        </g>
      ))}
      <g pointerEvents="none">
        {sky === 'night' && Array.from({ length: 11 }, (_, i) => <g key={i} className="lv-fly"><circle r={7} fill="#fff6a8" opacity={0.35} /><circle r={2.4} fill="#fffbd0" /></g>)}
        {rain && <><rect width={GW} height={GH} fill="#6f8fc4" fillOpacity={0.16} className="lv-dim" />{Array.from({ length: 44 }, (_, i) => <line key={i} className="lv-drop" x1={(i * 41) % (GW + 40)} y1={-24} x2={((i * 41) % (GW + 40)) - 4} y2={-8} stroke="#e6f5ff" strokeWidth={2.2} strokeLinecap="round" style={{ animationDelay: `${-((i * 0.37) % 0.9).toFixed(2)}s`, animationDuration: `${0.75 + (i % 4) * 0.08}s` }} />)}</>}
        {Array.from({ length: 36 }, (_, i) => <path key={i} className="lv-bit" opacity={0} strokeLinecap="round" strokeLinejoin="round" />)}
      </g>
    </>
  );
  const missing = GUESTS.find((g) => !seen[g.id] && !can.includes(g.id));
  const met = GUESTS.filter((g) => seen[g.id]).length;

  return (
    <>
      <motion.div className="garden-frame big lv-frame" initial={{ scale: 0.85, opacity: 0, rotate: -2 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 180, damping: 16 }}>
        <GardenCanvas
          ref={svgRef} items={garden.items} sky={sky} weather={garden.weather} poked={poked} onItemTap={tapItem} animated className={blooming ? 'living blooming' : 'living'} idPrefix="view"
          onBgDown={(e) => { const p = at(e); if (p) life.current?.touch(p.x, p.y, true); }}
          onMove={(e) => { const p = at(e); if (p) life.current?.touch(p.x, p.y, e.buttons > 0); }}
          onUp={() => life.current?.lift()}
          skyLayer={skyLayer} ground={grass} front={front}
        />
      </motion.div>
      <div className="lv-bar">
        <div className="segmented" role="group" aria-label={L.skyLabel}>
          {SKIES.map((s) => <button key={s} className={sky === s ? 'on' : ''} aria-pressed={sky === s} onClick={() => changeSky(s)}><ArtIcon id={SKY_ART[s]} size={22} />{L.skies[s]}</button>)}
        </div>
        <button className={`lv-btn ${rain ? 'on' : ''}`} disabled={rain} onClick={makeRain}><ArtIcon id="stormCloud" size={26} />{rain ? L.raining : L.rain}</button>
        <button className="lv-btn" onClick={() => { sfx('open'); setBook(true); }}><ArtIcon id="memoryBook" size={26} />{met}/{GUESTS.length}<span className="sr-only">{L.book}</span></button>
      </div>
      <AnimatePresence mode="wait"><motion.p key={missing?.id ?? 'tip'} className="garden-tip" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{L.tip}{missing && <><br />{L.next(L.guests[missing.id].clue)}</>}</motion.p></AnimatePresence>
      <GuestBook open={book} onClose={() => setBook(false)} />
    </>
  );
}

export function GuestBook({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, progress } = useApp();
  const L = t.garden.life;
  const seen = progress.garden.guests ?? {};
  return (
    <Modal open={open} onClose={onClose} labelledBy="guest-title" className="guest-book">
      <h2 id="guest-title" className="modal-title">{L.book}</h2>
      <p className="modal-body">{L.met(GUESTS.filter((g) => seen[g.id]).length, GUESTS.length)}. {L.how}</p>
      <ul>
        {GUESTS.map((g) => {
          const s = seen[g.id];
          const pal = (s?.n ?? 0) >= FRIEND_AT;
          return (
            <li key={g.id} className={`${s ? 'met' : ''} ${pal ? 'pal' : ''}`}>
              <span className="gb-pic"><ArtIcon id={g.id} size={50} /></span>
              <span className="gb-text"><b>{s ? L.guests[g.id].name : '???'}{g.id === 'starDeer' && <em>{L.rare}</em>}</b><small>{L.guests[g.id].clue}</small>
                {s && <i aria-label={pal ? L.isFriend : L.visits(s.n)}>{[1, 2, 3].map((k) => <span key={k} className={k <= s.n ? 'on' : ''}>♥</span>)}{pal && <small>{L.isFriend}</small>}</i>}
              </span>
              <span className={`gb-gift ${pal ? 'own' : ''}`}><ArtIcon id={g.gift} size={30} /></span>
            </li>
          );
        })}
      </ul>
      <div className="modal-actions"><button className="btn btn-primary" onClick={onClose}>{t.common.close}</button></div>
    </Modal>
  );
}
