import { useEffect, useRef, type RefObject } from 'react';

/**
 * Yumori as a fashion model. Clothes hang on springs, so they lag behind every
 * step, flare out in a turn and settle again. Nothing here redraws React.
 */
type Mode = 'rot' | 'skew' | 'flare' | 'flap' | 'trail';
/** where a piece is fastened, how it moves, how loosely, and whether it stands up from there or hangs down */
interface Hang { x: number; y: number; mode: Mode; loose: number; up?: boolean }
const h = (x: number, y: number, mode: Mode, loose: number, up = false): Hang => ({ x, y, mode, loose, up });
const HANG: Record<string, Hang> = {
  bow: h(146, 44, 'rot', 1, true), flowerCrown: h(100, 40, 'rot', 0.3, true), beret: h(100, 30, 'rot', 0.5, true), strawberryHat: h(100, 32, 'rot', 0.8, true), partyHat: h(128, 28, 'rot', 1.1, true),
  catEars: h(100, 54, 'skew', 0.5, true), sakuraPin: h(55, 72, 'rot', 1.2), starClip: h(152, 62, 'rot', 1.4), chefHat: h(100, 22, 'skew', 0.9, true), crown: h(100, 20, 'rot', 0.45, true), wizardHat: h(102, 28, 'skew', 1, true),
  royalTiara: h(100, 28, 'rot', 0.35, true), bunnyEars: h(100, 44, 'skew', 1.5, true), snowHat: h(100, 40, 'skew', 0.4, true),
  roundGlasses: h(100, 140, 'rot', 0.18), heartGlasses: h(100, 140, 'rot', 0.18),
  bowtie: h(100, 182, 'rot', 0.7), scarf: h(100, 174, 'skew', 0.8), bellCollar: h(100, 172, 'rot', 0.8), flowerLei: h(100, 172, 'skew', 0.7), cozyScarf: h(100, 172, 'skew', 0.8),
  tutu: h(100, 182, 'flare', 0.7), apron: h(100, 170, 'flare', 0.45), leafSkirt: h(100, 182, 'flare', 0.8), starBelt: h(100, 184, 'rot', 0.25), clayApron: h(100, 168, 'flare', 0.4),
  teddyHand: h(34, 152, 'rot', 1), balloon: h(38, 162, 'rot', 1.5, true), cape: h(100, 118, 'flare', 0.9), starCape: h(100, 118, 'flare', 0.9), wings: h(100, 150, 'flap', 1), butterflyFriend: h(176, 92, 'trail', 1),
};
const HAND = h(168, 158, 'rot', 0.9, true);
const ARMFUL = new Set(['tulipHand', 'lollipop', 'starWand', 'lanternHand', 'sakuraBranch', 'flagHand']);
const FALLS = new Set(['bow', 'flowerCrown', 'beret', 'strawberryHat', 'partyHat', 'catEars', 'chefHat', 'crown', 'wizardHat', 'royalTiara', 'bunnyEars', 'snowHat']);

