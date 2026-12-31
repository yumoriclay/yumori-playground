/** The last touches on a dessert: sauce from a squeeze bottle, then sprinkles, cocoa or sugar. */
import type { DessertLook } from '../lab/looks';
import { GRAIN, KISS_D, coats, dripPath, dripsOf, ropePath, shinePath, type Drip, type Surf } from '../lab/sauce';
import { CX, INK, TAU, clamp, counterTop, dark, ell, lerp, lite, rnd, rr, shadow, text, vgrad, type G } from './draw';
import { paw } from './pour';
import { Scene, type Host, type Pt } from './scene';

const K = 1.2, OY = 18;
interface Base {
  base: DessertLook['base']; surf: Surf;
  /** the dish without its cream and fruit, and just those (300×210 units) */
  under: string; over: string;
  cream: { x: number; y: number; s?: number }[];
}
export interface SauceOpt extends Base { sauces: [string, string, string][]; out: (id: string | null, pts: number[], w: number[]) => void }
export interface SprinkleOpt extends Base { kinds: [string, string][]; max: number; out: (kind: string, dots: number[]) => void }

const units = (p: { x: number; y: number }) => ({ x: p.x / K, y: (p.y - OY) / K });
export const panel = (g: G) => rr(g, 8, 306, 344, 88, 18, 'rgba(255,255,255,.94)');
/** the little cloth that wipes it off again */
export const CLOTH = { x: 326, y: 34 };
export function cloth(g: G, on: boolean) {
  if (!on) return; const { x, y } = CLOTH; ell(g, x, y, 21, 21, 'rgba(255,255,255,.95)', INK, 2); g.save(); g.translate(x, y); g.rotate(-0.15); rr(g, -11, -9, 22, 18, 4, '#bfe6f5', INK, 1.8); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-5, -8); g.lineTo(-5, 8); g.moveTo(5, -8); g.lineTo(5, 8); g.moveTo(-10, 0); g.lineTo(10, 0); g.stroke(); g.restore();
}

