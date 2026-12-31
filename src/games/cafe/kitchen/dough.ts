/**
 * Dough that behaves like dough: it stretches where the pin passes, bends over
 * when it is folded, and winds up layer by layer when it is rolled.
 */
import { paw } from './pour';
import { Scene, type Host, type Pt } from './scene';
import { CX, INK, TAU, W, ball, clamp, counterTop, dark, ell, lerp, lite, mixc, rnd, rr, shadow, text, vgrad, type G } from './draw';

type P2 = readonly [number, number];
const ease = (t: number) => t * t * (3 - 2 * t);
const flour = (g: G, n = 44) => { g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < n; i++) { g.beginPath(); g.arc((i * 83) % W, 46 + (i * 57) % 320, 1.6 + i % 3, 0, TAU); g.fill(); } };
/** a closed soft outline through points */
function soft(g: G, P: P2[]) { for (let i = 0; i <= P.length; i++) { const a = P[i % P.length], b = P[(i + 1) % P.length], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (!i) g.moveTo(x, y); else g.quadraticCurveTo(a[0], a[1], x, y); } g.closePath(); }
/** a rolling pin lying across, centred on 0,0; `turn` makes its grain move */
function pin(g: G, turn: number, half = 124) {
  for (const s of [-1, 1]) rr(g, s * (half + 22) - 26, -9, 52, 18, 9, vgrad(g, -9, 9, '#ffc2d6', '#e87a9f'));
  rr(g, -half, -22, half * 2, 44, 14, vgrad(g, -22, 22, '#fbe0b8', '#eabb80', '#c98f55')); g.save(); g.beginPath(); g.rect(-half + 2, -20, half * 2 - 4, 40); g.clip(); g.strokeStyle = 'rgba(150,90,50,.35)'; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const k = ((turn + i / 6 * TAU) % TAU + TAU) % TAU; if (k < Math.PI) { const y = -Math.cos(k) * 21; g.beginPath(); g.moveTo(-half + 6 + i * 12, y); g.lineTo(half * 0.48 + i * 9, y); g.stroke(); } } g.restore();
}

