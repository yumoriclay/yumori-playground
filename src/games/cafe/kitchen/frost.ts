/**
 * Frosting a cake: scoop cream on top, push it out with a palette knife (the
 * cream is a real heap that moves), smooth the side on the turntable, then
 * squeeze a border while the cake turns to the next spot.
 */
import { Scene, type Host, type Pt } from './scene';
import { CX, INK, TAU, clamp, counterTop, dark, ell, lerp, lite, rgb, rnd, rr, shadow, text, vgrad, type G } from './draw';
import { paw } from './pour';
import { bag } from './finish';
import { KISS_D } from '../lab/sauce';

export interface Pipe1 { s: number; k: number }
export interface Frosting { cream: string; cover: number; side: number; pipes: Pipe1[] }
export interface FrostOpt {
  /** sprite of the plain cake, 300×210 units */
  img: string;
  /** id, colour, name */
  creams: [string, string, string][];
  top: { cx: number; cy: number; rx: number; ry: number };
  out: (f: Frosting) => void;
  taste?: () => void;
}

const K = 1.2, OY = 18, N = 88, SLOTS = 10, STEP = TAU / SLOTS, FRONT = Math.PI / 2, WANT = 1;
const THICK = 0.36, KEEP = 0.2, SHOW = 0.09;

/** cream as a height field on the round top (unit disc) */
export class Heap {
  h = new Float32Array(N * N); private inside: number[] = []; private isIn = new Uint8Array(N * N);
  private cv = document.createElement('canvas'); private cx: CanvasRenderingContext2D; private im: ImageData; private dirty = true;
  private box: boolean;
  constructor(box = false) { this.box = box; this.cv.width = this.cv.height = N; this.cx = this.cv.getContext('2d')!; this.im = this.cx.createImageData(N, N); for (let i = 0; i < N * N; i++) { const x = this.u(i % N), y = this.u(Math.floor(i / N)); const q = Math.floor(i / N); if (box ? i % N > 0 && i % N < N - 1 && q > 0 && q < N - 1 : x * x + y * y < 0.985) { this.inside.push(i); this.isIn[i] = 1; } } }
  private u(i: number) { return (i + 0.5) / N * 2 - 1; }
  clear() { this.h.fill(0); this.dirty = true; }
  /** a scoop with little folds */
  dollop() { let sum = 0; const r = 0.42; for (const i of this.inside) { const x = this.u(i % N), y = this.u(Math.floor(i / N)), a = Math.atan2(y, x), d = Math.hypot(x, y) / (r * (1 + 0.09 * Math.sin(a * 5 + 1))); const v = d < 1 ? Math.sqrt(1 - d * d) * (1 + 0.07 * Math.sin(a * 3 + d * 9)) : 0; this.h[i] += v; sum += v; } const f = this.inside.length * THICK / sum; for (const i of this.inside) this.h[i] *= f; this.dirty = true; }
  private each(x: number, y: number, r: number, f: (i: number, t: number, dx: number, dy: number) => void) { const lo = (v: number) => Math.max(0, Math.floor((v - r + 1) / 2 * N)), hi = (v: number) => Math.min(N - 1, Math.ceil((v + r + 1) / 2 * N)); for (let j = lo(y); j <= hi(y); j++) for (let k = lo(x); k <= hi(x); k++) { const i = j * N + k; if (!this.isIn[i]) continue; const dx = this.u(k) - x, dy = this.u(j) - y, q = (dx * dx + dy * dy) / (r * r); if (q < 1) f(i, 1 - q, dx, dy); } }
  /** the blade takes what is above its edge and lays it down ahead; returns how much it pushed */
  push(x: number, y: number, ux: number, uy: number) {
    let took = 0; this.each(x, y, 0.25, (i, t, dx, dy) => { const groove = 0.018 * Math.sin((dx * uy - dy * ux) * 62), e = Math.max(0, this.h[i] - KEEP - groove) * t * 0.62; this.h[i] -= e; took += e; });
    if (took < 1e-4) return 0; let ax = x + ux * 0.24, ay = y + uy * 0.24; const d = Math.hypot(ax, ay); if (this.box) { ax = clamp(ax, -0.95, 0.95); ay = clamp(ay, -0.95, 0.95); } else if (d > 0.93) { ax *= 0.93 / d; ay *= 0.93 / d; }
    let w = 0; this.each(ax, ay, 0.26, (_, t) => { w += t; }); if (w > 0) this.each(ax, ay, 0.26, (i, t) => { this.h[i] += took * t / w; }); this.dirty = true; return took;
  }
  /** steep cream slumps, gentle ridges stay */
  slump(k = 1) { const { h, isIn } = this; for (const i of this.inside) for (const j of [i + 1, i + N]) { if (!isIn[j]) continue; const d = h[i] - h[j], a = Math.abs(d) - (Math.max(h[i], h[j]) > 0.45 ? 0.028 : 0.045); if (a > 0) { const m = Math.sign(d) * a * 0.22 * k; h[i] -= m; h[j] += m; this.dirty = true; } } }
  fill(k: number) { for (const i of this.inside) { const d = KEEP + 0.05 - this.h[i]; this.h[i] += d * k * (d > 0 ? 1 : 0.45); } this.dirty = true; }
  cover() { let n = 0; for (const i of this.inside) if (this.h[i] > SHOW) n++; return n / this.inside.length; }
  bare() { let b = this.inside[0], v = 1e9; for (let q = 0; q < 90; q++) { const i = this.inside[Math.floor(Math.random() * this.inside.length)]; if (this.h[i] < v) { v = this.h[i]; b = i; } } return { x: this.u(b % N), y: this.u(Math.floor(b / N)) }; }
  peak() { let b = this.inside[0]; for (const i of this.inside) if (this.h[i] > this.h[b]) b = i; return { x: this.u(b % N), y: this.u(Math.floor(b / N)), h: this.h[b] }; }
  at(x: number, y: number) { const i = clamp(Math.floor((y + 1) / 2 * N), 0, N - 1) * N + clamp(Math.floor((x + 1) / 2 * N), 0, N - 1); return this.h[i]; }
  /** lit from the upper left, however far the cake has turned */
  picture(c: string, rot: number) {
    if (!this.dirty && rot === this.rot && c === this.col) return this.cv; this.dirty = false; this.rot = rot; this.col = c;
    const [r, gg, b] = rgb(c), D = this.im.data, h = this.h, lx = -0.55 * Math.cos(rot) - 0.83 * Math.sin(rot), ly = 0.55 * Math.sin(rot) - 0.83 * Math.cos(rot);
    for (let i = 0; i < N * N; i++) { const o = i * 4; if (!this.isIn[i]) { D[o] = r; D[o + 1] = gg; D[o + 2] = b; D[o + 3] = this.box ? 0 : 255; continue; } const v = h[i], x1 = this.isIn[i + 1] ? h[i + 1] : v, x0 = this.isIn[i - 1] ? h[i - 1] : v, y1 = this.isIn[i + N] ? h[i + N] : v, y0 = this.isIn[i - N] ? h[i - N] : v; const lit = clamp(((x0 - x1) * -lx + (y0 - y1) * -ly) * -1.9, -0.17, 0.2), m = lit < 0 ? 1 + lit : 1, a = lit > 0 ? lit * 2.2 : 0; D[o] = lerp(r * m + 18 * (1 - m), 255, a); D[o + 1] = lerp(gg * m, 255, a); D[o + 2] = lerp(b * m + 10 * (1 - m), 255, a); D[o + 3] = clamp((v - 0.03) / 0.09) * 255; }
    this.cx.putImageData(this.im, 0, 0); return this.cv;
  }
  private rot = 0; private col = '';
}