const MOST = 700;
export class Sauce extends Scene {
  private o: SauceOpt; private i = -1; private pts: number[] = []; private w: number[] = []; private len = 0; private cur = { x: CX, y: 120, a: 0 }; private pouring = false; private flow = 0; private drips = new Map<number, { d: Drip; k: number }>(); private stale = true; private rope: [Path2D, Path2D, Path2D] | null = null; private kiss: { p: Path2D }[]; private auto: { x: number; y: number }[] = []; private wide = 5; private still = 0; private many = 0;
  constructor(h: Host, o: SauceOpt) { super(h); this.o = o; this.canFinish = true; this.finishLabel = 'next'; this.tip = 'pickSauce'; this.kiss = o.cream.map((c) => { const p = new Path2D(); p.addPath(new Path2D(KISS_D), new DOMMatrix([c.s ?? 1, 0, 0, c.s ?? 1, c.x, c.y])); return { p }; }); this.cur = { x: o.surf.cx * K, y: o.surf.cy * K + OY, a: 0 }; }
  private get c() { return this.o.sauces[Math.max(0, this.i)][1]; }
  private spot(i: number) { return { x: CX + (i - (this.o.sauces.length - 1) / 2) * 68, y: 344 }; }
  guide(t: number) { if (this.i < 0) { const s = this.spot(Math.floor(t / 1.2) % this.o.sauces.length); return { x: s.x, y: s.y }; } const s = this.o.surf, k = (t % 2.4) / 2.4; return { x: (s.cx + (k * 2 - 1) * s.rx * 0.8) * K, y: (s.cy + Math.sin(k * 18) * s.ry * 0.5) * K + OY }; }
  private wipe() { if (!this.pts.length) return; this.pts = []; this.w = []; this.len = 0; this.drips.clear(); this.stale = true; this.auto = []; this.h.sfx('remove'); }
  down(p: Pt) {
    if (Math.hypot(p.x - CLOTH.x, p.y - CLOTH.y) < 28 && this.pts.length) { this.wipe(); return; }
    if (p.y > 300) { this.o.sauces.forEach((_, i) => { const s = this.spot(i); if (Math.hypot(s.x - p.x, s.y - p.y) < 40) { this.i = i; this.h.sfx('select'); } }); return; }
    if (this.i < 0) { this.i = 0; this.h.sfx('select'); }
    this.auto = []; this.cur.x = p.x; this.cur.y = p.y; this.begin();
  }
  up() { this.pouring = false; }
  private begin() { this.pouring = true; this.flow = 0; if (this.pts.length && this.pts[this.pts.length - 2] >= 0) { this.pts.push(-1, -1); this.w.push(0); } }
  private lay(dt: number) {
    if (this.len > MOST) { this.many = 1.4; return; }
    const s = this.o.surf, q = units(this.cur); let u = (q.x - s.cx) / s.rx, v = (q.y - s.cy) / s.ry; const r = Math.hypot(u, v); if (r > 1.35) { if (this.pts.length && this.pts[this.pts.length - 2] >= 0) { this.pts.push(-1, -1); this.w.push(0); } return; }
    if (r > 0.97) { u *= 0.97 / r; v *= 0.97 / r; } const x = s.cx + u * s.rx, y = s.cy + v * s.ry, n = this.pts.length, lx = n ? this.pts[n - 2] : -1, ly = n ? this.pts[n - 1] : -1;
    if (lx < 0) { this.pts.push(Math.round(x), Math.round(y)); this.w.push(4); this.wide = 4; this.still = 0; this.stale = true; return; }
    const d = Math.hypot(x - lx, y - ly);
    if (d < 4) { this.still += dt; if (this.still > 0.12 && this.w[this.w.length - 1] < 17) { this.w[this.w.length - 1] = Math.min(17, this.w[this.w.length - 1] + dt * 9); this.len += dt * 26; this.stale = true; } return; }
    // moved fast it stretches thin, slowly it lies thick
    const sp = d / Math.max(0.012, this.still + dt); this.still = 0; const want = clamp(9.4 - sp * 0.028, 3, 9); const m = Math.max(1, Math.ceil(d / 7));
    for (let i = 1; i <= m; i++) { this.wide += (want - this.wide) * 0.35; this.pts.push(Math.round(lerp(lx, x, i / m)), Math.round(lerp(ly, y, i / m))); this.w.push(Math.round(this.wide * 10) / 10); }
    this.len += d; this.stale = true;
  }
  assist() { if (this.i < 0) { this.i = 0; this.h.sfx('select'); } if (this.auto.length || this.len > MOST * 0.7) return; const s = this.o.surf, f = this.pts.length ? 1 : 0; for (let i = 0; i <= 70; i++) { const k = i / 70; this.auto.push({ x: (s.cx + (f ? Math.cos(k * TAU) * 0.72 : (k * 2 - 1) * 0.9) * s.rx) * K, y: (s.cy + (f ? Math.sin(k * TAU) * 0.72 : Math.sin(k * 26) * 0.66) * s.ry) * K + OY }); } this.cur.x = this.auto[0].x; this.cur.y = this.auto[0].y; this.begin(); }
  finish() { const any = this.pts.some((v) => v >= 0); this.o.out(any ? this.o.sauces[this.i][0] : null, any ? this.pts : [], any ? this.w : []); this.end(1); }
  update(dt: number) {
    this.bits.step(dt); this.many -= dt; const P = this.p, c = this.cur; let vx = 0;
    if (this.auto.length) { const n = this.auto.splice(0, 1)[0]; vx = (n.x - c.x) / dt; c.x = n.x; c.y = n.y; if (!this.auto.length) this.lay(dt); }
    else if (P && this.pouring) { const ox = c.x; c.x += (P.x - c.x) * Math.min(1, dt * 28); c.y += (P.y - c.y) * Math.min(1, dt * 28); vx = (c.x - ox) / dt; }
    const on = this.pouring && (!!P || this.auto.length > 0); if (!on) this.pouring = false; this.flow = clamp(this.flow + (on ? dt / 0.12 : -dt / 0.1)); c.a += (clamp(vx * 0.0007, -0.3, 0.3) - c.a) * Math.min(1, dt * 9);
    if (on && this.flow >= 1) { this.lay(dt); if (this.len < MOST) this.snd('squeeze', 0.2, 0.9 + this.flow * 0.08); }
    if (this.stale) { this.stale = false; this.rope = [new Path2D(ropePath(this.pts, this.w, 1.1)), new Path2D(ropePath(this.pts, this.w)), new Path2D(shinePath(this.pts, this.w))]; for (const d of dripsOf(this.o.base, this.o.surf, this.pts, this.w)) { const key = Math.round(d.x), old = this.drips.get(key); if (old) { old.k *= old.d.len / d.len; old.d = d; } else this.drips.set(key, { d, k: 0 }); } }
    for (const q of this.drips.values()) q.k = Math.min(1, q.k + dt * (0.25 + (1 - q.k) * 0.9));
    this.progress = clamp(this.len / 260) * 0.99; this.tip = this.many > 0 ? 'sauceFull' : this.i < 0 ? 'pickSauce' : this.len > 90 ? 'sauceMore' : 'pourSauce';
  }
  draw(g: G) {
    counterTop(g); const A = this.h.img(this.o.under), B = this.h.img(this.o.over), c = this.c; if (A) g.drawImage(A, 0, OY, 360, 252);
    g.save(); g.translate(0, OY); g.scale(K, K); const edge = dark(c, 0.32);
    for (const q of this.drips.values()) { g.fillStyle = edge; g.fill(new Path2D(dripPath(q.d, q.k, 0.9))); }
    if (this.rope) { g.fillStyle = edge; g.fill(this.rope[0]); }
    for (const q of this.drips.values()) { g.fillStyle = c; g.fill(new Path2D(dripPath(q.d, q.k))); const l = q.d.len * q.k; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.d.x + q.d.lean * l - q.d.w * 0.25, q.d.y + l * 0.75); g.lineTo(q.d.x + q.d.lean * l - q.d.w * 0.25, q.d.y + l * 0.95); g.stroke(); }
    if (this.rope) { g.fillStyle = c; g.fill(this.rope[1]); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.4; g.lineCap = 'round'; g.stroke(this.rope[2]); }
    g.restore(); if (B) g.drawImage(B, 0, OY, 360, 252);
    if (this.rope) { g.save(); g.translate(0, OY); g.scale(K, K); this.o.cream.forEach((q, i) => { if (!coats(this.pts, q)) return; g.save(); g.clip(this.kiss[i].p); g.translate(0, -11 * (q.s ?? 1)); g.fillStyle = edge; g.fill(this.rope![0]); g.fillStyle = c; g.fill(this.rope![1]); g.restore(); }); g.restore(); }
    // the thread and the bottle
    const { x, y } = this.cur, bx = x + this.cur.a * 40, by = y - 46; if (this.i >= 0 && y < 300) {
      if (this.flow > 0 && this.pouring && this.len <= MOST) { const Y = lerp(by, y, this.flow); g.strokeStyle = edge; g.lineCap = 'round'; g.lineWidth = 5; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx, (by + Y) / 2 + 6, lerp(bx, x, this.flow), Y); g.stroke(); g.strokeStyle = c; g.lineWidth = 3.2; g.stroke(); }
      this.bottle(g, bx, by, 1, c, this.cur.a + 0.35, this.pouring ? 1 : 0, true); }
    panel(g); this.o.sauces.forEach(([, k, name], i) => { const s = this.spot(i), on = i === this.i; shadow(g, s.x, s.y + 27, 18, 5, 0.2); this.bottle(g, s.x, s.y - 28 - (on ? 4 + Math.sin(this.t * 4) : 0), 0.62, k, Math.PI, 0, false, on); text(g, name, s.x, s.y + 38, 11); });
    cloth(g, this.pts.length > 0); this.bits.draw(g);
  }
  /** nozzle at (x,y), body above it when a = 0 */
  private bottle(g: G, x: number, y: number, s: number, c: string, a: number, sq: number, hand: boolean, on = false) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); const b = 21 - sq * 4; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-3, 0); g.lineTo(3, 0); g.lineTo(9, -22); g.lineTo(-9, -22); g.closePath(); g.fillStyle = '#fff7e6'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4 / Math.max(0.8, s); g.stroke(); rr(g, -15, -31, 30, 10, 4, '#fff', INK, 2.2);
    g.beginPath(); g.moveTo(-17, -31); g.bezierCurveTo(-b - 4, -44, -b, -62, -20, -84); g.quadraticCurveTo(0, -92, 20, -84); g.bezierCurveTo(b, -62, b + 4, -44, 17, -31); g.closePath(); const q = g.createLinearGradient(-20, 0, 20, 0); q.addColorStop(0, lite(c, 0.35)); q.addColorStop(0.5, c); q.addColorStop(1, dark(c, 0.16)); g.fillStyle = q; g.fill(); g.strokeStyle = on ? '#ff6f9c' : INK; g.lineWidth = (on ? 4 : 2.4) / Math.max(0.8, s); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-12, -74); g.lineTo(-13, -48); g.stroke(); rr(g, -8, -68, 18, 18, 9, 'rgba(255,255,255,.85)', null); if (hand) paw(g, 6, -52 + sq * 2, 1.25 + sq * 0.06, 0.2); g.restore();
  }
}

