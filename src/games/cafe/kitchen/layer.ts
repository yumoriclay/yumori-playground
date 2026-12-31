/** Spreading (a real layer of cream that moves) and putting soft pieces on top of each other. */
import { Heap } from './frost';
import { paw } from './pour';
import { Scene, type Host, type Pt } from './scene';
import { CX, CY, INK, TAU, ball, clamp, counterTop, dark, dishTop, ell, lerp, lite, rnd, rr, shadow, sideView, text, topArea, vgrad, type G, type TopKind } from './draw';

/* ───────── spread: the blade pushes the cream along and leaves its lines ───────── */
export class Spread extends Scene {
  private heap: Heap; private on: TopKind; private c: string; private base: string; private grain?: string; private box: boolean; private cur = { x: CX, y: CY, a: 0, load: 1 }; private last0: { x: number; y: number } | null = null; private drop = 0; private auto = 0; private cov = 0; private settle = 0; private calm = 0; private rx: number; private ry: number;
  constructor(h: Host, o: { color: string; base: string; on: TopKind; grain?: string }) {
    super(h); this.on = o.on; this.c = o.color; this.base = o.base; this.grain = o.grain; this.box = o.on === 'dish' || o.on === 'sheet' || o.on === 'toast';
    [this.rx, this.ry] = o.on === 'toast' ? [75, 78] : topArea(o.on); this.heap = new Heap(this.box); this.heap.dollop(); this.tip = 'spreadOut';
  }
  guide(t: number) { const a = Math.floor(t / 1.3) * 1.9, k = (t % 1.3) / 1.3; return { x: CX + Math.cos(a) * this.rx * k * 0.95, y: CY + Math.sin(a) * this.ry * k * 0.95 }; }
  down() { this.last0 = null; } up() { this.last0 = null; }
  private stroke(x: number, y: number) {
    const l = this.last0; if (!l) { this.last0 = { x, y }; return; } const dx = x - l.x, dy = y - l.y, d = Math.hypot(dx, dy); if (d < 0.004) return; this.last0 = { x, y }; const n = Math.ceil(d / 0.05); let took = 0;
    for (let i = 1; i <= n; i++) took += this.heap.push(lerp(l.x, x, i / n), lerp(l.y, y, i / n), dx / d, dy / d) * Math.min(1, d / n / 0.05);
    this.cur.load = lerp(this.cur.load, clamp(took / 14), 0.3); if (took > 0.4) this.snd('smear', 0.22, rnd(0.88, 1.05)); this.cur.a += clamp(dx * 2.4 - this.cur.a, -0.12, 0.12);
  }
  private lim(v: number) { return clamp(v, -1.02, 1.02); }
  update(dt: number) {
    this.bits.step(dt); if (this.drop < 1) { this.drop += dt * 3.4; if (this.drop >= 1) { this.drop = 1; this.h.sfx('dollop'); this.bits.splash(CX, CY, this.c, 4, 70); } return; }
    if (this.auto > 0) { this.auto -= dt; const b = this.heap.bare(), p = this.heap.peak(), l = this.last0 ?? p; if (!this.last0 || Math.hypot(b.x - l.x, b.y - l.y) < 0.12 || this.calm > 0.4) { this.last0 = { x: p.x, y: p.y }; this.goal = b; this.calm = 0; } this.calm += dt; const g = this.goal, q = this.last0, d = Math.hypot(g.x - q.x, g.y - q.y) || 1, s = Math.min(d, dt * 4); this.stroke(q.x + (g.x - q.x) / d * s, q.y + (g.y - q.y) / d * s); this.heap.fill(dt * 0.35); this.cur.x = CX + this.last0.x * this.rx; this.cur.y = CY + this.last0.y * this.ry; if (this.auto <= 0) this.last0 = null; }
    else if (this.p) { this.cur.x = this.p.x; this.cur.y = this.p.y; this.stroke(this.lim((this.p.x - CX) / this.rx), this.lim((this.p.y - CY) / this.ry)); } else this.cur.a *= 0.9;
    this.heap.slump(this.settle > 0 ? 1.6 : 1); if (this.settle > 0) { this.settle -= dt; this.heap.fill(dt * 3); if (this.settle <= 0) this.end(1); return; }
    this.cov = this.heap.cover(); this.progress = clamp((this.cov - 0.2) / 0.68); this.tip = this.progress > 0.75 ? 'edges' : 'spreadOut'; if (this.cov > (this.box ? 0.88 : 0.91)) { this.settle = 0.55; this.auto = 0; }
  }
  private goal = { x: 0, y: 0 };
  assist() { this.auto = 1.1; this.last0 = null; }
  draw(g: G) {
    const { rx, ry } = this; counterTop(g); dishTop(g, this.on, this.base, this.base); const area = () => { g.beginPath(); if (this.on === 'toast') g.roundRect(CX - rx, CY - ry, rx * 2, ry * 2, [34, 34, 10, 10]); else if (this.box) g.roundRect(CX - rx + 1, CY - ry + 1, rx * 2 - 2, ry * 2 - 2, 15); else g.ellipse(CX, CY, rx - 1, ry - 1, 0, 0, TAU); };
    const k = this.drop, s = k < 1 ? 0.55 + k * 0.45 : 1; g.save(); if (k >= 1) { area(); g.clip(); } else { g.beginPath(); g.ellipse(CX, CY + (1 - k * k) * -90 + 30, rx * s * 0.9, ry * s * 0.9 + 34, 0, 0, TAU); if (!this.box) { g.beginPath(); g.ellipse(CX, CY + (1 - k * k) * -90, rx * s * 0.94, ry * s * 0.94, 0, 0, TAU); } g.clip(); } g.imageSmoothingEnabled = true; const pic = this.heap.picture(this.c, 0), dy = (1 - k * k) * -90;
    g.save(); g.shadowColor = 'rgba(90,45,55,.35)'; g.shadowBlur = 7; g.shadowOffsetX = 2; g.shadowOffsetY = 5 + (1 - k) * 60; g.drawImage(pic, CX - rx * s, CY - ry * s + dy, rx * 2 * s, ry * 2 * s); g.restore();
    if (this.grain && k >= 1) { g.fillStyle = this.grain; for (let i = 0; i < 170; i++) { const x = ((i * 0.618034) % 1) * 2 - 1, y = ((i * 0.7548777) % 1) * 2 - 1; if (this.heap.at(x, y) < 0.12) continue; g.globalAlpha = 0.3 + (i % 4) * 0.1; g.beginPath(); g.ellipse(CX + x * rx * 0.98, CY + y * ry * 0.98, 1.2 + (i % 3) * 0.7, 1 + (i % 2) * 0.7, i, 0, TAU); g.fill(); } g.globalAlpha = 1; } g.restore();
    const { x, y } = this.cur, up = this.p || this.auto > 0 ? 0 : 12; g.save(); g.translate(x, y - up); g.rotate(-0.7 + this.cur.a); shadow(g, 44, 14 + up, 80, 16, 0.2); rr(g, -26, -11, 116, 22, [11, 4, 4, 11], vgrad(g, -11, 11, '#ffffff', '#b9c3d6')); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, -6); g.lineTo(78, -6); g.stroke();
    const w = 10 + this.cur.load * 15; ell(g, -10, 4, w, 7 + this.cur.load * 5, ball(g, -10, 2, w, 11, this.c), dark(this.c, 0.25), 1.4); rr(g, 88, -13, 78, 26, 12, vgrad(g, -13, 13, '#ffb3c8', '#e87a9f')); paw(g, 118, 0, 1.2, 1.4); g.restore(); this.bits.draw(g);
  }
}