type Phase = 'pick' | 'top' | 'side' | 'pipe' | 'show';
export class Frost extends Scene {
  private o: FrostOpt; private phase: Phase = 'pick'; private pickI = -1; private c = '#fffaf0'; private heap = new Heap();
  private cx: number; private cy: number; private rx: number; private ry: number; private rot = 0; private spin = 0; private goal = 0;
  private cur = { x: 0, y: 0, a: -0.5, load: 0 }; private prev: { x: number; y: number } | null = null; private cov = 0; private drop = -1; private settle = 0;
  private side = new Float32Array(90); private sideOn = 0; private auto = 0; private wait = 0; private drips = Array.from({ length: 24 }, () => rnd(0.3, 1));
  private pipes: Pipe1[] = Array.from({ length: SLOTS }, () => ({ s: 0, k: 0 })); private at = 0; private noz = 0; private sq = false; private wob = Array.from({ length: SLOTS }, () => ({ q: 0, v: 0 })); private sum = 0; private tasted = false; private plop = { q: 0, v: 0 };
  constructor(h: Host, o: FrostOpt) { super(h); this.o = o; this.cx = o.top.cx * K; this.cy = o.top.cy * K + OY; this.rx = o.top.rx * K; this.ry = o.top.ry * K; this.finishLabel = 'next'; this.tip = 'pickCream'; }

  private slotAng(i: number) { return i * STEP + this.rot; }
  private slotPos(i: number) { const a = this.slotAng(i); return { x: this.cx + Math.cos(a) * this.rx * 0.86, y: this.cy + Math.sin(a) * this.ry * 0.82 }; }
  private tub(i: number) { return { x: CX + (i - (this.o.creams.length - 1) / 2) * 68, y: 350 }; }
  private nozzle(i: number) { return { x: CX + (i - 1) * 92, y: 352 }; }
  private unit(p: { x: number; y: number }) { let x = (p.x - this.cx) / this.rx, y = (p.y - this.cy) / this.ry; const d = Math.hypot(x, y); if (d > 1.02) { x *= 1.02 / d; y *= 1.02 / d; } return { x, y }; }