interface Fall { x: number; y: number; to: number; vx: number; vy: number; c: number; in: boolean; b: number }
export class Sprinkle extends Scene {
  private o: SprinkleOpt; private i = 0; private dots: number[] = []; private born: number[] = []; private air: Fall[] = []; private lost: { x: number; y: number; k: number; c: number }[] = []; private cur = { x: CX, y: 70, a: 0, va: 0 }; private dir = 0; private run = 0; private auto = 0; private many = 0; private puff: { x: number; y: number; k: number }[] = [];
  constructor(h: Host, o: SprinkleOpt) { super(h); this.o = o; this.canFinish = true; this.finishLabel = 'pretty'; this.tip = 'shakeOver'; this.cur.x = o.surf.cx * K; this.cur.y = o.surf.cy * K + OY - 78; }
  private get kind() { return this.o.kinds[this.i][0]; }
  private spot(i: number) { return { x: CX + (i - (this.o.kinds.length - 1) / 2) * 96, y: 344 }; }
  guide(t: number) { return { x: this.o.surf.cx * K + Math.sin(t * 9) * 34, y: this.o.surf.cy * K + OY - 20 }; }
  private clear() { this.dots = []; this.born = []; this.air = []; }
  down(p: Pt) {
    if (Math.hypot(p.x - CLOTH.x, p.y - CLOTH.y) < 28 && this.dots.length) { this.clear(); this.h.sfx('remove'); return; }
    if (p.y > 300) { this.o.kinds.forEach((_, i) => { const s = this.spot(i); if (Math.hypot(s.x - p.x, s.y - p.y) < 46 && i !== this.i) { this.i = i; this.clear(); this.h.sfx('select'); } }); return; }
    this.dir = 0; this.run = 0; this.auto = 0;
  }
  move(p: Pt) { if (p.y > 300) return; const s = Math.sign(p.vx); if (Math.abs(p.vx) < 60) return; if (s !== this.dir) { if (this.dir) this.shake(s); this.dir = s; this.run = 0; } else { this.run += Math.abs(p.vx) / 60; if (this.run > 26) { this.run = 0; this.shake(s, 2); } } }
  private count() { return this.dots.length / 2 + this.air.filter((a) => a.in).length; }
  private shake(d: number, n = this.kind === 'sprinkles' ? 5 : 7) {
    this.cur.va += d * 5; if (this.count() >= this.o.max) { this.many = 1.4; return; }
    const S = this.o.surf; for (let i = 0; i < n; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * (this.kind === 'sprinkles' ? 26 : 34), x = this.cur.x + Math.cos(a) * r, to = this.cur.y + 74 + Math.sin(a) * r * 0.5, vx = d * rnd(0, 46), y = this.cur.y + 22, T = Math.sqrt(Math.max(0.02, 2 * (to - y) / 900)); const q = units({ x: x + vx * T, y: to }); this.air.push({ x, y, to, vx, vy: 0, c: Math.floor(rnd(0, 10)), in: Math.hypot((q.x - S.cx) / S.rx, (q.y - S.cy) / S.ry) < 0.95, b: 0 }); }
    this.snd(this.kind === 'sprinkles' ? 'shaker' : 'sift', 0.13, rnd(0.92, 1.12)); if (this.kind !== 'sprinkles') this.puff.push({ x: this.cur.x, y: this.cur.y + 34, k: 0 });
  }
  assist() { this.auto = 1.1; }
  finish() { for (const a of this.air) if (a.in) this.land(a); this.o.out(this.kind, this.dots); this.end(1); }
  /** on cream it lies on the cream */
  private land(a: Fall) { const q = units({ x: a.x, y: a.to }); let y = q.y; for (const c of this.o.cream) { const s = c.s ?? 1, dx = (q.x - c.x) / (10 * s), dy = (q.y - c.y) / (7 * s); if (dx * dx + dy * dy < 1) y = c.y - (3 + (1 - Math.abs(dx)) * 13) * s; } this.dots.push(Math.round(q.x), Math.round(y)); this.born.push(this.t); }
  update(dt: number) {
    this.many -= dt; const c = this.cur, S = this.o.surf; c.va += (-c.a * 190 - c.va * 11) * dt; c.a = clamp(c.a + c.va * dt, -0.5, 0.5);
    if (this.auto > 0) { this.auto -= dt; const w = Math.sin(this.t * 22), s = Math.sign(Math.cos(this.t * 22)); c.x += (S.cx * K + Math.sin(this.t * 2.3) * S.rx * 0.6 * K + w * 14 - c.x) * Math.min(1, dt * 14); c.y += (S.cy * K + OY - 74 + Math.sin(this.t * 3.1) * S.ry * 0.5 * K - c.y) * Math.min(1, dt * 12); if (s !== this.dir) { this.dir = s; this.shake(s); } }
    else if (this.p && this.p.y < 300) { c.x += (this.p.x - c.x) * Math.min(1, dt * 26); c.y += (this.p.y - 56 - c.y) * Math.min(1, dt * 26); }
    this.air = this.air.filter((a) => { a.vy += 900 * dt; a.x += a.vx * dt; a.y += a.vy * dt; if (a.y < a.to) return true; if (this.kind === 'sprinkles' && a.b < 1 && a.vy > 200) { a.b++; a.y = a.to; a.vy *= -0.24; return true; } if (a.in) this.land(a); else if (this.lost.length < 40) this.lost.push({ x: a.x, y: a.to, k: 0, c: a.c }); return false; });
    this.lost = this.lost.filter((q) => { q.k += dt; q.y += dt * 260 * q.k; return q.k < 0.5; }); this.puff = this.puff.filter((q) => (q.k += dt * 1.6) < 1);
    const n = this.count(); this.progress = clamp(n / 20) * 0.99; this.tip = this.many > 0 ? 'sprinkleFull' : n > 10 ? 'sprinkleMore' : 'shakeOver';
  }
  private grain(g: G, x: number, y: number, i: number, s = 1, spin = 0) { const C = GRAIN[this.kind], c = C[i % C.length]; if (this.kind === 'sprinkles') { g.save(); g.translate(x, y); g.rotate((i * 47) % 180 * Math.PI / 180 + spin); g.fillStyle = 'rgba(107,74,90,.22)'; g.beginPath(); g.roundRect(-3, -0.2, 6, 2.6, 1.3); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(-3 * s, -1.2 * s, 6 * s, 2.4 * s, 1.2 * s); g.fill(); g.restore(); } else { g.fillStyle = c; g.beginPath(); g.arc(x, y, 1.6 * s, 0, TAU); g.fill(); } }
  draw(g: G) {
    counterTop(g); const A = this.h.img(this.o.under), B = this.h.img(this.o.over); if (A) g.drawImage(A, 0, OY, 360, 252);
    g.save(); g.translate(0, OY); g.scale(K, K); for (let i = 0; i < this.born.length; i++) { const k = clamp((this.t - this.born[i]) / 0.16); this.grain(g, this.dots[i * 2], this.dots[i * 2 + 1], i, 1 + (1 - k) * 0.4); } g.restore();
    if (B) g.drawImage(B, 0, OY, 360, 252);
    for (const a of this.air) { g.save(); g.translate(a.x, a.y); g.scale(K, K); this.grain(g, 0, 0, a.c, 1, this.t * 9); g.restore(); } for (const q of this.lost) { g.globalAlpha = 1 - q.k * 2; this.grain(g, q.x, q.y, q.c, K); g.globalAlpha = 1; }
    for (const q of this.puff) { g.globalAlpha = 0.22 * (1 - q.k); ell(g, q.x, q.y + q.k * 26, 24 + q.k * 20, 12 + q.k * 12, GRAIN[this.kind][0], null); g.globalAlpha = 1; }
    const { x, y, a } = this.cur; this.jar(g, x, y, a, 1, this.kind, true);
    panel(g); this.o.kinds.forEach(([k, name], i) => { const s = this.spot(i), on = i === this.i; shadow(g, s.x, s.y + 24, 24, 6, 0.2); if (on) ell(g, s.x, s.y - 2, 36, 32, '#ffe3ec', null); this.jar(g, s.x, s.y - (on ? 3 + Math.sin(this.t * 4) : 0), 0, 0.68, k, false); text(g, name, s.x, s.y + 38, 11, on ? '#e0527f' : undefined); });
    cloth(g, this.dots.length > 0); this.bits.draw(g);
  }
  /** a shaker held upside down, or a sieve */
  private jar(g: G, x: number, y: number, a: number, s: number, kind: string, held: boolean) {
    const C = GRAIN[kind]; g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
    if (kind === 'sprinkles') {
      g.rotate((held ? Math.PI : 0) + a); rr(g, -19, -22, 38, 48, 9, 'rgba(255,255,255,.92)', INK, 2.4); g.save(); g.beginPath(); g.roundRect(-17, -20, 34, 44, 8); g.clip(); for (let i = 0; i < 26; i++) { g.save(); g.translate(-14 + (i * 11) % 29, (held ? -16 : -6) + (i * 7) % 28); g.rotate(i * 1.3); g.fillStyle = C[i % C.length]; g.fillRect(-3, -1.3, 6, 2.6); g.restore(); } g.restore(); rr(g, -21, -34, 42, 14, 6, vgrad(g, -34, -20, '#ffb3c8', '#e87a9f'), INK, 2.2); g.fillStyle = INK; for (const q of [-9, 0, 9]) { g.beginPath(); g.arc(q, -34, 1.7, 0, TAU); g.fill(); } if (held) paw(g, 16, 6, 1.2, Math.PI);
    } else {
      g.rotate(a); rr(g, 32, -6, 62, 12, 6, vgrad(g, -6, 6, '#ffb3c8', '#e87a9f'), INK, 2.2); g.beginPath(); g.moveTo(-36, -4); g.bezierCurveTo(-32, 28, 32, 28, 36, -4); g.closePath(); g.fillStyle = 'rgba(214,222,238,.9)'; g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(120,130,160,.45)'; g.lineWidth = 1; for (let i = -36; i <= 36; i += 6) { g.beginPath(); g.moveTo(i, -6); g.lineTo(i, 26); g.moveTo(-36, i); g.lineTo(36, i); g.stroke(); } g.restore(); g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-36, -4); g.bezierCurveTo(-32, 28, 32, 28, 36, -4); g.stroke(); ell(g, 0, -4, 36, 9, '#eef2fa', INK, 2.4); ell(g, 0, -6, 28, 6, C[0], kind === 'sugar' ? '#d9cfe2' : dark(C[0], 0.25), 1.4); ell(g, -4, -10, 15, 6, lite(C[0], 0.12), null); if (held) paw(g, 74, 0, 1.2, 1.4);
    }
    g.restore();
  }
}
