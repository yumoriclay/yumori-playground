import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { Art, STAR_PATH } from '../../assets/art/art';
import { buzz } from '../../services/buzz';
import { H, W } from './scenes';
import { linksOf, type Constellation } from './constellations';

const K = 3.1, CX = W / 2, CY = 218;

/** The found stars float up into the night. Trace them with a finger to draw their picture. */
export default function SkyTrace({ c, from, onDone }: { c: Constellation; from: { x: number; y: number }[]; onDone: () => void }) {
  const { t, sfx } = useApp();
  const calm = !!useReducedMotion();
  const pts = c.pts.map(([x, y]) => ({ x: CX + x * K, y: CY + y * K }));
  const [ready, setReady] = useState(calm);
  const [n, setN] = useState(0); // stars joined so far
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const [auto, setAuto] = useState(false);
  const joined = useRef(0);
  const svg = useRef<SVGSVGElement>(null);
  const full = n === pts.length;

  useEffect(() => {
    sfx('whoosh');
    const id = window.setTimeout(() => setReady(true), calm ? 0 : 1300);
    return () => window.clearTimeout(id);
  }, [calm, sfx]);

  const join = () => {
    if (joined.current >= pts.length) return;
    joined.current += 1;
    sfx('twinkle', { pitch: 0.85 + (joined.current / pts.length) * 0.6 });
    buzz(10);
    setN(joined.current);
  };

  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    if (!full) return;
    sfx('tada');
    const id = window.setTimeout(() => done.current(), 2300);
    return () => window.clearTimeout(id);
  }, [full, sfx]);

  useEffect(() => {
    if (!auto || !ready || full) return;
    const id = window.setTimeout(join, 260);
    return () => window.clearTimeout(id);
  });

  const at = (e: RPE) => {
    const m = svg.current?.getScreenCTM();
    return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : null;
  };
  const touch = (e: RPE) => {
    if (!ready || full || auto || (e.type === 'pointermove' && e.pointerType !== 'mouse' && !e.buttons)) return;
    if (e.type === 'pointermove' && e.pointerType === 'mouse' && !e.buttons) return;
    const p = at(e);
    if (!p) return;
    setTip({ x: p.x, y: p.y });
    const next = pts[joined.current];
    if (next && Math.hypot(p.x - next.x, p.y - next.y) < 32) join();
  };

  const links = linksOf(c);
  const shown = full ? links : links.slice(0, Math.max(0, n - 1));
  return (
    <motion.div className="sky-trace" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} onPointerDown={touch} onPointerMove={touch} onPointerUp={() => setTip(null)} onPointerCancel={() => setTip(null)} role="img" aria-label={t.stars.sky.names[c.id]}>
        <defs>
          <linearGradient id="skt-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c2560" /><stop offset="0.65" stopColor="#5b4b9d" /><stop offset="1" stopColor="#a58bd3" /></linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#skt-bg)" />
        {Array.from({ length: 46 }, (_, i) => <circle key={i} className="skt-dust" style={{ animationDelay: `${-(i % 9) * 0.4}s` }} cx={(i * 83) % W} cy={(i * 131) % H} r={i % 4 ? 1 : 1.8} fill="#fff" />)}
        <path d="M0 440 C 80 410 150 445 230 425 C 290 412 330 425 360 418 V480 H0Z" fill="#43397a" />
        {full && <g transform={`translate(${CX} ${CY}) scale(${K * 0.86})`}><motion.g initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 0.6, scale: 1 }} transition={{ duration: 0.9 }}><Art id={c.art} /></motion.g></g>}
        {shown.map(([a, b], i) => <motion.line key={i} x1={pts[a].x} y1={pts[a].y} x2={pts[b].x} y2={pts[b].y} className="skt-line" initial={{ pathLength: calm ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25 }} />)}
        {tip && n > 0 && !full && <line x1={pts[n - 1].x} y1={pts[n - 1].y} x2={tip.x} y2={tip.y} className="skt-line ghost" />}
        {pts.map((p, i) => (
          <motion.g key={i} initial={calm ? { x: p.x, y: p.y } : { x: from[i]?.x ?? CX, y: from[i]?.y ?? CY, scale: 0.7 }} animate={{ x: p.x, y: p.y, scale: 1 }} transition={{ duration: 0.95, delay: calm ? 0 : i * 0.04, ease: [0.3, 0.1, 0.2, 1] }}>
            {ready && !full && i === n && <circle r={24} className="hint-ring" />}
            <g className={full ? 'skt-star full' : 'skt-star'} style={{ animationDelay: `${i * 0.06}s` }}>
              <circle r={17} fill="#fff3b0" fillOpacity={i < n ? 0.4 : 0.14} />
              <path d={STAR_PATH} transform={`scale(${i < n ? 0.46 : 0.36})`} fill={i < n ? '#ffd34d' : '#fff3c4'} stroke="#6b4a5a" strokeWidth={5} strokeLinejoin="round" />
            </g>
          </motion.g>
        ))}
      </svg>
      <p className="skt-say" role="status">{full ? t.stars.sky.made(t.stars.sky.names[c.id]) : t.stars.sky.trace}</p>
      {!full && <button className="btn btn-soft btn-small skt-auto" disabled={auto || !ready} onClick={() => { sfx('tap'); setTip(null); setAuto(true); }}>✨ {t.stars.sky.auto}</button>}
    </motion.div>
  );
}