  guide(t: number) {
    if (this.phase === 'pick') { const s = this.tub(Math.floor(t / 1.2) % this.o.creams.length); return { x: s.x, y: s.y - 6 }; }
    if (this.phase === 'top') { const a = Math.floor(t / 1.3) * 1.9, k = (t % 1.3) / 1.3; return { x: this.cx + Math.cos(a) * this.rx * k * 0.95, y: this.cy + Math.sin(a) * this.ry * k * 0.95 }; }
    if (this.phase === 'side') return { x: this.cx + 74, y: this.cy + 76 };
    return this.phase === 'pipe' ? { x: this.cx + 60, y: this.cy + 96 } : null;
  }
  private choose(i: number) {
    if (this.pickI === i && this.phase !== 'pick') return; this.pickI = i; this.c = this.o.creams[i][1]; this.heap.clear(); this.cov = 0; this.phase = 'top'; this.drop = 0; this.prev = null; this.h.sfx('select');
  }
  down(p: Pt) {
    if (this.phase === 'pick' || this.phase === 'top') { if (p.y > 300) { this.o.creams.forEach((_, i) => { const s = this.tub(i); if (Math.hypot(s.x - p.x, s.y - p.y) < 36) this.choose(i); }); return; } this.prev = null; return; }
    if (this.phase === 'pipe') { if (p.y > 312) { for (let i = 0; i < 3; i++) if (Math.hypot(this.nozzle(i).x - p.x, this.nozzle(i).y - p.y) < 42) { this.noz = i; this.h.sfx('select', { pitch: 1 + i * 0.1 }); } return; } if (this.ready()) this.squeeze(); }
  }
  up() { this.prev = null; if (this.sq) this.release(); }
  private ready() { return this.at < SLOTS && !this.sq && Math.abs(this.goal - this.rot) < 0.12; }
  private squeeze() { this.sq = true; const q = this.pipes[this.at]; q.k = this.noz; q.s = 0.22; this.touched = true; }
  private release() {
    this.sq = false; const q = this.pipes[this.at]; if (q.s < 0.5) { this.tip = 'moreCream'; q.s = 0.22; if (!this.auto) { this.wait = 0; return; } }
    const e = Math.abs(q.s / WANT - 1); this.sum += e < 0.14 ? 1 : clamp(1 - (e - 0.14) * 1.7, 0.45); this.wob[this.at].v = 5; const s = this.slotPos(this.at); this.h.sfx(e < 0.14 ? 'perfect' : 'pop', { pitch: 0.9 + this.at * 0.05 }); if (e < 0.14) this.bits.spark(s.x, s.y - 16, 5);
    this.at++; if (this.at >= SLOTS) { this.phase = 'show'; this.wait = 1.5; this.h.sfx('tada'); } else this.goal = this.base - this.at * STEP;
    if (!this.tasted && this.at === 2) { this.tasted = true; this.o.taste?.(); }
  }

  /** the finish button moves on through the phases */
  finish() {
    if (this.phase === 'top') { if (this.wait <= 0) this.wait = 0.5; return; }
    if (this.phase === 'side') { this.toPipe(); return; }
    this.close();
  }
  private toPipe() { this.phase = 'pipe'; this.spin = 0; this.auto = 0; this.finishLabel = 'pretty'; this.base = Math.round((this.rot - FRONT) / TAU) * TAU + FRONT; this.goal = this.base; this.h.sfx('confirm'); }
  /** which way round the cake stood when piping began */
  private base = FRONT;
  private close() {
    // read the border by where each rosette stands now, the way the cake is drawn afterwards
    const pipes: Pipe1[] = Array.from({ length: SLOTS }, () => ({ s: 0, k: 0 }));
    this.pipes.forEach((q, i) => { if (q.s > 0 && i < this.at) { const j = Math.round((i * STEP + this.goal - STEP / 2) / STEP); pipes[((j % SLOTS) + SLOTS) % SLOTS] = { s: Math.round(q.s * 100) / 100, k: q.k }; } });
    const side = this.sideCover(); this.o.out({ cream: this.o.creams[Math.max(0, this.pickI)][0], cover: this.cov >= 0.9 ? 1 : this.cov, side: side > 0.9 ? 1 : 0, pipes });
    this.end(0.55 * clamp(this.cov / 0.92) + 0.45 * clamp(this.sum / 8));
  }
  private sideCover() { let n = 0; for (const v of this.side) n += v; return n / this.side.length; }

  assist() {
    if (this.phase === 'pick') this.choose(0);
    else if (this.phase === 'top') this.auto = 1.3;
    else if (this.phase === 'side') this.auto = 3.4;
    else if (this.phase === 'pipe' && this.ready()) { this.auto = 2; this.squeeze(); }
  }
  private stroke(x: number, y: number) {
    const l = this.prev; this.prev = { x, y }; if (!l) return; const dx = x - l.x, dy = y - l.y, d = Math.hypot(dx, dy); if (d < 0.004) { this.prev = l; return; }
    const n = Math.ceil(d / 0.05), c = Math.cos(-this.rot), s = Math.sin(-this.rot), rr2 = (a: number, b: number): [number, number] => [a * c - b * s, a * s + b * c], [ux, uy] = rr2(dx / d, dy / d); let took = 0;
    for (let i = 1; i <= n; i++) { const [a, b] = rr2(lerp(l.x, x, i / n), lerp(l.y, y, i / n)); took += this.heap.push(a, b, ux, uy) * Math.min(1, d / n / 0.05); }
    this.cur.load = lerp(this.cur.load, clamp(took / 14), 0.3); if (took > 0.4) this.snd('smear', 0.22, rnd(0.88, 1.05)); if (took > 3 && Math.random() < 0.2) this.bits.splash(this.cx + x * this.rx, this.cy + y * this.ry - 6, this.c, 1, 30);
  }

