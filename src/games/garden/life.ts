/**
 * The garden's little motion engine: grass and plants that bend with the
 * finger, falling leaves, ripples, fireflies and walking guests. It moves SVG
 * nodes directly, so React does not have to render on every frame.
 */
import type { GardenItem } from '../../services/progress';
import { GH, GW, SWAYS } from './items';
import { guestById, type Guest } from './guests';

export const TREES = new Set(['treeRound', 'treeSakura', 'pine', 'bush']);
const SHAPES = {
  leaf: 'M0 -5 Q5 0 0 6 Q-5 0 0 -5Z',
  heart: 'M0 5 C-9 -2 -5 -8 0 -3 C5 -8 9 -2 0 5Z',
  drop: 'M0 -4 Q4 1 0 4 Q-4 1 0 -4Z',
  star: 'M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2Z',
  z: 'M-3 -3 H3 L-3 3 H3',
  note: 'M-1 4 a3 2.4 0 1 1 -.1 -.1 V-6 L4 -4',
};
type Shape = keyof typeof SHAPES;
const LEAF: Record<string, string[]> = { treeRound: ['#8fdcb8', '#a9e6c3'], bush: ['#8fdcb8', '#bfefd8'], pine: ['#6fc4a0', '#8fdcb8'], treeSakura: ['#ffc2d6', '#ffe0ec', '#ff9fbd'] };

interface Bend { el: SVGElement; x: number; y: number; a: number; v: number; reach: number; grass: boolean; still: boolean }
interface Bit { el: SVGPathElement; t: number; life: number; x: number; y: number; vx: number; vy: number; g: number; r: number; s: number; on: boolean }
interface Walker {
  g: Guest; el: SVGGElement; inner: SVGGElement; x: number; y: number; tx: number; ty: number;
  mode: 'go' | 'stay' | 'leave'; act: 'look' | 'nibble' | 'sleep' | 'play'; until: number; ph: number; dir: number; react: number; puff: number; stops: number;
}
export interface LifeEvents { gone: (id: string) => void; surprise: (tree: GardenItem) => void; sound: (n: 'rustle' | 'boing' | 'water' | 'twinkle') => void }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export class GardenLife {
  private bends: Bend[] = [];
  private bits: Bit[] = [];
  private rings: { el: SVGEllipseElement; t: number; r: number }[] = [];
  private flies: { el: SVGElement; x: number; y: number; vx: number; vy: number; ph: number }[] = [];
  private walkers = new Map<string, Walker>();
  private raf = 0;
  private last = 0;
  private t = 0;
  private odd = false;
  private finger: { x: number; y: number; at: number; down: boolean } | null = null;
  private shake = new Map<string, number>();
  private quiet = 0;
  raining = false;

  constructor(private svg: SVGSVGElement, private items: GardenItem[], private calm: boolean, private ev: LifeEvents) {
    svg.querySelectorAll<SVGElement>('.lv-grass').forEach((el) => this.bends.push({ el, x: +el.dataset.x!, y: +el.dataset.y!, a: 0, v: 0, reach: 34, grass: true, still: false }));
    items.filter((i) => SWAYS.has(i.type)).forEach((i) => {
      const el = svg.querySelector<SVGElement>(`[data-uid="${CSS.escape(i.uid)}"] .g-poke`);
      if (el) this.bends.push({ el, x: i.x, y: i.y, a: 0, v: 0, reach: 34 + 26 * i.s, grass: false, still: true });
    });
    svg.querySelectorAll<SVGPathElement>('.lv-bit').forEach((el) => this.bits.push({ el, t: 0, life: 0, x: 0, y: 0, vx: 0, vy: 0, g: 0, r: 0, s: 1, on: false }));
    svg.querySelectorAll<SVGEllipseElement>('.lv-ring').forEach((el) => this.rings.push({ el, t: 9, r: 10 }));
    this.raf = requestAnimationFrame(this.frame);
  }
  stop() { cancelAnimationFrame(this.raf); this.walkers.clear(); }