/* ───────── roll: every pass of the pin pushes the edge out where it goes ───────── */
const RN = 64;
export class Roll extends Scene {
  private c: string; private r = new Float32Array(RN).fill(0.46); private pinY = 205; private rot = 0; private on = false; private lean = 0; private seen = 205;
  constructor(h: Host, o: { color: string }) { super(h); this.c = o.color; for (let i = 0; i < RN; i++) this.r[i] += 0.012 * Math.sin(i / RN * TAU * 3); }
  guide(t: number) { return { x: CX, y: 205 + Math.sin(t * 3) * 78 }; }
  down(p: Pt) { this.on = Math.abs(p.y - this.pinY) < 100; if (this.on) this.pinY = p.y; } up() { this.on = false; }
  private go(y: number) {
    y = clamp(y, 66, 344); const n = Math.max(1, Math.ceil(Math.abs(y - this.pinY) / 10)), d = (y - this.pinY) / n;
    for (let s = 0; s < n; s++) { this.pinY += d; this.step1(d); }
    if (Math.abs(d * n) > 2) this.snd('rollpin', 0.22, rnd(0.93, 1.07));
  }
  private step1(d: number) {
    this.rot += d * 0.05; this.lean = clamp(this.lean + d * 0.02, -1, 1); const r = this.r, q = Math.abs(d);
    for (let i = 0; i < RN; i++) { const a = i / RN * TAU, s = Math.sin(a), y = 205 + s * r[i] * 116, near = Math.exp(-(((y - this.pinY) / 44) ** 2)); r[i] = Math.min(1, r[i] + q * near * (Math.max(0, s * Math.sign(d)) * 0.0042 + Math.abs(Math.cos(a)) * 0.0021)); }
    for (let i = 0; i < RN; i++) r[i] += ((r[(i + 1) % RN] + r[(i + RN - 1) % RN]) / 2 - r[i]) * 0.16;
  }
  move(p: Pt) { if (this.on) this.go(p.y); }
  update(dt: number) {
    this.bits.step(dt); this.lean *= Math.exp(-dt * 5); let m = 0; for (const v of this.r) m += v / RN; this.progress = clamp((m - 0.46) / 0.49);
    if (this.progress > 0.98) { let far = 0; for (let i = 0; i < RN; i++) { this.r[i] += (1 - this.r[i]) * Math.min(1, dt * 7); far = Math.max(far, 1 - this.r[i]); } if (far < 0.02) this.end(1); }
  }
  assist() { this.go(this.pinY > 205 ? 112 : 298); for (let i = 0; i < RN; i++) this.r[i] = Math.min(1, this.r[i] + 0.018); }
  draw(g: G) {
    counterTop(g); flour(g); g.setLineDash([8, 7]); ell(g, CX, 205, 140, 116, undefined, '#ff8fb1', 3); g.setLineDash([]);
    const th = 15 * (1 - this.progress) + 5, P = Array.from(this.r, (r, i): P2 => { const a = i / RN * TAU; return [CX + Math.cos(a) * r * 140, 205 + Math.sin(a) * r * 116]; }), m = lerp(0.46, 1, this.progress);
    shadow(g, CX + 4, 205 + th + 4, 160 * m, 134 * m, 0.28); g.save(); g.translate(0, th); g.beginPath(); soft(g, P); g.fillStyle = dark(this.c, 0.2); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); g.restore();
    g.beginPath(); soft(g, P); g.fillStyle = ball(g, CX, 200, 190 * m, 170 * m, this.c); g.fill(); g.save(); g.clip();
    // pressed flat behind the pin, a soft wave swelling up in front of it
    const y = this.pinY, s = this.lean >= 0 ? 1 : -1, a = clamp(Math.abs(this.lean) * 3); for (const [o, h, c] of [[s * 40, 22, `rgba(255,255,255,${0.7 * a})`], [s * 24, 15, `rgba(150,90,70,${0.26 * a})`]] as const) { const k = g.createLinearGradient(0, y + o - h, 0, y + o + h), clear = c.replace(/[\d.]+\)$/, '0)'); k.addColorStop(0, clear); k.addColorStop(0.5, c); k.addColorStop(1, clear); g.fillStyle = k; g.fillRect(20, y + o - h, 320, h * 2); }
    g.restore(); g.beginPath(); soft(g, P); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
    this.seen = y; shadow(g, CX, this.seen + 20, 150, 20, 0.34); g.save(); g.translate(CX, y); pin(g, this.rot); g.restore(); for (const q of [-1, 1]) paw(g, CX + q * 146, y, 1.2, q * 0.2); this.bits.draw(g);
  }
}

/* ───────── laminate: lift a side, lay it over, roll it out again ───────── */
const HH = 88, HW = 126, THIRD = HW * 2 / 3, SEG = 20;
interface Bend { x: number; z: number; a: number }
export class Laminate extends Scene {
  private c: string; private folds = 0; private n = 3; private side = 0; private k = 0; private vk = 0; private falling = false; private start: { x: number; y: number } | null = null; private roll = 0; private jig = { q: 0, v: 0 }; private wait = 0;
  constructor(h: Host, o: { color: string }) { super(h); this.c = o.color; this.tip = 'foldOver'; }
  private edge() { return this.side ? CX + HW : CX - HW; }
  guide(t: number) { if (this.side > 1 || this.falling) return null; const k = clamp((t % 1.8) / 1.3); return { x: lerp(this.edge(), CX + (this.side ? -34 : 34), k), y: 196 - Math.sin(k * Math.PI) * 40 }; }
  down(p: Pt) { if (this.side < 2 && !this.falling && Math.abs(p.x - this.edge()) < 84) { this.start = { x: p.x, y: p.y }; this.h.sfx('press', { pitch: 1.2 }); } }
  move(p: Pt) { if (!this.start) return; this.k = clamp((this.side ? this.start.x - p.x : p.x - this.start.x) / 150); if (this.k > 0.93) this.let(); }
  up() { if (this.start) this.let(); }
  private let() { this.start = null; if (this.k > 0.42) { this.falling = true; this.vk = 0.8; } }
  private land() {
    this.falling = false; this.jig.v = -7; this.h.sfx('fold', { pitch: 0.9 + this.side * 0.08 }); this.bits.puff(CX - 50, 262, '#fffaf0', 3); this.bits.puff(CX + 50, 262, '#fffaf0', 3);
    if (!this.side) { this.side = 1; this.k = 0; } else { this.folds++; this.side = 2; this.roll = 0; this.k = 1; if (this.folds >= this.n) { this.wait = 0.9; this.bits.spark(CX, 170, 10); } }
  }
  update(dt: number) {
    this.bits.step(dt); const j = this.jig; j.v += (-j.q * 260 - j.v * 11) * dt; j.q = clamp(j.q + j.v * dt, -0.3, 0.3);
    if (this.falling) { this.vk += 8 * dt; this.k += this.vk * dt; if (this.k >= 1) { this.k = 1; this.land(); } } else if (!this.start && this.side < 2 && this.k > 0) this.k *= Math.exp(-dt * 9);
    if (this.side === 2) {
      if (this.folds >= this.n) { if ((this.wait -= dt) <= 0) this.end(1); }
      else { const was = this.roll; this.roll += dt / 1.15; if (this.roll > 0.25 && this.roll < 0.9) this.snd('rollpin', 0.24, rnd(0.95, 1.05)); if (was < 1 && this.roll >= 1) { this.side = 0; this.k = 0; } }
    }
    this.progress = clamp((this.folds * 2 + (this.side === 1 ? 1 : 0)) / (this.n * 2)); this.tip = this.side === 2 ? (this.folds >= this.n ? 'nice' : 'rollOut') : 'foldOver';
  }
  assist() { if (this.side < 2 && !this.falling) { this.start = null; this.falling = true; this.vk = 1.4; } }