  update(dt: number) {
    this.bits.step(dt); const p = this.p, H = this.heap; this.plop.v += (-this.plop.q * 240 - this.plop.v * 9) * dt; this.plop.q = clamp(this.plop.q + this.plop.v * dt, -0.2, 0.2);
    if (this.phase === 'pick') { this.progress = 0; return; }
    if (this.phase === 'top') {
      if (this.drop >= 0) { this.drop += dt / 0.55; if (this.drop >= 1) { this.drop = -1; H.dollop(); this.h.sfx('dollop'); this.plop.v = -5; this.bits.splash(this.cx, this.cy - 10, this.c, 7, 60); this.settle = 0.4; } this.tip = 'spreadOut'; this.progress = 0.04; return; }
      if (this.auto > 0) { this.auto -= dt; if (!this.path) { const b = H.bare(), k = H.peak(), c = Math.cos(this.rot), s = Math.sin(this.rot); this.path = { ax: (k.x * c - k.y * s) * 0.6, ay: (k.x * s + k.y * c) * 0.6, bx: b.x * c - b.y * s, by: b.x * s + b.y * c, k: 0 }; this.prev = null; } const w = this.path; w.k = Math.min(1, w.k + dt * 4.5); const x = lerp(w.ax, w.bx, w.k), y = lerp(w.ay, w.by, w.k); this.cur.x = this.cx + x * this.rx; this.cur.y = this.cy + y * this.ry; this.stroke(x, y); if (w.k >= 1) this.path = null; if (this.auto <= 0) { this.prev = null; this.path = null; } }
      else if (p && p.y < 300) { const u = this.unit(p); this.cur.x += (this.cx + u.x * this.rx - this.cur.x) * Math.min(1, dt * 26); this.cur.y += (this.cy + u.y * this.ry - this.cur.y) * Math.min(1, dt * 26); const sp = clamp(p.vx * 0.0006, -0.22, 0.22); this.cur.a += (-0.5 + sp - this.cur.a) * Math.min(1, dt * 10); this.stroke(u.x, u.y); }
      H.slump(); H.slump(); this.settle -= dt;
      this.cov = H.cover(); this.progress = 0.04 + 0.42 * clamp(this.cov / 0.95); this.tip = this.cov > 0.72 ? 'edges' : 'spreadOut'; this.canFinish = this.cov > 0.6 && this.wait <= 0;
      if (this.cov > 0.95 && this.wait <= 0) { this.wait = 0.7; this.h.sfx('correct'); }
      if (this.wait > 0) { this.wait -= dt; if (this.cov > 0.85) H.fill(Math.min(1, dt * 7)); if (this.wait <= 0) { this.wait = 0; this.phase = 'side'; this.auto = 0; this.canFinish = true; this.touched = false; } }
      return;
    }
    if (this.phase === 'side') {
      const on = (!!p && p.y < 300) || this.auto > 0; if (this.auto > 0) this.auto -= dt; this.sideOn += ((on ? 1 : 0) - this.sideOn) * Math.min(1, dt * 9);
      this.spin += ((on ? 2.5 : 0) - this.spin) * Math.min(1, dt * (on ? 5 : 3)); this.rot += this.spin * dt;
      if (this.sideOn > 0.6 && this.spin > 0.3) { const M = this.side.length, a = (((0.95 - this.rot) / TAU) % 1 + 1) % 1 * M; for (let k = -2; k <= 3; k++) { const i = ((Math.floor(a) + k) % M + M) % M; this.side[i] = Math.min(1, this.side[i] + dt * 16); } this.snd('scrape', 0.3, rnd(0.94, 1.06)); if (Math.random() < dt * 5) this.bits.splash(this.cx + 66, this.cy + 92, this.c, 1, 30); }
      const s = this.sideCover(); this.progress = 0.46 + 0.18 * s; this.tip = 'spinSide'; this.canFinish = true;
      if (s > 0.97) { this.side.fill(1); this.bits.spark(this.cx, this.cy + 70, 8); this.h.sfx('correct'); this.toPipe(); this.touched = false; }
      return;
    }
    if (this.phase === 'pipe') {
      const d = this.goal - this.rot; this.spin += (d * 60 - this.spin * 13) * dt; this.rot += this.spin * dt;
      if (this.sq) { const q = this.pipes[this.at]; q.s = Math.min(1.42, q.s + dt * (0.95 - q.s * 0.2)); this.snd('squeeze', 0.17, rnd(0.95, 1.1)); if (this.auto > 0) { if (q.s >= WANT * 0.97) { this.release(); this.auto = 0; } } else if (q.s >= 1.42) this.release(); this.tip = q.s > 0.84 ? 'letGo' : 'holdPipe'; }
      else if (p && p.y < 312 && this.ready() && this.at > 0) this.squeeze();
      else this.tip = 'holdPipe';
      this.progress = 0.64 + 0.36 * this.at / SLOTS; this.canFinish = !this.sq;
    } else if (this.phase === 'show') { this.wait -= dt; const turns = TAU; this.showK = Math.min(1, this.showK + dt / 1.35); const e = 1 - (1 - this.showK) ** 3; this.rot = this.goal + turns * e; if (Math.random() < dt * 8) this.bits.spark(this.cx + rnd(-90, 90), this.cy + rnd(-30, 30), 2); this.canFinish = false; if (this.wait <= 0) this.close(); }
    this.wob.forEach((w) => { w.v += (-w.q * 260 - w.v * 9) * dt; w.q = clamp(w.q + w.v * dt, -0.25, 0.25); });
  }
  private showK = 0; private path: { ax: number; ay: number; bx: number; by: number; k: number } | null = null;