  /** call after the fireflies were added to or removed from the picture */
  lights() { this.flies = [...this.svg.querySelectorAll<SVGElement>('.lv-fly')].map((el, i) => ({ el, x: (i * 83 + 40) % GW, y: 210 + ((i * 59) % 220), vx: 0, vy: 0, ph: i })); }

  puff(x: number, y: number, shape: Shape, colors: string[], n: number, up = 26) {
    if (this.calm) n = Math.min(n, 1);
    for (let k = 0; k < n; k++) {
      const b = this.bits.find((q) => !q.on);
      if (!b) return;
      const fall = shape === 'leaf';
      Object.assign(b, { on: true, t: 0, life: fall ? rnd(1.8, 2.8) : rnd(0.9, 1.4), x: x + rnd(-14, 14), y: y + rnd(-10, 10), vx: rnd(-22, 22), vy: fall ? rnd(5, 20) : -rnd(up * 0.7, up * 1.4), g: fall ? 26 : shape === 'drop' ? 90 : 4, r: rnd(-120, 120), s: rnd(0.8, 1.25) });
      b.el.setAttribute('d', SHAPES[shape]);
      const line = shape === 'z' || shape === 'note';
      b.el.setAttribute('fill', line ? 'none' : pick(colors));
      b.el.setAttribute('stroke', line ? pick(colors) : '#6b4a5a');
      b.el.setAttribute('stroke-width', line ? '2.2' : '0.7');
      if (line || shape === 'heart') b.r = rnd(-14, 14);
    }
  }
  ripple(x: number, y: number, r = 22) {
    const q = this.rings.reduce((a, b) => (b.t > a.t ? b : a));
    q.t = 0; q.r = r;
    q.el.setAttribute('cx', x.toFixed(1)); q.el.setAttribute('cy', y.toFixed(1));
  }

  touch(x: number, y: number, down: boolean) {
    const f = this.finger;
    const now = this.t;
    const dx = f && now - f.at < 0.3 ? x - f.x : 0;
    this.finger = { x, y, at: now, down };
    if (this.calm || !dx) return;
    const push = Math.max(-26, Math.min(26, dx)) * 5;
    for (const b of this.bends) {
      const d = Math.hypot(b.x - x, (b.y - (b.grass ? 6 : 24)) - y);
      if (d < b.reach) { b.v += push * (1 - d / b.reach) * (b.grass ? 1.5 : 0.6); b.still = false; }
    }
    if (!down) return;
    const tree = [...this.items].reverse().find((i) => TREES.has(i.type) && Math.abs(i.x - x) < 42 * i.s && Math.abs(i.y - y) < 48 * i.s);
    if (!tree) return;
    const had = this.shake.get(tree.uid) ?? 0;
    const has = had + Math.abs(dx);
    this.shake.set(tree.uid, has);
    if (Math.floor(has / 45) > Math.floor(had / 45)) {
      this.puff(tree.x, tree.y - 18 * tree.s, 'leaf', LEAF[tree.type], 3);
      if (now > this.quiet) { this.quiet = now + 0.45; this.ev.sound('rustle'); }
    }
    if (had < 420 && has >= 420) { this.puff(tree.x, tree.y - 20 * tree.s, 'star', ['#ffe27a', '#fff6b0'], 6, 50); this.ev.surprise(tree); }
  }
  lift() { if (this.finger) this.finger.down = false; }

