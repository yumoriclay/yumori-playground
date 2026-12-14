import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import type { CafeRecipe } from '../cafeRecipes';
import type { Creation } from '../cafeSave';
import { useChef } from '../CafeScene';
import type { CafeStore } from '../useCafeStore';
import { BenchHead, ResultPanel, Tray, cheerFor, clamp, evaluateDish, reduce, sceneXY, weighQuality, type BenchOutcome } from './benchKit';
import { RiceSvg, RiceView } from './riceArt';
import { dishName } from './CreationView';
import type { RiceLook } from './looks';

/* ───────────── the onigiri station ───────────── */
type Stage = 'rice' | 'filling' | 'shape' | 'grill' | 'wrap' | 'garnish' | 'result';
const STAGES: Stage[] = ['rice', 'filling', 'shape', 'grill', 'wrap', 'garnish'];
const FILLINGS = ['salmon', 'mushroom', 'cheese', 'redBean', 'egg'];
const SQUEEZES = 3;
const RING_PERIOD = 1.6;
const ZONE = [0.6, 0.8];

export default function RiceBench({ mode, recipe, store, onFinish, onCancel }: {
  mode: 'order' | 'free';
  recipe?: CafeRecipe;
  store: CafeStore;
  onFinish: (o: BenchOutcome) => void;
  onCancel?: () => void;
}) {
  const { t, sfx } = useApp();
  const L = t.lab;
  const R = L.rice;
  const chef = useChef();
  const stageRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>('rice');
  const [note, setNote] = useState('');
  /* rice */
  const [wet, setWet] = useState(false);
  const [sticky, setSticky] = useState(false);
  const [scoops, setScoops] = useState(0);
  /* filling */
  const [fill, setFill] = useState<{ id: string; x: number; y: number }[]>([]);
  /* shape */
  const [ring, setRing] = useState(1.5);
  const ringT = useRef(0);
  const [hits, setHits] = useState<number[]>([]);
  const [squash, setSquash] = useState(0);
  /* grill */
  const [grill, setGrill] = useState<'choose' | 'a' | 'b' | 'brush' | 'fresh'>('choose');
  const [heat, setHeat] = useState(0);
  const [grillHits, setGrillHits] = useState<number[]>([]);
  const [sauce, setSauce] = useState(0);
  /* wrap & garnish */
  const [nori, setNori] = useState(false);
  const swipe = useRef<{ x: number } | null>(null);
  const [sesame, setSesame] = useState(0);
  const shakeG = useRef<{ x: number; dir: number; travel: number } | null>(null);
  const lastSfx = useRef(0);
  const [outcome, setOutcome] = useState<BenchOutcome | null>(null);

  const say = useCallback((a: Parameters<typeof chef.say>[0], line: string, ms = 1800) => chef.say(a, ms, line), [chef]);
  const go = (s: Stage) => { setNote(''); setStage(s); };

  const shape = hits.reduce((a, b) => a + b, 0) / SQUEEZES;
  const grilled = grill === 'fresh' || grill === 'choose' ? 0 : clamp(heat / 0.75 * 0.5 + grillHits.length * 0.25, 0, 1);
  const look: RiceLook = { shape, filling: fill[0]?.id ?? null, grilled, sauce, nori, sesame };

  /* ── rice ── */
  const scoop = () => {
    if (!wet && !sticky) { setSticky(true); setNote(R.sticky); say('oops', R.sticky, 1600); }
    setScoops((n) => n + 1);
    sfx('drop', { pitch: 0.8 + Math.random() * 0.2 });
    if (scoops + 1 > 3) setNote(R.big);
  };
  const riceScore = () => clamp((sticky ? 0.75 : 1) - Math.abs(scoops - 3) * 0.15, 0.4);

  /* ── filling ── */
  const addFill = (id: string, at: { x: number; y: number } | null) => {
    const p = at ?? { x: 150 + (Math.random() - 0.5) * 14, y: 116 + (Math.random() - 0.5) * 10 };
    setFill((f) => {
      const rest = f.filter((x) => x.id !== id);
      return [...(rest.length >= 2 ? rest.slice(1) : rest), { id, x: Math.round(clamp(p.x, 100, 200)), y: Math.round(clamp(p.y, 70, 150)) }];
    });
    sfx('place');
    if (!fill.length) say('look', L.yumori.taste, 1400);
  };
  const fillScore = () => (fill.length ? clamp(1 - fill.reduce((a, f) => a + Math.hypot(f.x - 150, f.y - 116), 0) / fill.length / 60, 0.4) : 0.5);

  /* ── shape: squeeze when the ring meets the line ── */
  useEffect(() => {
    if (stage !== 'shape' || hits.length >= SQUEEZES) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      ringT.current = (ringT.current + (now - last) / 1000) % RING_PERIOD;
      last = now;
      setRing(1.5 - (ringT.current / RING_PERIOD) * 0.9);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [stage, hits.length]);
  const squeeze = () => {
    if (hits.length >= SQUEEZES) return;
    const acc = clamp(1 - Math.abs(ring - 1) * 3.2, 0.2);
    setHits((h) => [...h, acc]);
    setSquash((s) => s + 1);
    sfx(acc > 0.8 ? 'perfect' : 'boing', { pitch: 0.9 + hits.length * 0.1 });
    if (acc > 0.8) say('cheer', L.result.quality.perfect, 900);
    ringT.current = 0;
    if (hits.length + 1 >= SQUEEZES) window.setTimeout(() => { sfx('correct'); go('grill'); }, 700);
  };

  /* ── grill: flip each side in the golden zone ── */
  useEffect(() => {
    if (grill !== 'a' && grill !== 'b') return;
    let raf = 0;
    let last = performance.now();
    let tick = 0;
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      tick += dt;
      if (tick > 0.5) { tick = 0; sfx('sizzle', { pitch: 0.9 + Math.random() * 0.2 }); }
      setHeat((h) => Math.min(1.05, h + dt * 0.28));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [grill, sfx]);
  useEffect(() => {
    if ((grill === 'a' || grill === 'b') && heat >= 1.05) flip();
  }, [heat]); // eslint-disable-line react-hooks/exhaustive-deps
  const flip = () => {
    const acc = heat >= 1 ? 0.3 : heat >= ZONE[0] && heat <= ZONE[1] ? 1 : clamp(1 - Math.min(Math.abs(heat - ZONE[0]), Math.abs(heat - ZONE[1])) * 3, 0.3);
    setGrillHits((g) => [...g, acc]);
    if (heat >= 1) say('oops', L.yumori.burnt, 1600);
    sfx(acc >= 0.9 ? 'correct' : 'select');
    setHeat(0);
    if (grill === 'a') { setGrill('b'); setNote(R.sideB); }
    else { setGrill('brush'); setNote(''); say('cook', R.brush, 1600); }
  };
  const grillScore = () => (grill === 'fresh' ? 1 : grillHits.length ? grillHits.reduce((a, b) => a + b, 0) / grillHits.length * 0.85 + Math.min(1, sauce) * 0.15 : 1);

  /* ── pointer on the board ── */
  const down = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    const p = sceneXY(e, stageRef.current);
    if (stage === 'wrap') swipe.current = { x: p.x };
    if (stage === 'garnish') shakeG.current = { x: p.x, dir: 0, travel: 0 };
  };
  const move = (e: React.PointerEvent) => {
    if (!e.buttons) return;
    const p = sceneXY(e, stageRef.current);
    const now = performance.now();
    if (stage === 'grill' && grill === 'brush' && sauce < 1 && Math.abs(p.x - 150) < 70 && p.y > 50 && p.y < 160) {
      setSauce((s) => Math.min(1, s + 0.025));
      if (now - lastSfx.current > 250) { lastSfx.current = now; sfx('rustle', { pitch: 1.2 }); }
    }
    if (stage === 'wrap' && swipe.current && !nori && Math.abs(p.x - swipe.current.x) > 110) wrap();
    if (stage === 'garnish' && shakeG.current) {
      const g = shakeG.current;
      const dx = p.x - g.x;
      g.x = p.x;
      g.travel += Math.abs(dx);
      const dir = Math.sign(dx);
      if (dir && dir !== g.dir && g.travel > 10) { g.dir = dir; g.travel = 0; addSesame(); }
      else if (dir && !g.dir) g.dir = dir;
    }
  };
  const wrap = () => {
    if (nori) return;
    setNori(true);
    sfx('rustle');
    window.setTimeout(() => sfx('correct'), 200);
  };
  const addSesame = () => {
    if (sesame >= 40) return;
    setSesame((s) => Math.min(40, s + 4));
    const now = performance.now();
    if (now - lastSfx.current > 160) { lastSfx.current = now; sfx('rustle', { pitch: 1.6 }); }
  };

  /* ── result ── */
  const finish = () => {
    const fills = fill.map((f) => f.id);
    const tasteIngs = [...fills, ...(nori ? ['nori'] : [])];
    const ev = evaluateDish(store, 'japanese', tasteIngs, recipe, mode);
    const wrapS = nori ? 1 : 0.8;
    const q = weighQuality([[0.14, riceScore()], [0.14, fillScore()], [0.24, shape || 0.3], [0.14, grillScore()], [0.12, wrapS], [0.22, ev.h.score]], ev.matchesOrder);
    const creation: Creation = {
      id: `c${Date.now().toString(36)}`,
      kind: 'japanese',
      special: ev.special?.id,
      flavors: ev.flavors.length ? ev.flavors : fills,
      ings: [...new Set(['rice', ...tasteIngs])],
      quality: q,
      at: Date.now(),
      recipe: recipe?.id,
      rice: { ...look, shape: Math.round(shape * 100) / 100, grilled: Math.round(grilled * 100) / 100, sauce: Math.round(sauce * 100) / 100 },
    };
    const o: BenchOutcome = { quality: q, creation, key: ev.key, special: ev.special?.id, newDiscovery: ev.isNew, newSpecial: ev.isNew && !!ev.special, harmony: ev.h, matchesOrder: ev.matchesOrder, bonus: ev.bonus, unlocks: ev.unlocks };
    setOutcome(o);
    go('result');
    sfx('tada');
    cheerFor(o, say, sfx, L.yumori);
  };

  const inZone = heat >= ZONE[0] && heat <= ZONE[1];
  return (
    <div className="bench" role="dialog" aria-label={L.riceStages[stage]}>
      <BenchHead stages={STAGES} current={stage} labels={L.riceStages} chef={chef} />
      {stage !== 'result' && (
        <div className={`bench-stage rice-stage stage-${stage} ${(grill === 'a' || grill === 'b') && stage === 'grill' ? 'hot' : ''}`} ref={stageRef} onPointerDown={down} onPointerMove={move} onPointerUp={() => { swipe.current = null; shakeG.current = null; }}>
          <motion.div
            className="rice-wrap"
            key={squash}
            animate={squash && !reduce ? { scaleY: [1, 0.82, 1.06, 1], scaleX: [1, 1.12, 0.96, 1] } : {}}
            transition={{ duration: 0.4 }}
          >
            <RiceSvg
              look={stage === 'filling' ? { ...look, filling: null } : look}
              scoops={scoops}
              ring={stage === 'shape' && hits.length < SQUEEZES ? ring : null}
              fillAt={stage === 'filling' ? fill : undefined}
            />
          </motion.div>
          {stage === 'filling' && fill.map((f, i) => <span key={f.id} className="rice-fill-tag" style={{ left: `${(f.x / 300) * 100}%`, top: `${(f.y / 210) * 100 - (i ? 22 : 12)}%` }}>{L.fillings[f.id]}</span>)}
          {stage === 'grill' && (grill === 'a' || grill === 'b') && !reduce && <span className="bench-steam" aria-hidden><i /><i /><i /></span>}
        </div>
      )}

      <div className="bench-controls bench-enter" key={stage}>
        {stage === 'rice' && (
          <>
            <p className="cook-hint">{R.wet}</p>
            <div className="bench-row">
              <button className={`btn ${wet ? '' : 'btn-primary'}`} disabled={wet || scoops > 0} onClick={() => { setWet(true); sfx('pour', { pitch: 1.2 }); setNote(R.wetDone); }}>💧 {R.wetBtn}</button>
              <button className="btn grow" disabled={scoops >= 5} onClick={scoop}>🍚 {R.scoop}</button>
            </div>
            <small className="muted-text center">{R.scoops(scoops)}</small>
            <button className="btn btn-primary" disabled={scoops < 2} onClick={() => { sfx('confirm'); go('filling'); }}>{R.next} ▸</button>
          </>
        )}

        {stage === 'filling' && (
          <>
            <p className="cook-hint">{R.filling}</p>
            <Tray items={FILLINGS} onDrop={addFill} target={stageRef} label={L.riceStages.filling} labelOf={(id) => L.fillings[id] ?? id} mark={(id) => fill.some((f) => f.id === id) && <b className="bench-check">✓</b>} />
            <button className="btn btn-primary" disabled={!fill.length} onClick={() => { sfx('confirm'); go('shape'); }}>{R.next} ▸</button>
          </>
        )}

        {stage === 'shape' && (
          <>
            <p className="cook-hint">{R.shape}</p>
            <div className="cook-progress"><span style={{ width: `${(hits.length / SQUEEZES) * 100}%` }} /></div>
            <button className={`btn btn-primary btn-big ${Math.abs(ring - 1) < 0.1 ? 'glowing' : ''}`} disabled={hits.length >= SQUEEZES} onClick={squeeze}>✊ {R.squeeze}</button>
          </>
        )}

        {stage === 'grill' && (
          <>
            <p className="cook-hint">{grill === 'brush' ? R.brush : grill === 'choose' ? R.grill : grill === 'a' ? R.grill : R.sideB}</p>
            {grill === 'choose' && (
              <div className="bench-row">
                <button className="btn grow" onClick={() => { setGrill('a'); sfx('start'); }}>🔥 {R.grillBtn}</button>
                <button className="btn grow" onClick={() => { setGrill('fresh'); sfx('select'); go('wrap'); }}>🍙 {R.fresh}</button>
              </div>
            )}
            {(grill === 'a' || grill === 'b') && (
              <>
                <div className="bench-bakebar"><span className="zone" style={{ left: `${(ZONE[0] / 1.05) * 100}%`, width: `${((ZONE[1] - ZONE[0]) / 1.05) * 100}%` }} /><i style={{ left: `${clamp(heat / 1.05) * 100}%` }} /></div>
                <button className={`btn btn-primary ${inZone ? 'glowing' : ''}`} onClick={flip}>{grill === 'a' ? `🔄 ${R.flip}` : R.takeOff}</button>
              </>
            )}
            {grill === 'brush' && (
              <>
                <div className="cook-progress"><span style={{ width: `${sauce * 100}%` }} /></div>
                <div className="bench-row">
                  <button className="btn btn-ghost" disabled={sauce >= 1} onClick={() => { setSauce((s) => Math.min(1, s + 0.2)); sfx('rustle', { pitch: 1.2 }); }}>🖌️ +</button>
                  <button className="btn btn-primary" onClick={() => { sfx('confirm'); go('wrap'); }}>{R.next} ▸</button>
                </div>
              </>
            )}
          </>
        )}

        {stage === 'wrap' && (
          <>
            <p className="cook-hint">{R.wrap}</p>
            <div className="bench-row">
              <button className="btn grow" disabled={nori} onClick={wrap}>🟩 {R.wrapBtn}</button>
              <button className="btn btn-primary" onClick={() => { sfx('confirm'); go('garnish'); }}>{R.next} ▸</button>
            </div>
          </>
        )}

        {stage === 'garnish' && (
          <>
            <p className="cook-hint">{R.garnish}</p>
            <div className="bench-row">
              <button className="btn btn-ghost" onClick={addSesame}>🌰 +</button>
              <button className="btn btn-primary" onClick={finish}>{R.finish} ✨</button>
            </div>
          </>
        )}

        {stage === 'result' && outcome && (
          <ResultPanel
            view={<RiceView look={outcome.creation.rice!} className="big" />}
            name={dishName(t, outcome.creation)}
            outcome={outcome}
            scores={[['rice', riceScore()], ['shape', shape], ['grill', grillScore()], ['wrap', nori ? 1 : 0.8], ['harmony', outcome.harmony.score]]}
            mode={mode}
            store={store}
            onFinish={onFinish}
          />
        )}
        {note && <p className="c2-note" role="status">{note}</p>}
        {onCancel && stage !== 'result' && <button className="cook-cancel" onClick={onCancel}>{L.cancel}</button>}
      </div>
    </div>
  );
}