interface Piece { a: number; av: number; f: number; fv: number; in: number; iv: number; phase: number }
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Model {
  /** walking and standing place, set from outside */
  base = { x: 0, y: 0, scale: 1 };
  held = false;
  spinning = false;
  t = 0;
  private x = 0; private vx = 0; private pull = 0;
  private z = 0; private vz = 0; private sq = 0; private sqv = 0;
  private lean = 0; private leanGoal = 0;
  private turn = 0; private turnV = 0; private turnT = 0; private turnDur = 1; private turns = 0; private edge = 0;
  private onEdge: ((i: number, of: number) => void) | null = null; private onEnd: (() => void) | null = null;
  private wasX = 0;
  private pieces = new Map<string, Piece>();
  private root: HTMLElement; private calm: boolean;
  constructor(root: HTMLElement, calm: boolean) { this.root = root; this.calm = calm; }

  drag(dx: number) { this.held = true; this.pull = clamp(dx, -95, 95); }
  release(speed: number, onEnd?: () => void) {
    this.held = false; this.pull = 0;
    this.vx += clamp(speed, -900, 900) * 0.4;
    if (Math.abs(speed) > 520 && !this.spinning) { this.spin(Math.abs(speed) > 1300 ? 3 : 2, undefined, onEnd); return true; }
    return false;
  }
  jump(v = 260) { if (this.z <= 0) this.vz = this.calm ? 40 : v; }
  tilt(deg: number) { this.leanGoal = this.calm ? deg * 0.4 : deg; }
  squash(v = -5) { this.sqv += this.calm ? v * 0.2 : v; }
  /** clothes are changed at the moments Yumori is seen exactly from the side */
  spin(turns: number, onEdge?: (i: number, of: number) => void, onEnd?: () => void) {
    if (this.calm) { onEdge?.(0, 1); onEnd?.(); return; }
    this.turns = turns; this.turnT = 0; this.turnDur = 0.34 + turns * 0.3; this.edge = 0; this.spinning = true;
    this.onEdge = onEdge ?? null; this.onEnd = onEnd ?? null;
    this.jump(150);
  }

  step(dt: number) {
    this.t += dt;
    // side to side
    if (this.held) { const to = this.pull; this.vx = (to - this.x) * 16; this.x += this.vx * dt; }
    else { this.vx += (-150 * this.x - 13 * this.vx) * dt; this.x += this.vx * dt; }
    if (this.z > 0 || this.vz > 0) {
      this.vz -= 950 * dt; this.z += this.vz * dt;
      if (this.z <= 0) { this.z = 0; this.sqv -= Math.min(7, Math.abs(this.vz) / 45); this.vz = 0; }
    }
    this.sqv += (-190 * this.sq - 14 * this.sqv) * dt; this.sq += this.sqv * dt;
    this.lean += (this.leanGoal - this.lean) * Math.min(1, dt * 11);
    if (this.spinning) {
      this.turnT = Math.min(this.turnDur, this.turnT + dt);
      const k = this.turnT / this.turnDur, e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
      const now = e * this.turns * Math.PI * 2;
      this.turnV = (now - this.turn) / Math.max(dt, 0.001); this.turn = now;
      while (this.edge < this.turns * 2 && now >= Math.PI / 2 + this.edge * Math.PI) { this.onEdge?.(this.edge, this.turns * 2); this.edge += 1; }
      if (k >= 1) { this.spinning = false; this.turn = 0; const f = this.onEnd; this.onEnd = null; this.onEdge = null; f?.(); }
    } else this.turnV *= Math.max(0, 1 - dt * 9);

    const soft = this.calm ? 0.2 : 1;
    const px = this.x + this.base.x;
    const speed = clamp((px - this.wasX) / Math.max(dt, 0.001), -700, 700); this.wasX = px;
    const cos = Math.cos(this.turn), wide = this.spinning ? Math.sign(cos || 1) * Math.max(0.06, Math.abs(cos)) : 1;
    const q = clamp(this.sq, -0.3, 0.3);
    this.root.style.transform = `translate(${px.toFixed(2)}px, ${(this.base.y - this.z).toFixed(2)}px) rotate(${(this.lean + clamp(speed * 0.018, -12, 12) * soft).toFixed(2)}deg) scale(${(this.base.scale * wide * (1 - q * 0.6)).toFixed(3)}, ${(this.base.scale * (1 + q)).toFixed(3)})`;

    // clothes
    const whirl = clamp(Math.abs(this.turnV) / 13, 0, 1.3);
    const fall = clamp(-this.vz / 420, -0.5, 0.6);
    const seen = new Set<string>();
    this.root.querySelectorAll<SVGGElement>('[data-sway]').forEach((n) => {
      const id = n.dataset.sway!;
      seen.add(id);
      let p = this.pieces.get(id);
      if (!p) { p = { a: 0, av: 0, f: 0, fv: 0, in: this.t < 0.1 || this.calm ? 0 : 1, iv: 0, phase: this.pieces.size * 1.7 }; this.pieces.set(id, p); }
      const c = HANG[id] ?? (ARMFUL.has(id) ? HAND : null);
      // arriving: hats drop from above, the rest pops into place
      p.iv += (-230 * p.in - 15 * p.iv) * dt; p.in += p.iv * dt;
      const big = Math.abs(p.in) > 0.004;
      const enter = big ? (FALLS.has(id) ? `translate(0 ${(-Math.abs(p.in) * 70).toFixed(1)}) ` : `translate(${c?.x ?? 100} ${c?.y ?? 150}) scale(${clamp(1 - p.in * 0.85, 0.1, 1.4).toFixed(3)}) translate(${-(c?.x ?? 100)} ${-(c?.y ?? 150)}) `) : '';
      if (!c) { n.setAttribute('transform', enter); return; }
      const wind = Math.sin(this.t * 1.5 + p.phase) * 1.6 * c.loose;
      const goal = (speed * 0.055 + (this.held ? this.x * 0.05 : 0)) * c.loose * soft + wind * soft;
      p.av += (-120 * (p.a - goal) - 7.5 * p.av) * dt; p.a = clamp(p.a + p.av * dt, -38, 38);
      p.fv += (-130 * (p.f - (whirl + fall) * soft) - 9 * p.fv) * dt; p.f = clamp(p.f + p.fv * dt, -0.5, 1.5);
      const a = p.a, f = p.f * c.loose;
      let m = '';
      if (c.mode === 'rot') m = `rotate(${(c.up ? -a : a).toFixed(2)} ${c.x} ${c.y})` + (c.up && Math.abs(f) > 0.02 ? ` translate(0 ${(-f * 4).toFixed(1)})` : '');
      else if (c.mode === 'trail') m = `translate(${(-a * 1.5).toFixed(1)} ${(Math.sin(this.t * 2.6) * 5 - f * 14).toFixed(1)}) rotate(${(a * 0.6).toFixed(1)} ${c.x} ${c.y})`;
      else if (c.mode === 'flap') { const w = 1 + (Math.sin(this.t * 3.2) * 0.07 + Math.sin(this.t * 15) * Math.min(0.16, Math.abs(f) * 0.2 + Math.abs(a) * 0.006)) * soft; m = `translate(${c.x} ${c.y}) rotate(${(a * 0.3).toFixed(1)}) scale(${w.toFixed(3)} ${(1 + (1 - w) * 0.4).toFixed(3)}) translate(${-c.x} ${-c.y})`; }
      else {
        const sk = c.up ? a : -a, wideF = c.mode === 'flare' ? 1 + f * 0.42 + Math.sin(this.t * 2 + p.phase) * 0.012 : 1, tall = c.mode === 'flare' ? 1 - f * 0.2 : 1;
        m = `translate(${c.x} ${c.y}) skewX(${sk.toFixed(2)}) scale(${wideF.toFixed(3)} ${tall.toFixed(3)}) translate(${-c.x} ${-c.y})`;
      }
      n.setAttribute('transform', enter + m);
    });
    for (const id of this.pieces.keys()) if (!seen.has(id)) this.pieces.delete(id);
  }
}