  /* ---------------- guests ---------------- */
  arrive(id: string) {
    const el = this.svg.querySelector<SVGGElement>(`[data-guest="${id}"]`);
    if (!el || this.walkers.has(id)) return;
    const g = guestById(id);
    const left = Math.random() < 0.5;
    const w: Walker = { g, el, inner: el.firstElementChild as SVGGElement, x: left ? -30 : GW + 30, y: g.move === 'fly' ? rnd(60, 200) : rnd(330, 440), tx: 0, ty: 0, mode: 'go', act: 'look', until: 0, ph: rnd(0, 6), dir: 1, react: -1, puff: 0, stops: 0 };
    this.aim(w);
    if (this.calm) { w.x = w.tx; w.y = w.ty; }
    if (g.move === 'swim') { w.x = w.tx; w.y = w.ty; this.ripple(w.x, w.y + 8, 40); }
    this.walkers.set(id, w);
    this.draw(w, 0);
  }
  leave(id: string) {
    const w = this.walkers.get(id);
    if (!w || w.mode === 'leave') return;
    w.mode = 'leave';
    w.tx = w.x < GW / 2 ? -46 : GW + 46;
    if (w.g.move === 'fly') w.ty = Math.max(30, w.y - 90);
    if (this.calm || w.g.move === 'swim' || w.g.move === 'glide') { this.walkers.delete(id); this.ev.gone(id); }
  }
  pet(id: string) {
    const w = this.walkers.get(id);
    if (!w || w.react >= 0) return false;
    w.react = 0;
    if (w.act === 'sleep') w.act = 'look';
    this.puff(w.x, w.y - 26 * w.g.scale, 'heart', ['#ff8fb1', '#ffc2d6'], 4, 44);
    if (w.g.react === 'splash') { this.ripple(w.x, w.y + 10, 34); this.puff(w.x, w.y, 'drop', ['#bfe6ff', '#9fd3ff'], 6, 60); }
    return true;
  }
  private aim(w: Walker) {
    const mates = [...this.walkers.values()].filter((o) => o !== w && o.mode !== 'leave' && ['hop', 'walk'].includes(o.g.move));
    if (['hop', 'walk'].includes(w.g.move) && mates.length && Math.random() < 0.3) {
      const m = pick(mates); w.tx = m.x + (w.x < m.x ? -30 : 30); w.ty = m.y + 4; w.act = 'play';
    } else {
      const it = pick(this.items.filter((i) => w.g.likes.includes(i.type)));
      if (it) {
        const side = Math.random() < 0.5 ? -1 : 1;
        if (w.g.move === 'swim') { w.tx = it.x + rnd(-16, 16) * it.s; w.ty = it.y - 8 * it.s; }
        else if (w.g.perch) { w.tx = it.x + rnd(-6, 6); w.ty = it.y - (TREES.has(it.type) ? 42 : 34) * it.s - 10 * w.g.scale; }
        else { w.tx = it.x + side * (30 * it.s + 14); w.ty = it.y + 14 * it.s; }
      } else { w.tx = rnd(40, GW - 40); w.ty = rnd(320, 450); }
      const roll = Math.random();
      w.act = w.g.perch && w.g.move === 'fly' ? (w.g.id === 'owl' && roll < 0.4 ? 'sleep' : w.g.id === 'bird' && roll < 0.6 ? 'play' : 'nibble') : roll < 0.4 ? 'nibble' : roll < 0.65 && w.stops > 1 ? 'sleep' : 'look';
    }
    w.tx = Math.max(24, Math.min(GW - 24, w.tx));
    w.ty = w.g.move === 'fly' || w.g.move === 'swim' ? Math.max(30, Math.min(GH - 24, w.ty)) : Math.max(300, Math.min(GH - 22, w.ty));
  }
  private walk(w: Walker, dt: number) {
    const now = this.t;
    w.ph += dt;
    if (w.react >= 0) { w.react += dt / 0.9; if (w.react >= 1) w.react = -1; this.draw(w, 0); return; }
    if (w.mode === 'stay') {
      if (now > w.puff) {
        w.puff = now + (w.act === 'sleep' ? 1.3 : 1.8);
        if (w.act === 'sleep') this.puff(w.x + 14, w.y - 22, 'z', ['#8f7bc4'], 1, 20);
        if (w.act === 'play') this.puff(w.x, w.y - 24, 'note', ['#e2709a', '#7bbf9f'], 1, 26);
      }
      if (now > w.until) { this.aim(w); w.mode = 'go'; }
      this.draw(w, 0);
      return;
    }
    if (this.calm) { w.x = w.tx; w.y = w.ty; }
    const dx = w.tx - w.x, dy = w.ty - w.y, d = Math.hypot(dx, dy);
    if (d < 3) {
      if (w.mode === 'leave') { this.walkers.delete(w.g.id); this.ev.gone(w.g.id); return; }
      w.mode = 'stay'; w.stops++; w.puff = now + 0.6; w.until = now + (w.act === 'sleep' ? rnd(5, 8) : rnd(2.4, 5));
    } else {
      const sp = w.g.speed * (w.mode === 'leave' ? 1.6 : 1) * Math.min(1, 0.35 + d / 40) * dt;
      w.x += (dx / d) * Math.min(d, sp); w.y += (dy / d) * Math.min(d, sp);
      if (Math.abs(dx) > 4) w.dir = dx < 0 ? -1 : 1;
    }
    this.draw(w, d < 3 ? 0 : 1);
  }
  private draw(w: Walker, moving: number) {
    const s = w.g.scale, p = w.ph;
    let y = 0, x = 0, rot = 0, sx = 1, sy = 1;
    if (!this.calm) {
      const m = w.g.move;
      if (m === 'fly') { if (moving || w.g.id === 'butterfly' || w.g.id === 'bee') { sx = 0.8 + 0.2 * Math.sin(p * (w.g.id === 'owl' ? 14 : 24)); y = Math.sin(p * 3) * (moving ? 6 : 2); } }
      else if (m === 'swim') { y = Math.sin(p * 2) * 1.6; rot = Math.sin(p * 1.6) * 4; }
      else if (moving && m === 'hop') { const h = Math.abs(Math.sin(p * 6)); y = -h * 13; sy = 0.9 + h * 0.16; sx = 1.08 - h * 0.12; }
      else if (moving && m === 'walk') { rot = Math.sin(p * 9) * 6; y = -Math.abs(Math.sin(p * 9)) * 3; }
      else if (moving && m === 'glide') { sx = 1 + Math.sin(p * 3) * 0.07; }
      if (!moving && w.mode === 'stay') {
        if (w.act === 'sleep') { sy = 0.86 + Math.sin(p * 1.8) * 0.03; sx = 1.06; }
        else if (w.act === 'nibble' && m !== 'fly') { sy = 1 - Math.abs(Math.sin(p * 5)) * 0.07; }
        else if (w.act === 'play') { y -= Math.abs(Math.sin(p * 5)) * 6; rot = Math.sin(p * 5) * 7; }
        else if (m !== 'swim') rot += Math.sin(p * 1.7) * 4;
      }
      if (w.react >= 0) {
        const q = w.react, arc = Math.sin(Math.PI * q);
        const k = w.g.react;
        if (k === 'jump' || k === 'splash') { y = -arc * 34; sy = 1 + arc * 0.12; sx = 1 - arc * 0.08; }
        else if (k === 'roll') { rot = 360 * q * w.dir; x = arc * 16 * w.dir; }
        else if (k === 'shrink') { sx = sy = 1 - arc * 0.45; }
        else if (k === 'spin') { sx = Math.cos(q * Math.PI * 4); y = -arc * 16; }
        else if (k === 'loop') { x = Math.sin(q * Math.PI * 2) * 22; y = -(1 - Math.cos(q * Math.PI * 2)) * 20; }
        else rot = Math.sin(q * Math.PI * 4) * 24;
      }
    }
    w.el.setAttribute('transform', `translate(${(w.x + x).toFixed(1)} ${(w.y + y).toFixed(1)})`);
    w.inner.setAttribute('transform', `rotate(${rot.toFixed(1)}) scale(${(sx * s).toFixed(3)} ${(sy * s).toFixed(3)})`);
  }