  /** the cross-section of a flap: it curls up at the free edge first, then bends over at the hinge */
  private bend(dir: number, k: number, z0: number, hinge: number): Bend[] {
    const L: Bend[] = [{ x: hinge, z: 0, a: 0 }], ds = THIRD / SEG, ramp = 0.16 + z0 * 0.008; let x = hinge, z = 0;
    for (let i = 1; i <= SEG; i++) { const u = i / SEG, a = Math.PI * ease(clamp(k * 1.5 - (1 - u) * 0.5)) * clamp(u / ramp); x += dir * Math.cos(a) * ds; z += Math.sin(a) * ds; L.push({ x, z: Math.max(z, a > 2.8 ? z0 : 0), a }); } return L;
  }
  private front(g: G, P: P2[], th: number) {
    // the cut side shows how many buttery layers there are by now
    const n = Math.min(9, 1 + this.folds * 2); g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); [...P].reverse().forEach(([x, y]) => g.lineTo(x, y + th)); g.closePath(); g.fillStyle = dark(this.c, 0.12); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.2; g.stroke();
    g.strokeStyle = '#ffdb70'; g.lineWidth = Math.max(1.1, th / n * 0.45); for (let i = 1; i <= n; i++) { g.beginPath(); P.forEach(([x, y], q) => { const Y = y + i / (n + 1) * th; if (q) g.lineTo(x, Y); else g.moveTo(x, Y); }); g.stroke(); }
  }
  private sheet(g: G, L: Bend[], th: number, up: number) {
    const top = (b: Bend): P2 => [b.x, 196 - HH - up - b.z * 0.85 - b.z * 0.06], bot = (b: Bend): P2 => [b.x, 196 + HH - up - b.z * 0.85 + b.z * 0.06];
    for (let i = 0; i < L.length - 1; i++) { const p = L[i], q = L[i + 1], t = Math.sin((p.a + q.a) / 2), over = Math.cos((p.a + q.a) / 2) < 0, a = top(p), b = top(q), c = bot(q), d = bot(p), o = q.x > p.x ? 0.7 : -0.7; g.beginPath(); g.moveTo(...a); g.lineTo(b[0] + o, b[1]); g.lineTo(c[0] + o, c[1]); g.lineTo(...d); g.closePath(); g.fillStyle = over ? mixc(lite(this.c, 0.42), '#b98050', t * 0.34) : mixc(lite(this.c, 0.22), '#b98050', t * 0.26); g.fill(); }
    this.front(g, L.map(bot), th); g.strokeStyle = INK; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath(); L.map(top).forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); const e = L[L.length - 1]; g.lineTo(...bot(e)); g.stroke();
    // the outer curve of the bend
    let m = L[0]; for (const b of L) if (Math.abs(b.x - L[0].x) > Math.abs(m.x - L[0].x) || (b.x - L[0].x) * (m.x - L[0].x) < 0 && b.a < 1.6) m = b; if (m !== e && e.a > 1.6) { const w = L.filter((b) => b.a <= 1.65).pop() ?? m; g.beginPath(); g.moveTo(...top(w)); g.lineTo(...bot(w)); g.stroke(); }
  }
  private slab(g: G, x0: number, x1: number, th: number, up = 0) {
    const y0 = 196 - HH - up, y1 = 196 + HH - up, w = (s: number) => 2.2 * Math.sin(s * 2.1 + 0.6); g.beginPath(); g.moveTo(x0 + 5, y0); g.quadraticCurveTo((x0 + x1) / 2, y0 + w(1) * 1.6, x1 - 5, y0); g.quadraticCurveTo(x1, y0, x1, y0 + 6); g.quadraticCurveTo(x1 + w(2), 196, x1, y1); g.lineTo(x0, y1); g.quadraticCurveTo(x0 + w(3), 196, x0, y0 + 6); g.quadraticCurveTo(x0, y0, x0 + 5, y0); g.closePath();
    g.fillStyle = ball(g, (x0 + x1) / 2, 180, 190, 150, this.c); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); this.front(g, [[x0, y1], [(x0 + x1) / 2, y1 + 1], [x1, y1]], th);
  }
  draw(g: G) {
    counterTop(g); flour(g); const th = 7 + this.folds * 2, L = CX - HW, j = this.jig.q; g.save(); g.translate(CX, 290); g.scale(1 - j * 0.12, 1 + j * 0.14); g.translate(-CX, -290);
    if (this.side === 2) {
      const e = this.folds >= this.n ? 0 : ease(clamp((this.roll - 0.12) / 0.74)), w = lerp(THIRD / 2, HW, e), t = lerp(th * 2.4, th, e); shadow(g, CX + 4, 212, w * 1.12 + 14, HH * 1.22, 0.24); this.slab(g, CX - w, CX + w, t, t - th); g.restore();
      if (this.folds < this.n && this.roll > 0.06) { const x = CX + Math.sin(clamp((this.roll - 0.12) / 0.74) * Math.PI * 3) * (w - 12); shadow(g, x + 8, 200, 34, 140, 0.26); g.save(); g.translate(x, 196); g.rotate(Math.PI / 2); pin(g, x * 0.05, 108); paw(g, -128, 0, 1.15, -1.57); paw(g, 128, 0, 1.15, -1.57); g.restore(); }
    } else {
      const right = this.side === 1, h1 = L + THIRD, h2 = L + THIRD * 2, z = th * 0.9; shadow(g, CX + 4 + (right ? 1 - this.k : this.k) * HW / 3, 212, HW * (1.2 - (right ? 1 + this.k : this.k) * 0.3), HH * 1.22, 0.22);
      this.slab(g, right ? h1 : L + (this.k > 0.002 ? THIRD : 0), right && this.k > 0.002 ? h2 : L + HW * 2, th);
      if (!this.folds && !right) { const k = g.createLinearGradient(0, 130, 0, 262); k.addColorStop(0, '#fff3b5'); k.addColorStop(1, '#ffdf73'); rr(g, h1 + 7, 124, THIRD - 14, 142, 10, k, 'rgba(200,150,60,.6)', 2); ell(g, CX - 16, 142, 14, 5, 'rgba(255,255,255,.7)', null); }
      const flap = (dir: number, k: number, z0: number, hinge: number) => { const B = this.bend(dir, k, z0, hinge), e = B[SEG], lift = Math.max(...B.map((b) => b.z)); if (lift > 6 && k < 0.99) shadow(g, (hinge + e.x) / 2, 206, Math.abs(e.x - hinge) * 0.7 + 16, HH * 1.05, 0.2); this.sheet(g, B, th, 0); return e; };
      if (right) flap(-1, 1, z, h1); const e = this.k > 0.002 ? flap(right ? 1 : -1, this.k, right ? z * 2 : z, right ? h2 : h1) : null; g.restore();
      if (e && !this.falling && this.start) { const y = 196 - e.z * 0.85; paw(g, e.x, y - 34, 1.2, right ? -1.2 : 1.2); paw(g, e.x, y + 34, 1.2, right ? -1.2 : 1.2); }
      if (this.k < 0.03) { const d = right ? -1 : 1, x = this.edge() + d * 30, o = Math.sin(this.t * 5) * 5 * d; g.strokeStyle = '#ff6f98'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 14 * d + o, 206); g.quadraticCurveTo(x + o, 180, x + 18 * d + o, 196); g.moveTo(x + 14 * d + o, 183); g.lineTo(x + 18 * d + o, 196); g.lineTo(x + 5 * d + o, 199); g.stroke(); }
    }
    this.bits.draw(g); text(g, `${this.folds}/${this.n}`, 326, 372, 20);
  }
}