  /* ── painting ── */
  private rosette(g: G, i: number) {
    const q = this.pipes[i]; if (q.s <= 0) return; const { x, y } = this.slotPos(i), im = this.h.img(`top:cream:${q.k}:${this.c}:n`), w = this.wob[i].q, live = this.sq && i === this.at ? Math.sin(this.t * 28) * 0.03 : 0, s = q.s * K;
    shadow(g, x + 2, y + 3, 16 * s, 7 * s, 0.24); if (!im) { ell(g, x, y - 6, 12 * s, 9 * s, this.c); return; } g.save(); g.translate(x, y); g.scale(s * (1 + w + live), s * (1 - w - live)); g.drawImage(im, -24, -38, 48, 48); g.restore();
  }
  private sidePath() { const { cx, cy, rx, ry } = this, d = 50 * K, p = new Path2D(); p.moveTo(cx - rx, cy); p.lineTo(cx - rx, cy + d); p.bezierCurveTo(cx - rx, cy + d + ry * 1.05, cx + rx, cy + d + ry * 1.05, cx + rx, cy + d); p.lineTo(cx + rx, cy); p.closePath(); return p; }
  private paintSide(g: G) {
    const { cx, cy, rx, ry, c } = this, P = this.sidePath(), M = this.side.length; g.save(); g.clip(P);
    // the filling between the layers
    g.beginPath(); g.moveTo(cx - rx, cy + 26 * K); g.bezierCurveTo(cx - rx, cy + 26 * K + ry, cx + rx, cy + 26 * K + ry, cx + rx, cy + 26 * K); g.strokeStyle = this.pickI < 0 ? '#fff6e2' : c; g.lineWidth = 8.4; g.stroke();
    for (let i = 0; i < M; i++) { const v = this.side[i]; if (v < 0.03) continue; const a = i / M * TAU + this.rot, b = a + TAU / M * 1.25; if (Math.sin((a + b) / 2) < -0.08) continue; const x0 = cx + Math.cos(b) * rx, x1 = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry - 4, lit = Math.cos(a - 2.3) * 0.5 + 0.5; g.fillStyle = dark(lite(c, lit * 0.08), (1 - lit) * 0.15); g.globalAlpha = clamp(v * 1.4); g.fillRect(Math.min(x0, x1) - 0.4, y, Math.abs(x1 - x0) + 0.8, 130 * v); }
    g.globalAlpha = 1; if (this.sideCover() > 0.2) { g.strokeStyle = dark(c, 0.16); g.globalAlpha = 0.3 * this.sideCover(); g.lineWidth = 1.4; for (const k of [0.3, 0.52, 0.74]) { g.beginPath(); g.moveTo(cx - rx, cy + 50 * K * k); g.bezierCurveTo(cx - rx, cy + 50 * K * k + ry * 1.2, cx + rx, cy + 50 * K * k + ry * 1.2, cx + rx, cy + 50 * K * k); g.stroke(); } }
    g.restore(); g.strokeStyle = INK; g.lineWidth = 3 * K; g.lineJoin = 'round'; const d = 50 * K; g.beginPath(); g.moveTo(cx - rx, cy); g.lineTo(cx - rx, cy + d); g.bezierCurveTo(cx - rx, cy + d + ry * 1.05, cx + rx, cy + d + ry * 1.05, cx + rx, cy + d); g.lineTo(cx + rx, cy); g.stroke();
  }
  private paintTop(g: G) {
    const { cx, cy, rx, ry, c } = this; if (this.pickI < 0) return;
    // cream leaning over the rim, more of it the better the edge is covered
    const n = this.drips.length, e = clamp((this.cov - 0.55) / 0.4);
    if (e > 0.02) { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI, w = ((a - this.rot) / TAU * n % n + n) % n, j = Math.floor(w), f = w - j, v = lerp(this.drips[j], this.drips[(j + 1) % n], f * f * (3 - 2 * f)); g.lineTo(cx + Math.cos(a) * (rx + 1.5), cy + Math.sin(a) * ry + (3 + v * 11) * e * Math.min(1, Math.sin(a) * 4 + 0.3)); } g.ellipse(cx, cy, rx + 1.5, ry, 0, Math.PI, TAU); g.closePath(); g.fillStyle = dark(c, 0.06); g.fill(); g.strokeStyle = dark(c, 0.38); g.lineWidth = 2; g.globalAlpha = e; g.stroke(); g.globalAlpha = 1; }
    g.save(); g.beginPath(); g.ellipse(cx, cy, rx - 1, ry - 1, 0, 0, TAU); g.clip(); g.translate(cx, cy); g.scale(rx, ry); g.rotate(this.rot); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    const im = this.heap.picture(c, this.rot); if (this.cov < 0.93) { g.save(); g.globalAlpha = 0.16; g.filter = 'none'; g.rotate(-this.rot); g.translate(0.02, 0.06); g.rotate(this.rot); g.globalCompositeOperation = 'multiply'; g.drawImage(im, -1, -1, 2, 2); g.restore(); } g.drawImage(im, -1, -1, 2, 2); g.restore();
    // a heap stands up from the top while it is still a heap
    const k = this.heap.peak(); if (this.phase === 'top' && k.h > 0.7) { const s = clamp((k.h - 0.7) / 0.9), co = Math.cos(this.rot), si = Math.sin(this.rot), X = cx + (k.x * co - k.y * si) * rx * 0.72, Y = cy + (k.x * si + k.y * co) * ry * 0.72, R = 36 + s * 26, U = 6 + s * 32 * (1 + this.plop.q * 3); g.globalAlpha = clamp(s * 3); g.beginPath(); g.moveTo(X - R, Y + 3); g.bezierCurveTo(X - R, Y - U * 0.7, X - R * 0.4, Y - U, X + R * 0.05, Y - U * 1.12); g.bezierCurveTo(X + R * 0.55, Y - U, X + R, Y - U * 0.6, X + R, Y + 3); g.bezierCurveTo(X + R * 0.6, Y + 17, X - R * 0.6, Y + 17, X - R, Y + 3); g.closePath(); g.fillStyle = vgrad(g, Y - U, Y + 14, lite(c, 0.4), dark(c, 0.1)); g.fill(); g.strokeStyle = dark(c, 0.3); g.lineWidth = 1.8; g.stroke(); g.beginPath(); g.moveTo(X - R * 0.62, Y - U * 0.24); g.quadraticCurveTo(X - R * 0.1, Y - U * 0.05, X + R * 0.5, Y - U * 0.42); g.moveTo(X - R * 0.3, Y - U * 0.7); g.quadraticCurveTo(X, Y - U * 0.52, X + R * 0.34, Y - U * 0.76); g.strokeStyle = dark(c, 0.2); g.lineWidth = 2; g.lineCap = 'round'; g.stroke(); g.globalAlpha = 1; }
    if (e < 0.98) { g.globalAlpha = 1 - e; ell(g, cx, cy, rx, ry, undefined, INK, 3 * K); g.globalAlpha = 1; }
  }
  private knife(g: G) {
    const { x, y, a, load } = this.cur; g.save(); g.translate(x, y - 5 - this.heap.at((x - this.cx) / this.rx, (y - this.cy) / this.ry) * 9); g.rotate(a); shadow(g, 40, 12, 70, 10, 0.2); rr(g, -34, -8, 104, 15, [9, 3, 3, 9], vgrad(g, -8, 8, '#ffffff', '#b6c1d6')); if (load > 0.05) { g.beginPath(); g.moveTo(-34, 5); g.quadraticCurveTo(-20, 5 - 22 * load, 4, 5 - 15 * load); g.quadraticCurveTo(30, 5 - 24 * load, 46, 5); g.closePath(); g.fillStyle = this.c; g.fill(); g.strokeStyle = dark(this.c, 0.3); g.lineWidth = 1.5; g.stroke(); }
    rr(g, 66, -10, 66, 20, 10, vgrad(g, -10, 10, '#ffb3c8', '#e87a9f')); paw(g, 92, 0, 1.15, 1.4); g.restore();
  }
  private scraper(g: G) {
    const k = this.sideOn, a = 0.95, x = this.cx + Math.cos(a) * this.rx + (1 - k) * 26, y = this.cy + Math.sin(a) * this.ry + (1 - k) * 12; g.save(); g.translate(x, y); g.rotate(-0.1 + Math.sin(this.t * 9) * 0.012 * k); if (k > 0.5) { g.beginPath(); g.moveTo(-1, 4); g.quadraticCurveTo(-14 - 4 * Math.sin(this.t * 7), 24, -5, 58); g.lineTo(3, 58); g.lineTo(3, 4); g.closePath(); g.fillStyle = this.c; g.fill(); g.strokeStyle = dark(this.c, 0.3); g.lineWidth = 1.5; g.stroke(); } rr(g, -2, -8, 11, 72, 4, vgrad(g, -8, 64, '#ffffff', '#b6c1d6')); rr(g, 7, 2, 17, 50, 8, vgrad(g, 2, 52, '#ffb3c8', '#e87a9f')); paw(g, 21, 28, 1.15, 1.5); g.restore();
  }
  private panel(g: G) { rr(g, 8, 306, 344, 88, 18, 'rgba(255,255,255,.94)'); }
  draw(g: G) {
    const { cx, cy, rx } = this; counterTop(g); const im = this.h.img(this.o.img);
    // turntable
    const ty = OY + 172 * K; shadow(g, cx, ty + 24, 156, 32, 0.24); rr(g, cx - 34, ty + 8, 68, 32, 8, vgrad(g, ty, ty + 40, '#e9e2f4', '#b9abcf'));
    if (im) g.drawImage(im, 0, OY, 360, 252);
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + this.rot, X = cx + Math.cos(a) * 142, Y = ty + Math.sin(a) * 31; if (Math.sin(a) > -0.75 || Math.abs(X - cx) > rx + 6) ell(g, X, Y, 4.2, 2.1, i % 2 ? '#ffc2d6' : '#d9c8f2', null); }
    this.paintSide(g); this.paintTop(g);
    const order = this.pipes.map((_, i) => i).sort((a, b) => this.slotPos(a).y - this.slotPos(b).y);
    if (this.phase === 'pipe') for (const i of order) if (this.pipes[i].s <= 0 || (i === this.at && this.sq)) { const q = this.slotPos(i), me = i === this.at; g.save(); if (me) ell(g, q.x, q.y - 1, 16 * K * WANT, 8 * K * WANT, undefined, '#fff', 4.6); g.setLineDash([4, 4]); g.globalAlpha = me ? 1 : 0.4; ell(g, q.x, q.y - 1, 16 * K * WANT, 8 * K * WANT, undefined, '#ff7fa5', me ? 2.6 : 1.6); g.restore(); }
    for (const i of order) this.rosette(g, i);
    if (this.phase === 'pick' || this.phase === 'top') {
      this.panel(g); this.o.creams.forEach(([, c, name], i) => tubArt(g, this.tub(i), c, name, this.pickI === i, this.t, this.h.img(`top:cream:0:${c}:n`)));
    }
    if (this.phase === 'pipe') {
      this.panel(g); for (let i = 0; i < 3; i++) { const s = this.nozzle(i), on = this.noz === i, pic = this.h.img(`top:cream:${i}:${this.c}:n`); rr(g, s.x - 40, s.y - 38, 80, 76, 16, on ? '#ffe3ec' : '#faf5fc', on ? '#ff6f9c' : 'rgba(107,74,90,.3)', on ? 3 : 1.6); if (pic) { const z = 66 + (on ? Math.sin(this.t * 4) * 2 : 0); g.drawImage(pic, s.x - z / 2, s.y + 20 - z * 0.79, z, z); } }
      if (this.at < SLOTS) { const q = this.slotPos(this.at), s = this.pipes[this.at].s, near = clamp(1 - Math.abs(this.goal - this.rot) * 2); bag(g, q.x, q.y - (this.sq ? 21 * s * K : 16 + (1 - near) * 26 + Math.sin(this.t * 3) * 2), this.c, this.sq ? 0.75 + Math.sin(this.t * 22) * 0.2 : 0); }
    }
    if (this.drop >= 0) { const k = this.drop, s = this.tub(Math.max(0, this.pickI)), e = k * k * (3 - 2 * k), x = lerp(s.x, cx, e), y = lerp(s.y - 20, cy - 24, e) - Math.sin(k * Math.PI) * 60; g.save(); g.translate(x, y); g.rotate(lerp(-0.2, 0.9, clamp(k * 1.6 - 0.6))); rr(g, 24, -6, 76, 12, 6, vgrad(g, -6, 6, '#e2aa6a', '#b9793f')); ell(g, 0, 0, 31, 19, '#d9a066'); const pic = this.h.img(`top:cream:0:${this.c}:n`); if (pic) g.drawImage(pic, -43, -70, 86, 86); paw(g, 84, 0, 1.15, 1.4); g.restore(); }
    else if (this.phase === 'top' && this.wait <= 0) { if (!this.touched || (!this.cur.x && !this.cur.y)) { this.cur.x = cx + 60; this.cur.y = cy - 16; } this.knife(g); }
    if (this.phase === 'side') this.scraper(g);
    this.bits.draw(g);
  }
}