/* ───────── stack: soft pieces sag in the paw, drop, and squeeze the filling ───────── */
type Kind = 'crepe' | 'macaron' | 'puff' | 'dorayaki';
interface Put { x: number; q: number; v: number; flop: number; fv: number }
export class Stack extends Scene {
  private n: number; private c: string[]; private kind: Kind; private groups: number; private put: Put[] = []; private hold = false; private sum = 0; private fall = false; private vy = 0; private rest = 0;
  private cur = { x: 66, y: 104 }; private want = { x: 66, y: 104 }; private vx = 0; private flop = { q: 0, v: 0 }; private tilt = 0;
  constructor(h: Host, o: { n: number; colors: string[]; kind: Kind }) { super(h); this.kind = o.kind; this.c = o.colors; this.n = o.n; this.groups = o.kind === 'macaron' || o.kind === 'puff' ? 3 : 1; this.tip = 'aboveIt'; }
  private gx(i: number) { return this.groups === 1 ? CX : 74 + (i % 3) * 106; }
  private hh() { return this.kind === 'crepe' ? 11 : 40; }
  private baseY(i: number) { return this.groups === 1 ? 318 - i * this.hh() : 294; }
  guide(t: number) { if (this.put.length >= this.n) return null; const k = clamp((t % 2) / 1.3); return { x: lerp(66, this.gx(this.put.length), k), y: lerp(104, this.baseY(this.put.length) - 60, k) }; }
  down(p: Pt) { if (!this.fall && this.put.length < this.n) { this.hold = true; this.want = { x: p.x, y: p.y - 18 }; this.h.sfx('pickup'); } }
  move(p: Pt) { if (this.hold) this.want = { x: p.x, y: p.y - 18 }; }
  up() { if (!this.hold) return; this.hold = false; const i = this.put.length; if (Math.abs(this.cur.x - this.gx(i)) < 80) { this.fall = true; this.vy = 0; this.cur.y = Math.min(this.cur.y, this.baseY(i) - 24); } else this.tip = 'aboveIt'; }
  update(dt: number) {
    this.bits.step(dt); for (const [k, q] of this.put.entries()) { const e = q.x - this.gx(k); if (this.kind !== 'crepe' && Math.abs(e) > 3) q.x -= Math.sign(e) * Math.min(Math.abs(e) - 3, dt * 60); q.v += (-q.q * 300 - q.v * 13) * dt; q.q = clamp(q.q + q.v * dt, -0.45, 0.6); q.fv += (-q.flop * 150 - q.fv * 10) * dt; q.flop += q.fv * dt; }
    if (this.put.length >= this.n) { this.rest += dt; if (this.rest > 0.8) this.end(this.sum / this.n); return; }
    const was = { ...this.cur };
    if (this.fall) {
      this.vy += 1250 * dt; this.cur.y += this.vy * dt; const i = this.put.length, y = this.baseY(i);
      if (this.cur.y >= y) {
        const e = Math.abs(this.cur.x - this.gx(i)); this.sum += e < 14 ? 1 : clamp(1 - (e - 14) / 60, 0.4); this.put.push({ x: this.cur.x, q: 0, v: Math.min(7, 3 + this.vy / 130), flop: -13, fv: 60 }); for (let k = i - 1, a = 0.6; k >= 0 && a > 0.1 && this.groups === 1; k--, a *= 0.6) this.put[k].v += 4 * a;
        this.h.sfx('softLand', { pitch: 1 + i * 0.03 }); if (e < 14) { this.bits.spark(this.cur.x, y - 14, 5); this.h.sfx('perfect', { pitch: 1 + i * 0.03 }); } this.tip = e < 14 ? 'exact' : 'nice'; this.fall = false; this.cur = { x: -70, y: 104 }; this.want = { x: 66, y: 104 }; this.flop = { q: 0, v: 0 }; this.vx = 0; return;
      }
    } else { if (!this.hold) this.want = { x: 66, y: 104 }; const k = 1 - Math.exp(-dt * (this.hold ? 20 : 8)); this.cur.x += (this.want.x - this.cur.x) * k; this.cur.y += (this.want.y - this.cur.y) * k; }
    // edges lag behind the movement: they hang when held, float up when falling
    const vy = (this.cur.y - was.y) / dt; this.vx = lerp(this.vx, (this.cur.x - was.x) / dt, 0.2); this.tilt = clamp(this.vx * 0.0006, -0.3, 0.3) * (this.fall ? 0 : 1); const goal = this.fall ? -clamp(vy / 24, 0, 24) : 25 - clamp(vy * 0.035, -14, 26); this.flop.v += ((goal - this.flop.q) * 130 - this.flop.v * 12) * dt; this.flop.q += this.flop.v * dt;
    this.progress = this.put.length / this.n;
  }
  assist() { if (this.fall || this.put.length >= this.n) return; this.hold = false; this.cur = { x: this.gx(this.put.length) + rnd(-10, 10), y: 150 }; this.fall = true; this.vy = 60; }
  /** a floppy crêpe: `b` bends its edges down (+) or up (−) */
  private crepe(g: G, x: number, y: number, b: number, q: number, cream: number, seed: number) {
    const c = this.c[0], cr = this.c[1], w = 98 * (1 + q * 0.06), f = (u: number) => b * u * u + 1.3 * Math.sin(u * 5 + seed * 1.7), th = 7, line = (o: number, s: number, first: boolean) => { for (let i = 0; i <= 20; i++) { const u = (i / 10 - 1) * s, X = u * w, Y = f(u) + o; if (!i && first) g.moveTo(X, Y); else g.lineTo(X, Y); } };
    g.save(); g.translate(x, y); if (cream > 0) { g.beginPath(); for (let i = 0; i <= 22; i++) { const u = (i / 11 - 1) * 0.95; g.lineTo(u * w, f(u) + 2); } for (let i = 22; i >= 0; i--) { const u = (i / 11 - 1) * 0.95; g.lineTo(u * w + Math.sin(i + seed) * 1.5, f(u) + 5 + cream * (3 + 1.8 * Math.sin(i * 1.7 + seed * 2))); } g.closePath(); g.fillStyle = cr; g.fill(); g.strokeStyle = dark(cr, 0.28); g.lineWidth = 1.4; g.stroke(); }
    g.beginPath(); line(-th / 2, 1, true); g.quadraticCurveTo(w + 4, f(1), w, f(1) + th / 2); for (let i = 20; i >= 0; i--) { const u = i / 10 - 1; g.lineTo(u * w, f(u) + th / 2); } g.quadraticCurveTo(-w - 4, f(-1), -w, f(-1) - th / 2); g.closePath(); g.fillStyle = vgrad(g, -8, b + 8, lite(c, 0.3), c, dark(c, 0.1)); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke();
    g.fillStyle = 'rgba(185,110,50,.4)'; for (let i = 0; i < 9; i++) { const u = ((i * 0.618 + seed * 0.37) % 1) * 1.8 - 0.9; g.beginPath(); g.ellipse(u * w, f(u) - 1, 5 + i % 3 * 2, 1.4, 0, 0, TAU); g.fill(); } g.restore();
  }
  private shell(g: G, x: number, y: number, q: number, tilt = 0) {
    const c = this.c[0], k = this.kind, w = k === 'dorayaki' ? 88 : k === 'macaron' ? 41 : 46, h = k === 'dorayaki' ? 34 : k === 'macaron' ? 24 : 34; g.save(); g.translate(x, y); g.rotate(tilt); g.scale(1 + q * 0.18, 1 - q * 0.36);
    if (k === 'macaron') { g.beginPath(); for (let i = 0; i <= 14; i++) g.lineTo(-w - 1 + i / 14 * (w * 2 + 2), -5 + Math.sin(i * 2.6) * 1.2); for (let i = 14; i >= 0; i--) g.lineTo(-w - 1 + i / 14 * (w * 2 + 2), 2 + Math.sin(i * 2.1) * 1.8); g.closePath(); g.fillStyle = lite(c, 0.4); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke(); }
    g.beginPath(); g.moveTo(-w, -3); g.bezierCurveTo(-w - 3, -h * 1.32, w + 3, -h * 1.32, w, -3); g.quadraticCurveTo(0, k === 'macaron' ? -1 : 5, -w, -3); g.fillStyle = ball(g, 0, -h * 0.55, w, h, c); g.fill(); g.save(); g.clip(); if (k === 'puff') { g.strokeStyle = 'rgba(150,85,40,.4)'; g.lineWidth = 2.4; for (const [a, b, r] of [[-20, -14, 13], [6, -21, 15], [25, -11, 11]] as const) { g.beginPath(); g.arc(a, b, r, 3.5, 5.5); g.stroke(); } } if (k === 'dorayaki') { g.fillStyle = 'rgba(255,225,165,.75)'; g.fillRect(-w, -7, w * 2, 12); } g.restore();
    g.beginPath(); g.moveTo(-w, -3); g.bezierCurveTo(-w - 3, -h * 1.32, w + 3, -h * 1.32, w, -3); g.quadraticCurveTo(0, k === 'macaron' ? -1 : 5, -w, -3); g.closePath(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); ell(g, -w * 0.4, -h * 0.72, w * 0.2, 3.4, 'rgba(255,255,255,.7)', null); g.restore();
  }
  /** the bottom half with its filling; a lid presses it (0..1+) so it bulges at the sides */
  private base(g: G, x: number, y: number, press: number, dx: number) {
    const c = this.c[0], f = this.c[1], d = this.kind === 'dorayaki', w = d ? 88 : this.kind === 'macaron' ? 41 : 46, h = d ? 24 : 20; g.beginPath(); g.moveTo(x - w, y - h); g.bezierCurveTo(x - w - 3, y + 1, x - w * 0.6, y + 1, x, y + 1); g.bezierCurveTo(x + w * 0.6, y + 1, x + w + 3, y + 1, x + w, y - h); g.closePath(); g.fillStyle = vgrad(g, y - h, y, lite(c, 0.25), c); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke();
    const W = w * (0.84 + press * 0.13), H = lerp(d ? 20 : 17, d ? 11 : 9, clamp(press)), top = y - h - H, m = x + dx * 0.5; g.beginPath(); g.moveTo(m - W, y - h + 2); g.bezierCurveTo(m - W - 5 - press * 5, y - h - H * 0.4, m - W * 0.96, top, m - W * 0.8, top + 2); for (let i = 0; i <= 10; i++) { const u = i / 10; g.lineTo(m - W * 0.8 + u * W * 1.6, top - Math.sin(u * Math.PI) * 6 * (1 - press) - Math.abs(Math.sin(u * 15)) * 2.6 * (1 - clamp(press))); } g.bezierCurveTo(m + W * 0.96, top, m + W + 5 + press * 5, y - h - H * 0.4, m + W, y - h + 2); g.closePath(); g.fillStyle = vgrad(g, top - 6, y - h, lite(f, 0.4), f, dark(f, 0.08)); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
    g.strokeStyle = dark(f, 0.18); g.globalAlpha = 0.6; g.lineWidth = 1.6; for (let i = 1; i < 8; i++) { const X = m - W + i / 8 * W * 2; g.beginPath(); g.moveTo(X - 3, y - h); g.quadraticCurveTo(X + 3, y - h - H * 0.5, X + 1, top + 4); g.stroke(); } g.globalAlpha = 1;
  }
  draw(g: G) {
    sideView(g, 326); const crepe = this.kind === 'crepe', i = this.put.length; if (this.groups === 1) { shadow(g, CX, 344, 150, 13, 0.3); ell(g, CX, 327, 136, 15, vgrad(g, 311, 341, '#fff', '#e8dcec')); } else rr(g, 14, 316, 332, 16, 8, vgrad(g, 316, 332, '#fff', '#e3d6e8'));
    if (crepe) { let sink = 0; const Y = this.put.map((q, k) => { sink += Math.max(-1, q.q * 5); return this.baseY(k) + sink; }); this.put.forEach((q, k) => { const over = clamp((Math.abs(q.x - CX) - 10) / 30) * 5; this.crepe(g, q.x, Y[k], 3 + k * 0.4 + over + q.flop, q.q, k ? 1 - q.q * 0.5 : 0, k); }); }
    else if (this.groups > 1) for (let k = 0; k < this.n; k++) { const q = this.put[k], x = this.gx(k), pr = q ? 0.85 + q.q * 0.7 : 0; this.base(g, x, 314, pr, q ? q.x - x : 0); if (q) this.shell(g, q.x, 314 - 20 - lerp(17, 9, clamp(pr)) + 3, q.q, clamp((q.x - x) * 0.006, -0.2, 0.2) + q.flop * 0.004); }
    else { const q = this.put[1], a = this.put[0]; if (a) { this.base(g, a.x, 326 + a.q * 3, q ? 0.85 + q.q * 0.7 : 0, q ? q.x - a.x : 0); } if (q) this.shell(g, q.x, 326 - 24 - lerp(20, 11, clamp(0.85 + q.q * 0.7)) + 4, q.q, clamp((q.x - a.x) * 0.004, -0.15, 0.15) + q.flop * 0.003); }
    if (i < this.n) {
      const x = this.gx(i), y = this.baseY(i), { x: cx, y: cy } = this.cur, near = Math.abs(cx - x) < 14; if (this.hold) { const w = (this.kind === 'macaron' || this.kind === 'puff' ? 42 : 90) * 0.9; ell(g, cx, this.groups === 1 ? y + 4 : 284, w, 6, near ? 'rgba(63,185,129,.45)' : 'rgba(255,127,165,.35)', null); }
      if (!this.hold) { g.fillStyle = 'rgba(255,127,165,.55)'; const o = Math.sin(this.t * 5) * 4; g.beginPath(); g.moveTo(x, y - 46 + o); g.lineTo(x - 9, y - 61 + o); g.lineTo(x + 9, y - 61 + o); g.fill(); }
      const small = this.hold || this.fall ? 1 : lerp(0.66, 1, clamp((Math.abs(cx - 66) + Math.abs(cy - 104)) / 90)); g.save(); g.translate(cx, cy); g.scale(small, small); if (crepe) { g.rotate(this.tilt); this.crepe(g, 0, 0, this.flop.q, 0, i ? 0.7 : 0, i); if (!this.fall) { paw(g, -40, this.flop.q * 0.16 - 2, 1.05); paw(g, 40, this.flop.q * 0.16 - 2, 1.05); } }
      else if (this.kind === 'dorayaki' && !i) { this.base(g, 0, 20, 0, 0); if (!this.fall) for (const s of [-1, 1]) paw(g, s * 88, 4, 1.1, s * -0.3); } else { this.shell(g, 0, 8, this.fall ? -0.12 : 0, this.tilt); if (!this.fall) paw(g, 0, -(this.kind === 'macaron' ? 20 : 30), 1.1, this.tilt); } g.restore();
    }
    this.bits.draw(g); text(g, `${i}/${this.n}`, 326, 34, 20); void topArea;
  }
}