/* ───────── roll up: the sheet winds round itself and grows thicker ───────── */
export class RollUp extends Scene {
  private c: string; private inner: string; private kind: 'sheet' | 'triangle'; private n: number; private dots?: string; private k = 0; private tilt = 0; private done0 = 0; private wait = -1; private fast = 0; private on = false; private hand = { x: CX, y: 316 }; private turn = 0; private jig = { q: 0, v: 0 }; private ready = 0.4;
  constructor(h: Host, o: { color: string; inner: string; kind: 'sheet' | 'triangle'; n?: number; dots?: string }) { super(h); this.c = o.color; this.inner = o.inner; this.kind = o.kind; this.n = o.n ?? 1; this.dots = o.dots; }
  private get top() { return this.kind === 'sheet' ? 62 : 56; }
  private y(k = this.k) { return lerp(312, this.top + 26, k); }
  private rad(k = this.k) { return this.kind === 'sheet' ? 13 + Math.sqrt(k) * 25 : 9 + k ** 0.75 * 35; }
  guide(t: number) { return { x: CX, y: lerp(320, 90, (t % 2) / 2) }; }
  down(p: Pt) { this.on = this.wait < 0 && Math.abs(p.y - this.y()) < 96; this.hand = { x: p.x, y: p.y }; if (this.on) { this.jig.v -= 3; this.h.sfx('press', { pitch: 1.2 }); } }
  up() { if (this.on) this.jig.v += 3; this.on = false; }
  move(p: Pt) { if (!this.on) return; this.hand = { x: p.x, y: p.y }; if (p.vy < -1700) { this.fast += 0.012; this.tip = 'gentle'; } else this.tip = 'nice'; }
  private wind(d: number) { this.k = clamp(this.k + d); this.turn += d * 226 / this.rad(); this.snd('fold', 0.22, 0.85 + this.k * 0.3); }
  update(dt: number) {
    this.bits.step(dt); const j = this.jig; j.v += (-j.q * 240 - j.v * 10) * dt; j.q = clamp(j.q + j.v * dt, -0.25, 0.25); this.ready = Math.min(1, this.ready + dt * 2.4);
    if (this.wait >= 0) {
      const was = this.wait; this.wait += dt; this.tilt *= Math.exp(-dt * 6); if (was < 0.45 && this.wait >= 0.45) { j.v = 4; this.bits.spark(CX, 190, 9); this.h.sfx('correct', { pitch: 1 + this.done0 * 0.1 }); }
      if (this.wait > 1.25) { this.done0++; if (this.done0 >= this.n) { this.done0 = this.n; this.end(1 - Math.min(0.5, this.fast)); } else { this.wait = -1; this.k = 0; this.turn = 0; this.ready = 0; } }
    } else {
      // the roll follows the hand, but dough only winds up so fast
      if (this.on) { const want = (this.y() - 2 - this.hand.y) / 226; if (want > 0) { const d = Math.min(want, dt * 1.15), u = clamp((this.hand.x - CX) / 120, -1, 1); this.wind(d); this.tilt = clamp(this.tilt - u * d * 0.55, -0.1, 0.1); } } this.tilt *= Math.exp(-dt * 0.8);
      if (this.k >= 1) { this.on = false; this.wait = 0; this.h.sfx('softLand'); }
    }
    this.progress = clamp((this.done0 + (this.wait > 1.25 ? 0 : this.k)) / this.n);
  }
  assist() { if (this.wait < 0) this.wind(0.17); }

