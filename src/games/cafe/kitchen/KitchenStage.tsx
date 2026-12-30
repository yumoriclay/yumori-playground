import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../../context/AppContext';
import { makeScene, spritesOf, type KStep } from './index';
import type { Pt, Scene } from './scene';
import { getSprite, loadSprites } from './sprites';
import { H, W, clamp } from './draw';
import './kitchen.css';

/** One cooking gesture on its canvas: painting, touch, the ghost finger, live tips. */
export default function KitchenStage({ step, upgrades, onDone, intro = true, compact }: {
  step: KStep;
  upgrades: string[];
  onDone: (score: number) => void;
  intro?: boolean;
  compact?: boolean;
}) {
  const { t, sfx } = useApp();
  const K = t.kitchen;
  const cv = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [tip, setTip] = useState('');
  const [can, setCan] = useState(false);
  const [card, setCard] = useState(intro);
  const cardRef = useRef(intro);
  const done = useRef(onDone);
  done.current = onDone;
  const helped = useRef(false);
  const scene = useMemo<Scene>(() => {
    loadSprites(spritesOf(step));
    const words: Record<string, string> = {};
    Object.entries(t.cafe2.ing).forEach(([k, v]) => { words[`ing:${k}`] = v as string; });
    Object.entries(K.tops).forEach(([k, v]) => { words[`top:${k}`] = v; });
    return makeScene(step, { sfx, img: getSprite, words, upgrades });
    // a scene lives exactly as long as its step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  const hideCard = () => { if (cardRef.current) { cardRef.current = false; setCard(false); } };

  useEffect(() => {
    if (!intro) return;
    const id = window.setTimeout(hideCard, 1500);
    return () => window.clearTimeout(id);
  }, [intro]);

  useEffect(() => {
    const c = cv.current!;
    const g = c.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = c.clientWidth || W;
    c.width = Math.round(w * dpr);
    c.height = Math.round((w * dpr * H) / W);
    const k = c.width / W;
    let raf = 0, last = performance.now(), told = false, tipNow = '', canNow = false, idle = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (!cardRef.current) { scene.t += dt; scene.update(dt); }
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, W, H);
      g.lineCap = 'butt'; g.lineJoin = 'round';
      scene.draw(g);
      idle = scene.p ? 0 : idle + dt;
      // the ghost finger shows the gesture until it has been tried
      if (!cardRef.current && !scene.done && (!scene.touched || idle > 4)) {
        const f = scene.guide(scene.t);
        if (f) {
          g.save(); g.globalAlpha = 0.9; g.translate(f.x, f.y);
          g.beginPath(); g.arc(0, 0, 15 + Math.sin(scene.t * 6) * 2, 0, 7); g.fillStyle = 'rgba(255,127,165,.35)'; g.fill();
          g.beginPath(); g.moveTo(-6, 0); g.bezierCurveTo(-6, -11, 6, -11, 6, 0); g.lineTo(7, 17); g.bezierCurveTo(24, 16, 22, 34, 17, 44); g.lineTo(-9, 44); g.bezierCurveTo(-13, 34, -21, 28, -15, 21); g.lineTo(-6, 26); g.closePath();
          g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#6b4a5a'; g.lineWidth = 2.4; g.stroke(); g.restore();
        }
      }
      if (bar.current) bar.current.style.width = `${clamp(scene.progress) * 100}%`;
      if (scene.tip !== tipNow) { tipNow = scene.tip; setTip(tipNow); }
      if (scene.canFinish !== canNow) { canNow = scene.canFinish; setCan(canNow); }
      if (scene.done && !told) { told = true; done.current(helped.current ? Math.min(0.84, scene.score) : scene.score); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [scene]);

  const at = useRef(0);
  const pt = (e: React.PointerEvent): Pt => {
    const r = cv.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
    const now = e.timeStamp, dt = Math.max(0.006, (now - at.current) / 1000), q = scene.p;
    at.current = now;
    return { x, y, vx: q ? q.vx * 0.5 + ((x - q.x) / dt) * 0.5 : 0, vy: q ? q.vy * 0.5 + ((y - q.y) / dt) * 0.5 : 0 };
  };
  const id = useRef<number | null>(null);
  const end = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId) return;
    id.current = null;
    if (!scene.done) scene.up();
    scene.p = null;
  };
  const help = (pointer: boolean) => { if (scene.done) return; hideCard(); if (pointer) helped.current = true; scene.touched = true; scene.assist(); };
  const [verb, how] = K.steps[step.say ?? step.k] ?? K.steps[step.k];

  return (
    <div className={`kt ${compact ? 'compact' : ''}`}>
      <div className="kt-stage">
        <canvas
          ref={cv}
          className="kt-canvas"
          tabIndex={0}
          role="application"
          aria-label={`${verb}. ${how}`}
          onPointerDown={(e) => {
            hideCard();
            if (id.current !== null || scene.done) return;
            id.current = e.pointerId;
            try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
            const p = pt(e); p.vx = p.vy = 0;
            scene.p = p; scene.touched = true; scene.down(p);
          }}
          onPointerMove={(e) => { if (id.current !== e.pointerId || !scene.p || scene.done) return; const p = pt(e); scene.p = p; scene.move(p); }}
          onPointerUp={end}
          onPointerCancel={end}
          onLostPointerCapture={end}
          onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); help(false); } }}
        />
        {card && (
          <div className="kt-card" aria-hidden>
            <strong>{verb}!</strong>
            <span>{how}</span>
          </div>
        )}
      </div>
      <div className="kt-bar" aria-hidden><span ref={bar} /></div>
      <p className="kt-tip" aria-live="polite">{(tip && K.tips[tip]) || how}</p>
      <div className="kt-row">
        <button className="btn btn-ghost sm" onClick={(e) => help(e.detail > 0)}>🍄 {K.help}</button>
        {can && <button className="btn btn-primary" onClick={() => { if (!scene.done) scene.finish(); }}>{K.finish[scene.finishLabel] ?? K.finish.done} ✓</button>}
      </div>
    </div>
  );
}