  private frame = (ms: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, this.last ? (ms - this.last) / 1000 : 0.016);
    this.last = ms;
    this.t += dt;
    this.odd = !this.odd;
    if (!this.calm) {
      for (const b of this.bends) {
        if (b.still) continue;
        b.v += (-b.a * 60 - b.v * 5) * dt;
        b.a = Math.max(-58, Math.min(58, b.a + b.v * dt));
        if (b.grass) {
          if (this.odd) b.el.setAttribute('transform', `translate(${b.x} ${b.y}) rotate(${(b.a + Math.sin(this.t * 1.4 + b.x * 0.025) * (this.raining ? 9 : 5)).toFixed(1)})`);
        } else if (Math.abs(b.a) < 0.1 && Math.abs(b.v) < 0.3) { b.a = b.v = 0; b.still = true; b.el.style.transform = ''; } else b.el.style.transform = `rotate(${(b.a * 0.7).toFixed(1)}deg)`;
      }
      if (this.raining && Math.random() < dt * 9) {
        const ponds = this.items.filter((i) => i.type === 'pond');
        if (ponds.length && Math.random() < 0.6) { const q = pick(ponds); this.ripple(q.x + rnd(-24, 24) * q.s, q.y + rnd(-7, 7) * q.s, 12); } else this.ripple(rnd(10, GW - 10), rnd(320, GH - 10), 8);
      }
      for (const f of this.flies) {
        const near = this.finger && this.t - this.finger.at < 3 ? this.finger : null;
        const ax = near ? (near.x + Math.cos(f.ph * 2.4) * 26 - f.x) * 1.6 : Math.sin(this.t * 0.7 + f.ph * 2) * 14;
        const ay = near ? (near.y + Math.sin(f.ph * 2.4) * 26 - f.y) * 1.6 : Math.cos(this.t * 0.9 + f.ph) * 10 + (f.y < 180 ? 14 : f.y > 440 ? -14 : 0);
        f.vx += (ax - f.vx * 1.6) * dt; f.vy += (ay - f.vy * 1.6) * dt;
        f.x = Math.max(6, Math.min(GW - 6, f.x + f.vx * dt)); f.y += f.vy * dt;
        f.el.setAttribute('transform', `translate(${f.x.toFixed(1)} ${f.y.toFixed(1)})`);
        f.el.setAttribute('opacity', (0.55 + 0.45 * Math.sin(this.t * 2.2 + f.ph * 1.7)).toFixed(2));
      }
    } else for (const f of this.flies) f.el.setAttribute('transform', `translate(${f.x} ${f.y})`);
    for (const b of this.bits) {
      if (!b.on) continue;
      b.t += dt;
      if (b.t >= b.life) { b.on = false; b.el.setAttribute('opacity', '0'); continue; }
      b.vy += b.g * dt; b.x += (b.vx + Math.sin(b.t * 4 + b.r) * 14) * dt; b.y += b.vy * dt;
      b.el.setAttribute('transform', `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${(b.r * b.t).toFixed(0)}) scale(${b.s.toFixed(2)})`);
      b.el.setAttribute('opacity', Math.min(1, (b.life - b.t) * 2.5).toFixed(2));
    }
    for (const r of this.rings) {
      if (r.t > 1) continue;
      r.t += dt / 0.9;
      r.el.setAttribute('rx', (r.r * Math.min(1, r.t)).toFixed(1)); r.el.setAttribute('ry', (r.r * 0.36 * Math.min(1, r.t)).toFixed(1));
      r.el.setAttribute('opacity', Math.max(0, 0.9 - r.t).toFixed(2));
    }
    this.walkers.forEach((w) => this.walk(w, dt));
  };
}