  private side(y: number, s: number, w = 130) { return CX + s * (w + 2.6 * Math.sin(y * 0.045 + s) + 1.6 * Math.sin(y * 0.11)); }
  private outline(g: G, inset: number) { const T = this.top + inset, dy = (x: number) => Math.tan(this.tilt) * (x - CX), y = this.y(), P: P2[] = []; for (let i = 0; i <= 12; i++) { const Y = lerp(y, T + 7, i / 12); P.push([this.side(Y, -1, 130 - inset), Y + dy(CX - 130) * (1 - i / 12)]); } for (let i = 0; i <= 10; i++) P.push([lerp(CX - 122 + inset, CX + 122 - inset, i / 10), T + 2.4 * Math.sin(i * 1.3)]); for (let i = 0; i <= 12; i++) { const Y = lerp(T + 7, y, i / 12); P.push([this.side(Y, 1, 130 - inset), Y + dy(CX + 130) * (i / 12)]); } g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); }
  private flat(g: G) {
    const T = this.top, y = this.y(), r = this.rad(); shadow(g, CX + 4, (T + y) / 2 + 9, 150, (y - T) / 1.7 + 8, 0.22); g.save(); g.translate(0, 6); this.outline(g, 0); g.fillStyle = dark(this.c, 0.2); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); g.restore();
    this.outline(g, 0); g.fillStyle = vgrad(g, T, 330, lite(this.c, 0.3), this.c); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); g.save(); this.outline(g, 10); g.fillStyle = vgrad(g, T, 330, lite(this.inner, 0.25), this.inner); g.fill(); g.strokeStyle = dark(this.inner, 0.12); g.lineWidth = 1.6; g.stroke(); g.clip();
    for (let i = 0; i < 8; i++) { const Y = T + 24 + i * 33; for (const [o, c] of [[0, dark(this.inner, 0.1)], [3.5, 'rgba(255,255,255,.55)']] as const) { g.strokeStyle = c; g.globalAlpha = 0.55; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(CX - 110 + (i * 17) % 20, Y + o + 6); g.bezierCurveTo(CX - 40, Y + o - 12, CX + 30, Y + o + 12, CX + 108 - (i * 13) % 22, Y + o - 4); g.stroke(); } } g.globalAlpha = 1;
    if (this.dots) for (let i = 0; i < 20; i++) { const x = CX - 96 + (i % 5) * 48 + (Math.floor(i / 5) % 2) * 22 - 10 + (i * 7) % 9, Y = T + 34 + Math.floor(i / 5) * 56 + (i * 13) % 17; if (Y > y - r * 0.4) continue; ell(g, x + 1, Y + 7, 13, 6, 'rgba(120,70,80,.16)', null); this.sprite(g, 'ing:' + this.dots, x, Y, 30, (i % 5 - 2) * 0.35); } else { g.fillStyle = 'rgba(95,50,25,.34)'; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(CX - 118 + (i * 61) % 236, T + 14 + (i * 47) % 244, 1 + (i % 3) * 0.5, 0, TAU); g.fill(); } }
    // the sheet lifts and curls just before it disappears into the roll
    g.translate(CX, y); g.rotate(this.tilt); const k = g.createLinearGradient(0, -r - 34, 0, -r * 0.6); k.addColorStop(0, 'rgba(110,60,60,0)'); k.addColorStop(0.55, 'rgba(255,255,255,.28)'); k.addColorStop(1, 'rgba(110,60,60,.38)'); g.fillStyle = k; g.fillRect(-150, -r - 34, 300, 40); g.restore();
  }
  private log(g: G, y: number) {
    const r = this.rad() * (1 + this.jig.q * 0.4), hw = 130 * (1 - this.jig.q * 0.06), T = this.turn, puffy = (x: number, s: number) => s * r * (1 + 0.025 * Math.sin(x * 0.05 + T) + 0.02 * Math.sin(x * 0.021 + 1)); shadow(g, CX, y + r * 0.95, 156, r * 0.8, 0.34); g.save(); g.translate(CX, y); g.rotate(this.tilt);
    if (this.k > 0.04 && this.wait < 0) for (let i = 0; i < 13; i++) { const x = -112 + i * 18.6, q = 4 + 3 * Math.sin(i * 2.3 + T * 0.4); ell(g, x, -r * 0.92, 11, Math.max(2, q + this.k * 2), lite(this.inner, 0.25), dark(this.inner, 0.2), 1.4); }
    const body = () => { g.beginPath(); for (let i = 0; i <= 20; i++) { const x = lerp(-hw, hw, i / 20); if (i) g.lineTo(x, puffy(x, -1)); else g.moveTo(x, puffy(x, -1)); } g.quadraticCurveTo(hw + 6, 0, hw, puffy(hw, 1)); for (let i = 20; i >= 0; i--) { const x = lerp(-hw, hw, i / 20); g.lineTo(x, puffy(x, 1)); } g.quadraticCurveTo(-hw - 6, 0, -hw, puffy(-hw, -1)); g.closePath(); };
    body(); g.fillStyle = vgrad(g, -r, r, lite(this.c, 0.3), lite(this.c, 0.5), this.c, dark(this.c, 0.24)); g.fill(); g.save(); g.clip();
    for (let i = 0; i < 34; i++) { const a = ((i * 2.4 + T) % TAU + TAU) % TAU; if (a > Math.PI) continue; const s = Math.sin(a); g.fillStyle = i % 3 ? `rgba(150,95,60,${0.22 * s})` : `rgba(255,255,255,${0.75 * s})`; g.beginPath(); g.ellipse(-120 + (i * 71) % 240, Math.cos(a) * r, 4.5, 3 * s + 0.6, 0, 0, TAU); g.fill(); }
    const sa = ((T + 0.6) % TAU + TAU) % TAU; if (sa < Math.PI && this.wait >= 0) { g.strokeStyle = 'rgba(120,75,60,.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-hw, Math.cos(sa) * r); g.quadraticCurveTo(0, Math.cos(sa) * r + 4, hw, Math.cos(sa) * r); g.stroke(); } g.restore(); body(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
    for (const s of [-1, 1]) { const x = s * hw, rx = r * 0.46; ell(g, x, 0, rx, r, lite(this.c, 0.3)); const turns = 0.9 + this.k * 2.3, L = Math.ceil(turns * 22); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= L; i++) { const a = i / 22 * TAU, q = 0.86 - 0.8 * (i / L), A = -a * s - T * s; g.lineTo(x + Math.cos(A) * q * rx, Math.sin(A) * q * r); } g.strokeStyle = this.inner; g.lineWidth = Math.max(2, r / turns * 0.4); g.stroke(); g.strokeStyle = dark(this.inner, 0.2); g.globalAlpha = 0.35; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1; }
    g.restore();
  }
  /** one wrap of the triangle: thick in the middle, tapering to the tips; bend turns it into a crescent */
  private lens(g: G, w: number, r: number, bend: number) { const P: P2[] = [], c = (x: number) => bend * (Math.abs(x) / 118) ** 1.7 * 62, h = (x: number) => r * Math.max(0, 1 - (Math.abs(x) / w) ** 2.1) ** 0.62; for (let i = 0; i <= 26; i++) { const x = -Math.cos(i / 26 * Math.PI) * w; P.push([x, c(x) - h(x)]); } for (let i = 25; i > 0; i--) { const x = -Math.cos(i / 26 * Math.PI) * w; P.push([x, c(x) + h(x)]); } g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); }
  private triangle(g: G) {
    const T = this.top, y = this.y(), w = lerp(9, 122, (y - T) / 262), slant = Math.tan(this.tilt) * w, path = () => { g.beginPath(); g.moveTo(CX - 5, T + 3); g.quadraticCurveTo(CX, T - 4, CX + 5, T + 3); g.quadraticCurveTo(CX + w * 0.42, (T + y) / 2 + 6, CX + w, y + slant); g.lineTo(CX - w, y - slant); g.quadraticCurveTo(CX - w * 0.42, (T + y) / 2 + 6, CX - 5, T + 3); g.closePath(); };
    shadow(g, CX + 3, y - (y - T) * 0.3, w * 0.9, (y - T) * 0.5, 0.2); g.save(); g.translate(0, 5); path(); g.fillStyle = dark(this.c, 0.2); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(); g.restore(); path(); g.fillStyle = vgrad(g, T, 320, lite(this.c, 0.35), this.c); g.fill(); g.save(); g.clip(); g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const Y = T + 16 + i * 22; g.strokeStyle = 'rgba(255,205,95,.4)'; g.lineWidth = 5; g.beginPath(); g.moveTo(CX - 124, Y + 5); g.quadraticCurveTo(CX, Y - 7, CX + 124, Y + 5); g.stroke(); } const r = this.rad(), k = g.createLinearGradient(0, y - r - 30, 0, y - r * 0.5); k.addColorStop(0, 'rgba(110,60,60,0)'); k.addColorStop(0.55, 'rgba(255,255,255,.25)'); k.addColorStop(1, 'rgba(110,60,60,.34)'); g.fillStyle = k; g.fillRect(30, y - r - 30, 300, 40); g.restore(); path(); g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke();
  }
  private croissant(g: G, y: number, bend: number) {
    const N = 6, j = this.jig.q, r0 = this.rad(); shadow(g, CX, y + r0 * 0.9 + bend * 8, 128, r0 * 0.8 + bend * 8, 0.32); g.save(); g.translate(CX, y); g.rotate(this.tilt); g.scale(1 - j * 0.1, 1 + j * 0.4);
    for (let i = 0; i <= N; i++) { const t = i / N; if (t > this.k + 0.001) break; const f = i ? clamp((this.k - t) * N + 0.25) : 1, w = lerp(110, 19, t ** 0.9), r = lerp(this.rad(Math.max(0.42 * this.k, t - 1 / N)), this.rad(Math.max(0.42 * this.k, t)), f) * lerp(1, 0.9 + 0.1 * t, this.k); this.lens(g, w, r, bend); g.fillStyle = vgrad(g, -r, r + bend * 12, lite(this.c, 0.55), lite(this.c, 0.2), mixc(this.c, '#c98a55', 0.3)); g.fill(); g.save(); g.clip(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(235,180,80,.55)'; for (const s of [0.86, 0.72]) { this.lens(g, w * lerp(1, s, 0.55), r * s, bend); g.stroke(); } const k = g.createLinearGradient(w * 0.55, 0, w, 0); k.addColorStop(0, 'rgba(150,90,60,0)'); k.addColorStop(1, 'rgba(150,90,60,.18)'); g.fillStyle = k; g.fillRect(0, -60, w, 140); g.restore(); this.lens(g, w, r, bend); g.strokeStyle = INK; g.lineWidth = i ? 1.9 : 2.5; g.stroke(); }
    ell(g, -8, -r0 * 0.55, 12, 3.4, 'rgba(255,255,255,.75)', null); g.restore();
  }
  draw(g: G) {
    counterTop(g); flour(g); const e = this.wait >= 0 ? ease(clamp(this.wait / 0.5)) : 0, y = lerp(this.y(), 200, e), rock = this.wait > 0.45 ? Math.sin((this.wait - 0.45) * 17) * Math.exp(-(this.wait - 0.45) * 5) : 0;
    g.save(); g.globalAlpha = this.ready; g.translate(0, (1 - this.ready) * 26);
    if (this.kind === 'sheet') { if (this.k < 0.985) this.flat(g); if (this.wait >= 0) { const T = this.turn; this.turn = T - e * 3 + rock * 0.3; this.log(g, y + rock * 3); this.turn = T; } else this.log(g, y); }
    else { if (this.k < 0.985) this.triangle(g); this.croissant(g, y + rock * 3, this.wait >= 0 ? clamp((this.wait - 0.2) / 0.4) * (1 + rock * 0.2) : 0); }
    g.restore();
    if (this.on) { const c = Math.cos(this.tilt), s = Math.sin(this.tilt), hx = clamp(this.hand.x - CX, -60, 60); for (const o of [-34, 34]) { const x = hx + o; paw(g, CX + x * c, y + x * s + this.rad() * 0.2, 1.3, o * 0.006); } }
    this.bits.draw(g); if (this.n > 1) text(g, `${Math.min(this.done0 + (this.wait > 0.45 ? 1 : 0), this.n)}/${this.n}`, 330, 376, 19);
  }
}