/** runs a model on an element for as long as it is on screen */
export function useModel(ref: RefObject<HTMLElement | null>, calm: boolean, frame?: (m: Model, dt: number) => void) {
  const model = useRef<Model | null>(null);
  const cb = useRef(frame);
  useEffect(() => { cb.current = frame; });
  useEffect(() => {
    if (!ref.current) return;
    const m = new Model(ref.current, calm);
    model.current = m;
    let raf = 0, prev = performance.now();
    const loop = (now: number) => {
      const dt = clamp((now - prev) / 1000, 0.001, 0.034);
      prev = now;
      cb.current?.(m, dt);
      m.step(dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); model.current = null; };
  }, [ref, calm]);
  return model;
}

/** little stars thrown out around Yumori */
export function sparkle(box: HTMLElement | null, n: number, colors = ['#ffd34d', '#ff9fbd', '#b59ce8', '#8fdcc0']) {
  if (!box) return;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.className = 'ds-spark'; s.textContent = i % 3 ? '✦' : '♥'; s.style.color = colors[i % colors.length];
    box.appendChild(s);
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, r = 80 + Math.random() * 60;
    const an = s.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r}px), calc(-50% + ${Math.sin(a) * r}px)) scale(1.2) rotate(120deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(calc(-50% + ${Math.cos(a) * r * 1.15}px), calc(-50% + ${Math.sin(a) * r * 1.1 + 22}px)) scale(.3)`, opacity: 0 }], { duration: 750 + Math.random() * 400, easing: 'ease-out' });
    an.onfinish = () => s.remove();
    an.oncancel = () => s.remove();
  }
}