export interface Kiss { x: number; y: number; s?: number }
export interface DollopOpt {
  /** sprite of the dessert without cream, 300×210 units */
  img: string; cx: number; cy: number; rx: number; ry: number;
  creams: [string, string, string][]; pick: number; max: number;
  out: (cream: string, list: Kiss[]) => void;
  taste?: () => void;
}
const KISS = new Path2D(KISS_D);
interface K1 { x: number; y: number; s: number; q: number; v: number }

/** Soft cream on a dessert: hold still and it grows, lift and it curls to a tip. */
export class DollopTop extends Scene {
  private o: DollopOpt; private i: number; private list: K1[] = []; private live: K1 | null = null; private drag: K1 | null = null; private from = { x: 0, y: 0 }; private cur = { x: CX, y: 110 }; private down1 = 0; private tasted = false; private full = 0;
  constructor(h: Host, o: DollopOpt) { super(h); this.o = o; this.i = o.pick; this.finishLabel = 'next'; this.tip = 'holdCream'; this.canFinish = true; this.cur = { x: o.cx * K, y: o.cy * K + OY - 30 }; }
  private get c() { return this.o.creams[this.i][1]; }
  private tub(i: number) { return { x: CX + (i - (this.o.creams.length - 1) / 2) * 68, y: 350 }; }
  private r(x: number, y: number) { return Math.hypot((x / K - this.o.cx) / this.o.rx, ((y - OY) / K - this.o.cy) / this.o.ry); }
  guide(t: number) { return { x: this.o.cx * K + Math.sin(Math.floor(t / 1.6) * 2.4) * this.o.rx * 0.6 * K, y: this.o.cy * K + OY + 6 }; }
  down(p: Pt) {
    if (p.y > 306) { this.o.creams.forEach((_, i) => { const s = this.tub(i); if (Math.hypot(s.x - p.x, s.y - p.y) < 36) { this.i = i; this.h.sfx('select'); } }); return; }
    this.from = { x: p.x, y: p.y }; this.cur = { x: p.x, y: p.y };
    const near = this.list.find((q) => Math.hypot(q.x - p.x, q.y - 12 * q.s - p.y) < 20); if (near) { this.drag = near; return; }
    this.start(p.x, p.y);
  }
  private start(x: number, y: number) {
    if (this.r(x, y) > 1) return; if (this.list.length >= this.o.max) { this.full = 1.4; this.h.sfx('wrong'); return; }
    const near = this.list.find((q) => Math.hypot(q.x - x, (q.y - y) * 1.5) < 17); if (near) return;
    this.live = { x, y, s: 0.3, q: 0, v: 0 }; this.list.push(this.live); this.down1 = 0;
  }
  private stop() { const l = this.live; if (!l) return; l.s = Math.max(0.55, l.s); l.v = 5; this.live = null; this.h.sfx('pop', { pitch: 0.9 + this.list.length * 0.05 }); if (!this.tasted) { this.tasted = true; this.o.taste?.(); } }
  move(p: Pt) {
    if (this.live && Math.hypot(p.x - this.live.x, p.y - this.live.y) > 24) { this.stop(); this.start(p.x, p.y); }
    if (this.drag && Math.hypot(p.x - this.from.x, p.y - this.from.y) > 8) { this.drag.x = p.x; this.drag.y = p.y + 10; }
  }
  up() {
    this.stop(); const d = this.drag; this.drag = null; if (!d) return;
    if (this.r(d.x, d.y) > 1.12) { this.list.splice(this.list.indexOf(d), 1); this.h.sfx('remove'); } else { d.v = 4; this.h.sfx('dollop', { pitch: 1.2 }); }
  }
  assist() { for (let k = 0; k < 30; k++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 0.75, x = (this.o.cx + Math.cos(a) * r * this.o.rx) * K, y = (this.o.cy + Math.sin(a) * r * this.o.ry) * K + OY; const n = this.list.length; this.start(x, y); if (this.list.length > n) { this.live!.s = 1; this.cur = { x, y }; this.stop(); return; } } }
  finish() { this.o.out(this.o.creams[this.i][0], this.list.map((q) => ({ x: Math.round(q.x / K), y: Math.round((q.y - OY) / K), s: Math.round(q.s * 100) / 100 }))); this.end(1); }
  update(dt: number) {
    this.bits.step(dt); this.full -= dt; if (this.p) { this.cur.x += (this.p.x - this.cur.x) * Math.min(1, dt * 24); this.cur.y += (this.p.y - this.cur.y) * Math.min(1, dt * 24); }
    const l = this.live; if (l) { this.down1 += dt; l.s = Math.min(1.4, l.s + dt * 0.95); l.x += (clamp(this.cur.x, l.x - 3, l.x + 3) - l.x) * Math.min(1, dt * 4); this.snd('squeeze', 0.17, rnd(0.95, 1.1)); if (l.s >= 1.4) this.stop(); }
    for (const q of this.list) { q.v += (-q.q * 260 - q.v * 9) * dt; q.q = clamp(q.q + q.v * dt, -0.25, 0.25); }
    this.progress = clamp(this.list.length / 4) * 0.99; this.tip = this.full > 0 ? 'dishFull' : this.list.length ? 'moreKiss' : 'holdCream';
  }
  draw(g: G) {
    counterTop(g); const im = this.h.img(this.o.img), c = this.c; if (im) g.drawImage(im, 0, OY, 360, 252);
    for (const q of [...this.list].sort((a, b) => a.y - b.y)) { const s = q.s * K, w = q.q + (q === this.live ? Math.sin(this.t * 28) * 0.03 : 0), up = q === this.drag ? 6 : 0; shadow(g, q.x + 2, q.y + 5, 16 * s, 6 * s, 0.22); g.save(); g.translate(q.x, q.y - up); g.scale(s * (1 + w), s * (1 - w) * (q === this.live ? 0.8 : 1)); g.fillStyle = c; g.fill(KISS); g.strokeStyle = INK; g.lineWidth = 2.2; g.lineJoin = 'round'; g.stroke(KISS); g.beginPath(); g.moveTo(-10, -1); g.quadraticCurveTo(0, 3, 10, -4); g.moveTo(-5, -10); g.quadraticCurveTo(1, -7, 7, -11); g.strokeStyle = dark(c, 0.18); g.lineWidth = 1.7; g.stroke(); g.restore(); }
    rr(g, 8, 306, 344, 88, 18, 'rgba(255,255,255,.94)');
    this.o.creams.forEach(([, k, name], i) => tubArt(g, this.tub(i), k, name, this.i === i, this.t, this.h.img(`top:cream:0:${k}:n`)));
    if (!this.drag) { const l = this.live, x = l ? l.x : this.cur.x, y = l ? l.y - 24 * l.s * K * 0.8 : this.cur.y - 26 + Math.sin(this.t * 3) * 2; if (this.cur.y < 306) bag(g, x, y, c, l ? 0.75 + Math.sin(this.t * 22) * 0.2 : 0); }
    this.bits.draw(g);
  }
}
function tubArt(g: G, s: { x: number; y: number }, c: string, name: string, on: boolean, t: number, pic?: HTMLImageElement) {
  const up = on ? 5 + Math.sin(t * 4) : 0; shadow(g, s.x, s.y + 17, 27, 7, 0.2); g.beginPath(); g.moveTo(s.x - 27, s.y - up); g.bezierCurveTo(s.x - 24, s.y + 26 - up, s.x + 24, s.y + 26 - up, s.x + 27, s.y - up); g.closePath(); g.fillStyle = vgrad(g, s.y, s.y + 20, '#fff', '#eadff2'); g.fill(); g.strokeStyle = on ? '#ff6f9c' : INK; g.lineWidth = on ? 3 : 2; g.stroke(); ell(g, s.x, s.y - up, 27, 8, dark(c, 0.1), on ? '#ff6f9c' : INK, on ? 3 : 2); if (pic) g.drawImage(pic, s.x - 27, s.y - 41 - up, 54, 54); text(g, name, s.x, s.y + 31, 11);
}
