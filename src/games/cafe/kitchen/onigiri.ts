/** Onigiri by hand: wet hands, warm rice, a filling, three firm squeezes, the grill, nori and sesame. */
import { FILL, grainPath, noriPath, peekPath, reach, ricePath, sizeOf } from '../lab/rice';
import { CX, INK, TAU, ball, clamp, counterTop, dark, ell, hgrad, lerp, lite, mixc, rnd, rr, shadow, steam, text, tool, vgrad, type G } from './draw';
import { CLOTH, cloth, panel } from './drizzle';
import { paw } from './pour';
import { Scene, type Host, type Pt } from './scene';

const S = 1.72, CY = 176;
interface Fill { id: string; x: number; y: number }
/** the one onigiri every stage works on (places in picture units) */
export class Oni {
  scoops = 0; wet = false; sticky = false; fill: Fill[] = []; hits: number[] = []; cover = 0; sides: [number, number] = [0, 0]; fresh = true; sauce = 0; nori = false; seeds: number[] = [];
  get size() { return sizeOf(this.scoops); }
  get shape() { return this.hits.reduce((a, b) => a + b, 0) / 3; }
  get grilled() { return this.fresh ? 0 : clamp((this.sides[0] + this.sides[1]) / 1.4); }
  private key = ''; private p: Path2D[] = [];
  private paths(shape: number, size: number) { const k = `${shape.toFixed(2)}|${size.toFixed(2)}`; if (k !== this.key) { this.key = k; this.p = [new Path2D(ricePath(shape, size)), new Path2D(grainPath(shape, size, 1)), new Path2D(grainPath(shape, size, 0))]; } return this.p; }
  /** set the pen to picture units, the onigiri's middle at (x,y) */
  into(g: G, x: number, y: number, s = S) { g.translate(x, y); g.scale(s, s); g.translate(-150, -116); }
  body(g: G, o: { shape?: number; size?: number; brown?: number; dent?: number; peek?: boolean } = {}) {
    const shape = o.shape ?? this.shape, size = o.size ?? this.size; if (size <= 0.05) return; const [P, lo, hi] = this.paths(shape, size), b = o.brown ?? 0, c = mixc(mixc('#fffdf6', '#e0a864', clamp(b * 0.85)), '#6b432c', clamp((b - 1.05) * 1.6));
    g.save(); g.translate(0, 5); g.fillStyle = dark(c, 0.24); g.fill(P); g.strokeStyle = INK; g.lineWidth = 1.7; g.stroke(P); g.restore(); g.fillStyle = ball(g, 150, 112, 70 * size, 66 * size, mixc(c, '#fff6e4', 0.2)); g.fill(P); g.save(); g.clip(P); g.lineCap = 'round';
    if (o.dent) { ell(g, 150, 116, 27 * size * o.dent, 22 * size * o.dent, 'rgba(200,160,130,.28)', null); ell(g, 150, 119, 23 * size * o.dent, 18 * size * o.dent, 'rgba(200,160,130,.18)', null); }
    g.strokeStyle = dark(c, 0.2); g.lineWidth = 3.4; g.globalAlpha = 0.55; g.stroke(lo); g.globalAlpha = 1; g.strokeStyle = lite(c, 0.55); g.lineWidth = 3; g.stroke(hi);
    if (b > 0.25) { g.strokeStyle = mixc(c, '#5a3020', 0.55); g.globalAlpha = clamp((b - 0.25) * 1.3, 0, 0.75); g.lineWidth = 4.2; for (const k of [-24, -4, 16, 36]) { g.beginPath(); g.moveTo(150 + k - 34, 150); g.lineTo(150 + k + 16, 60); g.stroke(); } g.globalAlpha = 1; } g.restore();
    g.strokeStyle = INK; g.lineWidth = 1.7; g.lineJoin = 'round'; g.stroke(P); if (o.peek && this.fill[0]) { const q = new Path2D(peekPath(size)), f = FILL[this.fill[0].id]; g.fillStyle = f; g.fill(q); g.strokeStyle = dark(f, 0.5); g.lineWidth = 1.3; g.stroke(q); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(146, 116 - 36 * size, 4, 1.6, -0.2, 0, TAU); g.fill(); }
  }
  glaze(g: G, a: number) { if (a <= 0) return; g.save(); const P = this.paths(this.shape, this.size)[0]; g.clip(P); g.globalAlpha = 0.42 * a; g.fillStyle = '#8a4a20'; g.fillRect(60, 20, 180, 180); ell(g, 150 - 13 * this.size, 116 - 12 * this.size, 5, 13, `rgba(255,255,255,${0.3 * a})`, null); g.restore(); }
  band(g: G) { const q = new Path2D(noriPath(this.size)); noriFill(g, q); }
  sesame(g: G) { for (let i = 0; i < this.seeds.length; i += 2) seed(g, this.seeds[i], this.seeds[i + 1], i / 2); }
  whole(g: G) { this.body(g, { brown: this.grilled, peek: true }); this.glaze(g, this.sauce); if (this.nori) this.band(g); this.sesame(g); }
}
const noriFill = (g: G, q: Path2D, under = false) => { g.fillStyle = under ? '#3f6350' : '#2c4738'; g.fill(q); g.save(); g.clip(q); g.strokeStyle = 'rgba(160,205,170,.2)'; g.lineWidth = 0.9; for (let i = -10; i < 26; i++) { g.beginPath(); g.moveTo(90 + i * 8, 40); g.lineTo(130 + i * 8, 260); g.stroke(); } g.restore(); g.strokeStyle = '#1d2f27'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke(q); };
const seed = (g: G, x: number, y: number, i: number) => { g.save(); g.translate(x, y); g.rotate(i * 1.9); ell(g, 0.4, 0.6, 2.3, 1.3, 'rgba(60,30,30,.25)', null); ell(g, 0, 0, 2.2, 1.25, i % 3 ? '#fff3cf' : '#3a2a2e', i % 3 ? '#c9a05e' : null, 0.5); g.restore(); };
function board(g: G) { counterTop(g, '#f3e3cf'); shadow(g, CX + 4, CY + 14, 178, 134, 0.24); rr(g, 22, 64, 316, 228, 24, vgrad(g, 64, 292, '#edc692', '#dba968')); rr(g, 30, 71, 300, 212, 19, undefined, 'rgba(255,255,255,.35)', 2.5); g.strokeStyle = 'rgba(150,90,45,.18)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(34, 94 + i * 33); g.bezierCurveTo(120, 86 + i * 34, 230, 104 + i * 32, 326, 92 + i * 34); g.stroke(); } }
const clump = (g: G, x: number, y: number, r: number, seedN = 0) => { ell(g, x, y + 3, r, r * 0.8, '#e2cdb8', INK, 2); ell(g, x, y, r, r * 0.8, ball(g, x, y, r * 1.3, r, '#fffaf0'), INK, 2); g.lineCap = 'round'; for (let i = 0; i < 16; i++) { const a = i * 2.4 + seedN, q = Math.sqrt((i + 0.5) / 16) * r * 0.82, X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q * 0.78; g.strokeStyle = 'rgba(200,165,135,.7)'; g.lineWidth = 4; g.beginPath(); g.moveTo(X - 2, Y + 1.4); g.lineTo(X + 2, Y + 1.4 + Math.sin(i) * 2); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(X - 2, Y); g.lineTo(X + 2, Y + Math.sin(i) * 2); g.stroke(); } };

/* ───────── rice: wet your hands, then bring warm rice to the board ───────── */
export class ScoopRice extends Scene {
  private q: Oni; private hold: { x: number; y: number } | null = null; private wash = 0; private air: { x: number; y: number; vy: number }[] = []; private size = 0; private v = 0; private stuck = 0; private note = 0; private drip = 0; private walk: { k: number; wet: boolean } | null = null;
  constructor(h: Host, o: { oni: Oni }) { super(h); this.q = o.oni; this.finishLabel = 'next'; this.tip = 'wetHands'; }
  guide(t: number) { if (!this.q.wet && !this.q.scoops) return { x: 82, y: 330 + Math.sin(t * 6) * 6 }; const k = clamp((t % 1.9) / 1.2); return { x: lerp(268, CX, k), y: lerp(332, CY, k) }; }
  private dip() { if (this.wash > 0) return; this.wash = 1; this.h.sfx('dip'); }
  down(p: Pt) { if (p.y < 290) return; if (p.x < 160) this.dip(); else if (p.x > 190 && this.q.scoops + this.air.length < 5 && this.wash < 0.4) this.take(p.x, p.y); }
  private take(x: number, y: number) { this.hold = { x, y }; this.h.sfx('rice'); if (!this.q.wet && !this.q.sticky) { this.q.sticky = true; } if (!this.q.wet) { this.stuck = Math.min(1, this.stuck + 0.4); this.note = 2.4; } }
  up() { const h = this.hold; if (!h) return; this.hold = null; const P = this.p; if (P && P.y > 296) this.walk = { k: 0, wet: false }; else this.air.push({ x: clamp(h.x, 110, 250), y: Math.min(h.y, 250), vy: 30 }); }
  assist() { if (!this.q.wet && !this.q.scoops) this.dip(); else if (this.q.scoops + this.air.length < 3) { this.hold = null; this.walk = { k: 0, wet: false }; if (!this.q.wet) this.q.sticky = true; } }
  finish() { const q = this.q; for (const _ of this.air) q.scoops = Math.min(5, q.scoops + 1); this.end(clamp((q.sticky ? 0.75 : 1) - Math.abs(q.scoops - 3) * 0.15, 0.4)); }
  update(dt: number) {
    const q = this.q; this.bits.step(dt); this.note -= dt; if (this.wash > 0) { const a = this.wash; this.wash -= dt * 1.1; if (a > 0.6 && this.wash <= 0.6) { q.wet = true; this.stuck = 0; this.bits.splash(66, 322, '#cdeafc', 8, 70); this.bits.splash(100, 322, '#cdeafc', 8, 70); this.h.sfx('drip'); } if (this.wash <= 0) this.drip = 2.5; } this.drip -= dt;
    if (this.drip > 0 && Math.random() < dt * 9) this.bits.add({ x: this.hands().x + rnd(-10, 10), y: this.hands().y + 14, vx: 0, vy: 20, r: 2.4, c: '#a9dcf7', life: 0.5, g: 500 });
    if (this.hold && this.p) { this.hold.x += (this.p.x - this.hold.x) * Math.min(1, dt * 22); this.hold.y += (this.p.y - 12 - this.hold.y) * Math.min(1, dt * 22); }
    if (this.walk && (this.walk.k += dt * 2.2) >= 1) { this.walk = null; this.air.push({ x: CX + rnd(-16, 16), y: 120, vy: 40 }); }
    this.air = this.air.filter((c) => { c.vy += 900 * dt; c.y += c.vy * dt; if (c.y < CY - 8) return true; q.scoops = Math.min(5, q.scoops + 1); this.v += 3.4; this.h.sfx('rice', { pitch: rnd(0.9, 1.1) }); this.bits.puff(c.x, CY, '#ffffff', 3); return false; });
    this.v += ((q.size - this.size) * 190 - this.v * 13) * dt; this.size += this.v * dt; this.canFinish = q.scoops >= 2 && !this.hold && !this.air.length && !this.walk; this.progress = clamp(q.scoops / 3) * 0.99;
    this.tip = this.note > 0 ? 'stickyHands' : !q.scoops ? (q.wet ? 'takeRice' : 'wetHands') : q.scoops < 3 ? 'moreRice' : q.scoops === 3 ? 'exact' : 'bigRice';
  }
  private hands() { if (this.hold) return { x: this.hold.x, y: this.hold.y - 16 }; if (this.walk) { const k = this.walk.k; return { x: lerp(268, CX, k), y: lerp(310, 110, k) - Math.sin(k * Math.PI) * 20 }; } return { x: 180, y: 268 }; }
  draw(g: G) {
    const q = this.q; board(g); if (this.size > 0.05) { shadow(g, CX + 3, CY + 12, 92 * this.size, 78 * this.size, 0.24); g.save(); q.into(g, CX, CY); q.body(g, { shape: 0, size: this.size }); g.restore(); steam(g, CX, CY - 30, this.t, 0.55); } for (const c of this.air) { shadow(g, c.x, CY + 14, 40, 26, 0.16); clump(g, c.x, c.y, 36, c.x); }
    // the water bowl and the wooden rice tub
    shadow(g, 84, 372, 82, 20, 0.28); ell(g, 82, 326, 70, 26, '#fff'); ell(g, 82, 328, 60, 20, '#bfe6fa', '#8fc4e4', 1.6); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; for (let i = 0; i < 2; i++) { const k = (this.t * 0.5 + i * 0.5) % 1; g.globalAlpha = 1 - k; g.beginPath(); g.ellipse(82, 328, 12 + k * 44, 4 + k * 14, 0, 0, TAU); g.stroke(); } g.globalAlpha = 1;
    const w = this.wash; if (w > 0) { const d = Math.sin(clamp((1 - w) / 0.9) * Math.PI) * 26; g.save(); g.beginPath(); g.rect(0, 0, 360, 338); g.clip(); paw(g, 64, 300 + d, 1.35, 0.3); paw(g, 100, 300 + d, 1.35, -0.3); g.restore(); }
    g.beginPath(); g.moveTo(12, 326); g.bezierCurveTo(16, 378, 44, 390, 62, 390); g.lineTo(102, 390); g.bezierCurveTo(120, 390, 148, 378, 152, 326); g.bezierCurveTo(140, 360, 24, 360, 12, 326); g.fillStyle = hgrad(g, 12, 152, '#fff', '#cfe0f2', '#f2f7fc'); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
    shadow(g, 270, 378, 90, 20, 0.28); ell(g, 268, 322, 78, 27, '#e3b377'); ell(g, 268, 322, 69, 22, '#c98f54', null); for (const [x, y, r] of [[226, 318, 27], [268, 310, 34], [310, 318, 27], [248, 326, 27], [290, 327, 27]]) clump(g, x, y, r, x); g.beginPath(); g.moveTo(190, 322); g.lineTo(198, 384); g.quadraticCurveTo(268, 402, 338, 384); g.lineTo(346, 322); g.bezierCurveTo(330, 356, 206, 356, 190, 322); g.fillStyle = hgrad(g, 190, 346, '#f0c48f', '#d99f63', '#ecbb82'); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); g.strokeStyle = '#ffb3c8'; g.lineWidth = 7; g.beginPath(); g.moveTo(196, 366); g.quadraticCurveTo(268, 386, 340, 366); g.stroke(); steam(g, 268, 296, this.t + 1, 0.5);
    const h = this.hands(); if (this.hold || this.walk) clump(g, h.x, h.y + 18, 30); if (w <= 0) { const a = this.hold || this.walk ? 20 : 30; for (const k of [-1, 1]) { paw(g, h.x + k * a, h.y + 4, 1.35, -k * 0.35); if (this.stuck) { g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 3.6; for (let i = 0; i < 9 * this.stuck; i++) { const X = h.x + k * a + Math.cos(i * 2.2) * 13, Y = h.y + 4 + Math.sin(i * 2.2) * 10; g.beginPath(); g.moveTo(X - 2, Y); g.lineTo(X + 2, Y + 1.5); g.stroke(); } } if (q.wet) { ell(g, h.x + k * a - 6, h.y + 2, 2.4, 3, '#a9dcf7', null); ell(g, h.x + k * a + 7, h.y - 3, 2, 2.6, '#a9dcf7', null); } } }
    this.bits.draw(g); text(g, `${q.scoops}/3`, 322, 40, 20);
  }
}

/* ───────── filling: chopsticks into the little hollow ───────── */
const wob = (i: number) => Math.abs(Math.sin(i * 78.233) * 43758.5) % 1;
function heap(g: G, id: string, x: number, y: number, s: number) {
  g.save(); g.translate(x, y); g.scale(s, s); const c = FILL[id]; ell(g, 1, 5, 15, 9, 'rgba(110,60,60,.18)', null);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(1 - i / 9) * 10, X = Math.cos(a) * r, Y = Math.sin(a) * r * 0.62 - i * 0.7; g.save(); g.translate(X, Y); g.rotate(a);
    if (id === 'redBean') ell(g, 0, 0, 5, 3.8, ball(g, 0, 0, 6, 5, i % 2 ? '#8a4a4a' : '#9c5656'), '#542a2e', 1.1);
    else if (id === 'cheese') rr(g, -4.4, -4, 9, 8, 1.8, i % 2 ? '#ffe07a' : '#ffd04a', '#b98a2c', 1.1);
    else if (id === 'mushroom') { g.beginPath(); g.moveTo(-6, 0); g.bezierCurveTo(-6, -7, 6, -7, 6, 0); g.lineTo(2, 0.6); g.lineTo(2, 5); g.lineTo(-2, 5); g.lineTo(-2, 0.6); g.closePath(); g.fillStyle = i % 2 ? '#cfa07c' : '#b98a6a'; g.fill(); g.strokeStyle = '#6d4632'; g.lineWidth = 1.1; g.stroke(); }
    else { g.beginPath(); g.moveTo(-7, 1); g.bezierCurveTo(-5, -6, 4, -5, 7, -1 + wob(i) * 2); g.bezierCurveTo(5, 4, -4, 6, -7, 1); g.fillStyle = i % 2 ? c : lite(c, 0.28); g.fill(); g.strokeStyle = dark(c, 0.42); g.lineWidth = 1.1; g.stroke(); if (id === 'salmon') { g.strokeStyle = 'rgba(255,240,230,.9)'; g.lineWidth = 1.2; for (const k of [-3, 1]) { g.beginPath(); g.moveTo(k, -3); g.lineTo(k + 1.5, 2.6); g.stroke(); } } }
    g.restore(); } g.restore();
}
export class FillRice extends Scene {
  private q: Oni; private kinds: [string, string][]; private hold: { id: string; x: number; y: number } | null = null; private air: (Fill & { z: number; v: number })[] = []; private bob = 0;
  constructor(h: Host, o: { oni: Oni; kinds: [string, string][] }) { super(h); this.q = o.oni; this.kinds = o.kinds; this.finishLabel = 'next'; this.tip = 'fillRice'; }
  private spot(i: number) { return { x: 46 + i * 67, y: 340 }; }
  private pos(f: { x: number; y: number }) { return { x: CX + (f.x - 150) * S, y: CY + (f.y - 116) * S }; }
  guide(t: number) { const k = clamp((t % 1.9) / 1.2); return { x: lerp(this.spot(0).x, CX, k), y: lerp(336, CY, k) }; }
  down(p: Pt) {
    if (p.y > 300) { const i = this.kinds.findIndex((_, k) => Math.abs(this.spot(k).x - p.x) < 34); if (i >= 0) { this.hold = { id: this.kinds[i][0], x: p.x, y: p.y }; this.h.sfx('pickup', { pitch: 1.1 }); } return; }
    const i = this.q.fill.findIndex((f) => { const q = this.pos(f); return Math.hypot(q.x - p.x, q.y - p.y) < 30; }); if (i >= 0) { const f = this.q.fill.splice(i, 1)[0]; this.hold = { id: f.id, x: p.x, y: p.y }; this.h.sfx('pickup', { pitch: 1.1 }); }
  }
  private put(id: string, x: number, y: number) { const q = this.q; q.fill = q.fill.filter((f) => f.id !== id); if (q.fill.length + this.air.length >= 2) q.fill.shift(); this.air = this.air.filter((a) => a.id !== id); this.air.push({ id, x: clamp(150 + (x - CX) / S, 124, 176), y: clamp(116 + (y - CY) / S, 98, 136), z: 34, v: 0 }); }
  up() { const h = this.hold; if (!h) return; this.hold = null; const P = this.p; if (P && P.y > 300) { this.put(h.id, CX + (this.q.fill.length ? 16 : 0), CY); return; } if (Math.hypot(h.x - CX, h.y - CY) < 100) this.put(h.id, h.x, h.y); else this.h.sfx('remove'); }
  assist() { if (!this.q.fill.length && !this.air.length) this.put(this.kinds[0][0], CX, CY); }
  finish() { for (const a of this.air) this.q.fill.push({ id: a.id, x: a.x, y: a.y }); const f = this.q.fill; this.end(f.length ? clamp(1 - f.reduce((a, k) => a + Math.max(0, Math.hypot(k.x - 150, k.y - 116) - 9), 0) / f.length / 60, 0.4) : 0.5); }
  update(dt: number) { this.bits.step(dt); this.bob = Math.max(0, this.bob - dt * 3); if (this.hold && this.p) { this.hold.x += (this.p.x - this.hold.x) * Math.min(1, dt * 22); this.hold.y += (this.p.y - 14 - this.hold.y) * Math.min(1, dt * 22); } this.air = this.air.filter((a) => { a.v += 500 * dt; a.z -= a.v * dt; if (a.z > 0) return true; this.q.fill.push({ id: a.id, x: a.x, y: a.y }); this.bob = 1; this.h.sfx('softLand'); return false; }); const n = this.q.fill.length; this.canFinish = n > 0 && !this.hold && !this.air.length; this.progress = n ? 0.99 : 0; this.tip = n ? 'fillMore' : 'fillRice'; }
  draw(g: G) {
    const q = this.q; board(g); const b = Math.sin(this.bob * 10) * this.bob * 0.03; shadow(g, CX + 3, CY + 12, 92 * q.size, 78 * q.size, 0.24); g.save(); q.into(g, CX, CY); g.translate(150, 116); g.scale(1 + b, 1 - b); g.translate(-150, -116); q.body(g, { shape: 0, dent: 1 }); for (const f of [...q.fill].sort((a, c) => a.y - c.y)) heap(g, f.id, f.x, f.y, 0.92); g.restore();
    for (const a of this.air) { const s = this.pos(a); shadow(g, s.x, s.y + 6, 26, 16, 0.2); heap(g, a.id, s.x, s.y - a.z, S * 0.92); }
    panel(g); this.kinds.forEach(([id, name], i) => { const s = this.spot(i), on = q.fill.some((f) => f.id === id); if (on) rr(g, s.x - 31, 311, 62, 78, 14, '#e3f7e8', '#7fcf9d', 2); ell(g, s.x, s.y + 7, 27, 15, '#fff', INK, 2); ell(g, s.x, s.y + 5, 21, 10, '#f6eef6', null); heap(g, id, s.x, s.y + 1, 1.25); text(g, name, s.x, s.y + 36, name.length > 9 ? 9.5 : 11.5); });
    if (this.hold) { const h = this.hold; heap(g, h.id, h.x, h.y, 1.45); tool(g, 'chopsticks', h.x + 3, h.y - 2, Math.sin(this.t * 5) * 0.02); } this.bits.draw(g);
  }
}

/* ───────── squeeze: two hands, not too soft and not too hard ───────── */
const GOOD = [0.6, 0.82];
export class PressRice extends Scene {
  private q: Oni; private press = 0; private on = false; private auto = false; private turn = 0; private wait = 0; private puffed = 0; private from = 0; private look = 0;
  constructor(h: Host, o: { oni: Oni }) { super(h); this.q = o.oni; this.tip = 'squeezeMore'; }
  guide(t: number) { return { x: CX, y: CY + 40 + ((t % 1.5) < 0.9 ? 6 : 0) }; }
  down() { if (this.turn <= 0 && this.q.hits.length < 3) { this.on = true; this.h.sfx('rice', { pitch: 0.85 }); } }
  up() { if (this.on) { this.on = false; this.go(); } }
  assist() { if (this.turn <= 0 && !this.on && this.q.hits.length < 3) this.auto = true; }
  private go() { const p = this.press; if (p < 0.15) return; const e = p < GOOD[0] ? GOOD[0] - p : Math.max(0, p - GOOD[1]), s = clamp(1 - e * 2.6, 0.3); this.from = this.q.shape; this.q.hits.push(s); this.turn = 1; this.h.sfx(s > 0.9 ? 'perfect' : 'drop', { pitch: 0.9 + this.q.hits.length * 0.1 }); if (s > 0.9) this.bits.spark(CX, CY - 40, 8); else this.bits.splash(CX, CY, '#ffffff', 6, 90); }
  update(dt: number) {
    const q = this.q; this.bits.step(dt); if (this.on || this.auto) { this.press = Math.min(1.1, this.press + dt * 0.82); if (this.press > 0.95 && this.puffed < this.t) { this.puffed = this.t + 0.12; this.bits.splash(CX + rnd(-60, 60), CY + rnd(-20, 20), '#ffffff', 2, 70); } if (this.auto && this.press > 0.7) { this.auto = false; this.go(); } } else this.press *= Math.exp(-dt * 9);
    if (!q.hits.length) q.cover = Math.max(q.cover, clamp(this.press / 0.6)); else q.cover = 1; if (this.turn > 0) { const a = this.turn; this.turn = Math.max(0, this.turn - dt * 1.5); if (a > 0.5 && this.turn <= 0.5) this.h.sfx('whoosh', { pitch: 1.2 }); if (this.turn === 0 && q.hits.length < 3) this.h.sfx('place', { pitch: 1.1 }); }
    this.look += (q.shape - this.look) * Math.min(1, dt * 7); const last = q.hits[q.hits.length - 1]; this.progress = (q.hits.length + clamp(this.press / GOOD[1]) * 0.5) / 3; if (q.hits.length >= 3) this.progress = 1; this.tip = this.turn > 0.2 && last !== undefined ? (last > 0.9 ? 'squeezeGood' : 'squeezeTry') : this.press > GOOD[1] + 0.03 ? 'squeezeHard' : this.press >= GOOD[0] ? 'squeezeNow' : this.on ? 'squeezeHold' : 'squeezeMore';
    if (q.hits.length >= 3 && this.turn <= 0 && (this.wait += dt) > 0.5) this.end(q.shape);
  }
  draw(g: G) {
    const q = this.q; counterTop(g, '#f3e3cf'); ell(g, CX, 262, 150, 78, 'rgba(255,255,255,.35)', null); const P = this.press, T = this.turn, k = T * T * (3 - 2 * T), up = Math.sin(clamp(T) * Math.PI) * 56, y = CY + 14 - up; shadow(g, CX, CY + 92, 100 * q.size * (1 - up / 160), 20, 0.22);
    // each squeeze gives it a third of a turn
    g.save(); g.translate(CX, y); g.scale(1 - P * 0.17, 1 + P * 0.07); g.rotate(q.hits.length && T > 0 ? -k * TAU / 3 : 0); g.translate(-CX, -y); q.into(g, CX, y); q.body(g, { shape: this.look + P * 0.12, dent: 1 - q.cover }); if (q.cover < 1) { g.save(); g.translate(150, 116); const s = 1 - q.cover * 0.75; g.scale(s, s); g.translate(-150, -116); g.globalAlpha = 1 - q.cover ** 3; for (const f of q.fill) heap(g, f.id, f.x, f.y, 0.92); g.globalAlpha = 1; g.restore(); } g.restore(); void this.from;
    const w = reach(0, this.look, q.size) * S, gap = (T > 0 ? 34 : 14) - P * 30; for (const s of [-1, 1]) { g.save(); g.translate(CX + s * (w + gap + 12), y + 22 + (T > 0 ? up * 0.8 : 0)); g.scale(s, 1); ell(g, 6, 2, 34, 40, ball(g, 0, -8, 50, 54, '#fff5e8'), INK, 2.6); g.lineCap = 'round'; g.strokeStyle = 'rgba(107,74,90,.5)'; g.lineWidth = 2.2; for (const f of [-15, 0, 15]) { g.beginPath(); g.moveTo(-25, f); g.quadraticCurveTo(-14, f + 2, -9, f + 1); g.stroke(); } ell(g, 2, -24, 11, 5, 'rgba(255,255,255,.95)', null); g.restore(); }
    // how hard: a soft gauge
    const x0 = 60, W = 240, Y = 338; rr(g, x0 - 6, Y - 15, W + 12, 30, 15, '#fff', INK, 2.4); rr(g, x0, Y - 9, W, 18, 9, '#fbe3ec', null); rr(g, x0 + W * GOOD[0] / 1.1, Y - 9, W * (GOOD[1] - GOOD[0]) / 1.1, 18, 4, '#9be0b4', null); const c = P > GOOD[1] ? '#ff7f7f' : P >= GOOD[0] ? '#3fb981' : '#ffb84d'; rr(g, x0, Y - 5, Math.max(9, W * P / 1.1), 10, 5, c, null); ell(g, x0 + W * P / 1.1, Y, 10, 10, '#fff', c, 4);
    for (let i = 0; i < 3; i++) ell(g, CX - 30 + i * 30, 376, 9, 9, i < q.hits.length ? (q.hits[i] > 0.9 ? '#ffd23f' : '#ffd9b0') : '#fff', INK, 2); this.bits.draw(g);
  }
}

/* ───────── grill, or keep it fresh; then brush with soy ───────── */
export class GrillRice extends Scene {
  private q: Oni; private phase: 'rest' | 'a' | 'b' | 'up' | 'brush' = 'rest'; private x = CX; private y = 336; private hold = false; private d = 0; private flip = 0; private sum = 0; private k = 0; private dabs: [number, number][] = []; private cells: { x: number; y: number; on: boolean }[] = []; private br = { x: 250, y: 220 }; private auto = 0; private smoke = 0; private help = false;
  constructor(h: Host, o: { oni: Oni }) { super(h); this.q = o.oni; this.canFinish = true; this.finishLabel = 'fresh'; this.tip = 'grillOr'; const s = this.q.size; for (let i = 0; i < 40; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 40) * reach(a, this.q.shape, s) * 0.88; this.cells.push({ x: 150 + Math.cos(a) * r, y: 116 + Math.sin(a) * r, on: false }); } }
  guide(t: number) { if (this.phase === 'rest') { const k = clamp((t % 1.9) / 1.2); return { x: CX, y: lerp(334, 160, k) }; } if (this.phase === 'brush') return { x: CX + Math.sin(t * 4) * 56, y: CY + Math.sin(t * 1.3) * 34 }; return this.d > 0.62 ? { x: CX, y: 160 + Math.sin(t * 8) * 6 } : null; }
  private lay() { this.phase = 'a'; this.q.fresh = false; this.canFinish = false; this.x = CX; this.y = 160; this.hold = false; this.h.sfx('sizzle'); this.bits.puff(CX, 170, '#ffffff', 9); }
  private tap() { if (this.flip > 0 || this.d < 0.12) return; const e = Math.abs(this.d - 0.7), s = this.d >= 1 ? 0.3 : e <= 0.1 ? 1 : clamp(1 - (e - 0.1) * 3, 0.3); this.sum += s; if (s >= 0.95) { this.h.sfx('perfect'); this.bits.spark(CX, 130, 8); } else this.h.sfx('select'); this.q.sides[this.phase === 'a' ? 0 : 1] = this.d; if (this.phase === 'a') { this.phase = 'b'; this.flip = 1; this.d = 0; this.h.sfx('spatula'); } else { this.phase = 'up'; this.k = 0; this.h.sfx('spatula', { pitch: 1.1 }); } }
  down(p: Pt) { if (this.phase === 'rest') { if (Math.hypot(p.x - this.x, p.y - this.y) < 60) { this.hold = true; this.h.sfx('pickup'); } } else if (this.phase === 'a' || this.phase === 'b') this.tap(); else if (this.phase === 'brush') { this.auto = 0; this.dab(p.x, p.y); } }
  move(p: Pt) { if (this.phase === 'brush') this.dab(p.x, p.y); }
  up() { if (this.hold) { this.hold = false; if (this.y < 260 || (this.p && Math.abs(this.p.y - 336) < 14)) this.lay(); } }
  private dab(x: number, y: number) { this.br = { x, y }; const u = 150 + (x - CX) / S, v = 116 + (y - CY) / S, l = this.dabs[this.dabs.length - 1]; if (l && Math.hypot(l[0] - u, l[1] - v) < 5) return; if (Math.hypot(u - 150, v - 116) > 78) return; if (this.dabs.length < 260) this.dabs.push([u, v]); this.snd('brush', 0.22, rnd(0.9, 1.1)); for (const c of this.cells) if (Math.hypot(c.x - u, c.y - v) < 13) c.on = true; }
  assist() { if (this.phase === 'rest') this.lay(); else if (this.phase === 'brush') this.auto = 1.3; else this.help = true; }
  private get cover() { return this.cells.filter((c) => c.on).length / this.cells.length; }
  finish() { if (this.phase === 'rest') { this.end(1); return; } this.q.sauce = Math.round(clamp(this.cover * 1.15) * 100) / 100; this.end(this.sum / 2 * 0.85 + this.q.sauce * 0.15); }
  update(dt: number) {
    this.bits.step(dt); this.k += dt; if (this.hold && this.p) { this.x += (this.p.x - this.x) * Math.min(1, dt * 20); this.y += (this.p.y - this.y) * Math.min(1, dt * 20); } else if (this.phase === 'rest') { this.x += (CX - this.x) * Math.min(1, dt * 8); this.y += (336 - this.y) * Math.min(1, dt * 8); }
    if (this.phase === 'a' || this.phase === 'b') { const over = this.flip > 0; this.flip = Math.max(0, this.flip - dt * 2.4); if (over && !this.flip) this.h.sfx('sizzle'); if (!this.flip) { this.d = Math.min(1.12, this.d + dt * 0.2); this.snd('fry', 0.55, rnd(0.9, 1.1)); if (Math.random() < dt * 7) this.bits.add({ x: CX + rnd(-70, 70), y: 210, vx: rnd(-20, 20), vy: rnd(-120, -50), r: rnd(1.5, 3), c: '#ffb35c', life: 0.6 }); if (this.d > 0.92 && (this.smoke += dt) > 0.12) { this.smoke = 0; this.bits.puff(CX + rnd(-40, 40), 110, '#8a7a86', 1); } if (this.help && this.d >= 0.7) { this.help = false; this.tap(); } if (this.d >= 1.12) this.tap(); } this.progress = (this.phase === 'a' ? 0 : 0.4) + this.d * 0.36; this.tip = this.d < 0.5 ? 'baking' : this.d < 0.6 ? 'almost' : this.d <= 0.82 ? (this.phase === 'a' ? 'flipRice' : 'liftRice') : 'toasty'; }
    else if (this.phase === 'up' && this.k > 0.8) { this.phase = 'brush'; this.canFinish = true; this.finishLabel = 'next'; this.k = 0; this.touchless(); }
    else if (this.phase === 'brush') { if (this.auto > 0) { this.auto -= dt; const a = this.t * 9; this.dab(CX + Math.sin(a) * 64, CY - 50 + (1 - clamp(this.auto / 1.3)) * 110); } this.progress = 0.8 + this.cover * 0.19; this.tip = this.cover > 0.8 ? 'shiny' : 'brushSoy'; } else if (this.phase === 'rest') this.tip = 'grillOr';
  }
  private touchless() { this.touched = false; }
  draw(g: G) {
    const q = this.q, brush = this.phase === 'brush', e = this.phase === 'up' ? clamp(this.k / 0.8) : 0;
    if (brush) {
      board(g); const s = clamp(this.k / 0.3); shadow(g, CX + 3, CY + 12, 92 * q.size, 78 * q.size, 0.24); g.save(); q.into(g, CX, lerp(CY - 40, CY, s)); q.body(g, { brown: q.grilled }); g.save(); g.clip(new Path2D(ricePath(q.shape, q.size))); g.strokeStyle = 'rgba(122,64,26,.34)'; g.lineWidth = 17; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); this.dabs.forEach(([x, y], i) => { const l = this.dabs[i - 1]; if (!l || Math.hypot(l[0] - x, l[1] - y) > 22) { g.moveTo(x, y); g.lineTo(x + 0.1, y); } else g.lineTo(x, y); }); g.stroke(); g.restore(); g.restore(); steam(g, CX, CY - 50, this.t, 0.5);
      ell(g, 292, 262, 40, 27, '#fff'); ell(g, 292, 260, 31, 19, '#5a2f22', INK, 1.6); ell(g, 283, 254, 10, 4, 'rgba(255,255,255,.35)', null); const b = this.br; g.save(); g.translate(b.x, b.y); g.rotate(0.62); g.beginPath(); g.moveTo(-10, -16); g.lineTo(10, -16); g.quadraticCurveTo(13, 2, 5, 9); g.quadraticCurveTo(0, 12, -5, 9); g.quadraticCurveTo(-13, 2, -10, -16); g.fillStyle = vgrad(g, -16, 10, '#fff3dc', '#8a4a20'); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); rr(g, -11, -25, 22, 11, 3, '#dfe6f2', INK, 2); rr(g, -5, -104, 10, 80, 5, hgrad(g, -5, 5, '#f0c48f', '#d99f63'), INK, 2); paw(g, 1, -78, 1.15, 0.1); g.restore(); this.bits.draw(g); return;
    }
    counterTop(g, '#f1e6ee'); shadow(g, CX + 4, 192, 172, 118, 0.28); rr(g, 24, 52, 312, 222, 26, vgrad(g, 52, 274, '#8c7c92', '#66586e')); rr(g, 40, 67, 280, 192, 16, '#3c3040', INK, 2.4);
    for (let i = 0; i < 30; i++) { const X = 60 + (i % 8) * 34 + (Math.floor(i / 8) % 2) * 14, Y = 88 + Math.floor(i / 8) * 46, gl = 0.5 + Math.sin(this.t * 2.4 + i * 1.7) * 0.3; ell(g, X, Y, 18, 14, mixc('#4a3a44', '#ff7a45', clamp(gl)), '#2c2230', 1.6); ell(g, X - 4, Y - 3, 7, 4, `rgba(255,205,120,${gl * 0.6})`, null); }
    g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const X = 58 + i * 30.5; g.strokeStyle = '#4b4152'; g.lineWidth = 6; g.beginPath(); g.moveTo(X, 72); g.lineTo(X, 255); g.stroke(); g.strokeStyle = '#c3bccb'; g.lineWidth = 3; g.stroke(); }
    const rest = this.phase === 'rest'; if (rest) { shadow(g, CX, 356, 92, 30, 0.2); rr(g, CX - 82, 298, 164, 88, 18, vgrad(g, 298, 386, '#edc692', '#dba968')); }
    const z = rest ? lerp(0.62, 1, clamp((336 - this.y) / 176)) : 1, f = this.flip, up = Math.sin(f * Math.PI) * 44 + e * 90, sq = f > 0 ? Math.abs(Math.cos(f * Math.PI)) : 1, done = q.sides[0], other = this.phase === 'a' ? 0 : done; const x = this.x, y = this.y - up + Math.sin(this.t * 40) * (this.d > 0.9 && !e ? 0.8 : 0);
    if (rest && this.hold) shadow(g, x + 8, y + 50, 70 * z, 34 * z, 0.18); g.save(); g.globalAlpha = 1 - clamp((e - 0.7) / 0.3); q.into(g, x, y, S * 0.9 * z); g.translate(150, 116); g.scale(1, Math.max(0.12, sq)); g.translate(-150, -116); q.body(g, { brown: (e ? this.q.sides[1] : f > 0.5 ? 0 : other) / 0.7, peek: false }); g.restore(); if ((f > 0 || e > 0) && e < 0.9) { tool(g, 'spatula', x + 40, y + 46, 0.3 - f * 0.5); } if (this.hold) { paw(g, x - 52 * z, y + 10, 1.25, 0.4); paw(g, x + 52 * z, y + 10, 1.25, -0.4); }
    if ((this.phase === 'a' || this.phase === 'b') && !f) { steam(g, CX, 92, this.t, 0.55); const c = Math.abs(this.d - 0.7) <= 0.1 ? '#4fc38c' : this.d > 0.8 ? '#ff7f7f' : '#ffcf5c'; g.lineWidth = 8; g.strokeStyle = '#fff'; g.beginPath(); g.arc(306, 330, 24, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(79,195,140,.45)'; g.beginPath(); g.arc(306, 330, 24, -1.57 + 0.6 / 1.12 * TAU, -1.57 + 0.8 / 1.12 * TAU); g.stroke(); g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.arc(306, 330, 24, -1.57, -1.57 + clamp(this.d / 1.12) * TAU); g.stroke(); text(g, this.phase === 'a' ? '1/2' : '2/2', 306, 331, 15); } this.bits.draw(g);
  }
}

/* ───────── nori: slide the strip under, fold it up ───────── */
export class NoriWrap extends Scene {
  private q: Oni; private phase: 'bring' | 'fold' | 'done' = 'bring'; private x = CX; private y = 346; private hold = false; private k = 0; private grab = false; private auto = false; private wait = 0;
  constructor(h: Host, o: { oni: Oni }) { super(h); this.q = o.oni; this.canFinish = true; this.finishLabel = 'next'; this.tip = 'noriBring'; }
  private get home() { return CY + 36 * this.q.size * S; }
  guide(t: number) { const k = clamp((t % 1.9) / 1.2); return this.phase === 'bring' ? { x: CX, y: lerp(346, this.home + 6, k) } : this.phase === 'fold' ? { x: CX, y: lerp(this.home + 58, this.home - 50, k) } : null; }
  private under() { this.phase = 'fold'; this.hold = false; this.x = CX; this.h.sfx('nori'); }
  down(p: Pt) { if (this.phase === 'bring' && Math.hypot(p.x - this.x, p.y - this.y) < 70) { this.hold = true; this.h.sfx('pickup', { pitch: 1.3 }); } else if (this.phase === 'fold' && p.y > this.home - 10) this.grab = true; }
  move(p: Pt) { if (this.grab) this.k = clamp((this.home + 62 - p.y) / 116); }
  up() { if (this.hold) { this.hold = false; if (this.y < 300 || (this.p && Math.abs(this.p.y - 346) < 14)) this.under(); } if (this.grab) { this.grab = false; if (this.k > 0.45) this.stick(); } }
  private stick() { this.phase = 'done'; this.h.sfx('nori', { pitch: 0.85 }); }
  assist() { if (this.phase === 'bring') this.under(); else if (this.phase === 'fold') this.auto = true; }
  finish() { this.end(this.q.nori ? 1 : 0.8); }
  update(dt: number) {
    this.bits.step(dt); if (this.phase === 'bring') { const P = this.hold ? this.p : null; this.x += ((P?.x ?? CX) - this.x) * Math.min(1, dt * 18); this.y += ((P?.y ?? 346) - this.y) * Math.min(1, dt * 18); if (this.hold && this.y < this.home + 14 && Math.abs(this.x - CX) < 60) this.under(); }
    if (this.phase === 'fold') { this.y += (this.home - this.y) * Math.min(1, dt * 9); if (this.auto) { this.k += dt * 1.4; if (this.k > 0.9) this.stick(); } else if (!this.grab) this.k *= Math.exp(-dt * 7); }
    if (this.phase === 'done') { this.canFinish = false; const a = this.k; this.k = Math.min(1, this.k + dt * 3.4); if (a < 1 && this.k >= 1) { this.q.nori = true; this.h.sfx('correct'); this.bits.spark(CX, this.home - 40, 9); } if (this.k >= 1 && (this.wait += dt) > 0.7) this.end(1); } this.progress = this.phase === 'bring' ? 0.05 : 0.3 + this.k * 0.7; this.tip = this.phase === 'bring' ? 'noriBring' : this.phase === 'fold' ? 'noriFold' : 'nice';
  }
  draw(g: G) {
    const q = this.q; board(g); const s = q.size, w = 25 * s * S * 1.04, L = 66, H = this.home; const tail = (y0: number, len: number, under: boolean) => { const p = new Path2D(); p.moveTo(CX - w, y0); p.lineTo(CX + w, y0); p.lineTo(CX + w, y0 + len); p.quadraticCurveTo(CX, y0 + len + 3 * Math.sign(len), CX - w, y0 + len); p.closePath(); noriFill(g, p, under); };
    if (this.phase === 'bring') { g.save(); shadow(g, this.x + 4, this.y + 10, w + 14, 40, this.hold ? 0.14 : 0.24); const wav = Math.sin(this.t * 4) * (this.hold ? 3 : 0.6), p = new Path2D(); const x = this.x, y = this.y - (this.hold ? 8 : 0); p.moveTo(x - w, y - 36 + wav); p.quadraticCurveTo(x, y - 40 - wav, x + w, y - 36 + wav); p.lineTo(x + w, y + 36 - wav); p.quadraticCurveTo(x, y + 40 + wav, x - w, y + 36 - wav); p.closePath(); if (y > H) noriFill(g, p); g.restore(); shadow(g, CX + 3, CY + 12, 92 * s, 78 * s, 0.22); g.save(); q.into(g, CX, CY); q.body(g, { brown: q.grilled, peek: true }); q.glaze(g, q.sauce); g.restore(); if (y <= H) noriFill(g, p); if (this.hold) paw(g, x, y + 40, 1.2); this.bits.draw(g); return; }
    const a = this.k * Math.PI, c = Math.cos(a); if (this.k < 0.999) { shadow(g, CX + 4, H + L * Math.max(0, c) * 0.6, w + 8, 10 + L * 0.6 * Math.max(0, c), 0.2); } if (c > 0) tail(H - 3, L * c + 4, false);
    shadow(g, CX + 3, CY + 12, 92 * s, 78 * s, 0.22); g.save(); q.into(g, CX, CY); q.body(g, { brown: q.grilled, peek: true }); q.glaze(g, q.sauce); if (c < 0) { noriFill(g, new Path2D(noriPath(s, -c)), this.k < 0.9); } g.restore();
    if (this.phase === 'fold') { const y = c > 0 ? H + L * c : H + L * c; paw(g, CX, y + 2, 1.25, 0); } this.bits.draw(g);
  }
}

/* ───────── sesame: a few seeds stay, a few hop off ───────── */
export class Sesame extends Scene {
  private q: Oni; private cur = { x: CX, y: CY - 90, a: 0, va: 0 }; private dir = 0; private air: { x: number; y: number; to: number; vx: number; vy: number; i: number; hop: boolean }[] = []; private off: { x: number; y: number; i: number }[] = []; private n = 0; private auto = 0;
  constructor(h: Host, o: { oni: Oni }) { super(h); this.q = o.oni; this.canFinish = true; this.finishLabel = 'pretty'; this.tip = 'sesame'; }
  guide(t: number) { return { x: CX + Math.sin(t * 9) * 34, y: CY + 10 }; }
  down(p: Pt) { if (Math.hypot(p.x - CLOTH.x, p.y - CLOTH.y) < 28 && this.q.seeds.length) { this.q.seeds = []; this.off = []; this.h.sfx('remove'); return; } this.dir = 0; this.auto = 0; }
  move(p: Pt) { const s = Math.sign(p.vx); if (Math.abs(p.vx) < 60 || s === this.dir) return; if (this.dir) this.shake(s); this.dir = s; }
  private shake(d: number) { this.cur.va += d * 5; if (this.q.seeds.length / 2 + this.air.length >= 44) return; for (let i = 0; i < 4; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 40; this.air.push({ x: this.cur.x + Math.cos(a) * r * 0.5, y: this.cur.y + 34, to: this.cur.y + 92 + Math.sin(a) * r, vx: Math.cos(a) * r * 1.6 + d * 14, vy: 0, i: this.n++, hop: false }); } this.snd('shaker', 0.12, rnd(1, 1.2)); }
  assist() { this.auto = 1; }
  private land(a: { x: number; to: number; i: number }) { const u = 150 + (a.x - CX) / S, v = 116 + (a.to - CY) / S; if (Math.hypot(u - 150, v - 116) < reach(Math.atan2(v - 116, u - 150), this.q.shape, this.q.size) - 3) this.q.seeds.push(Math.round(u * 10) / 10, Math.round(v * 10) / 10); else if (this.off.length < 30) this.off.push({ x: a.x, y: a.to, i: a.i }); }
  finish() { for (const a of this.air) this.land(a); this.end(1); }
  update(dt: number) {
    const c = this.cur; this.bits.step(dt); c.va += (-c.a * 190 - c.va * 11) * dt; c.a = clamp(c.a + c.va * dt, -0.5, 0.5); if (this.auto > 0) { this.auto -= dt; const s = Math.sign(Math.cos(this.t * 22)); c.x += (CX + Math.sin(this.t * 3) * 46 - c.x) * Math.min(1, dt * 12); c.y += (CY - 96 + Math.sin(this.t * 4) * 16 - c.y) * Math.min(1, dt * 12); if (s !== this.dir) { this.dir = s; this.shake(s); } } else if (this.p) { c.x += (this.p.x - c.x) * Math.min(1, dt * 26); c.y += (this.p.y - 78 - c.y) * Math.min(1, dt * 26); }
    this.air = this.air.filter((a) => { a.vy += 900 * dt; a.x += a.vx * dt; a.y += a.vy * dt; if (a.y < a.to) return true; if (!a.hop) { a.hop = true; a.y = a.to; a.vy *= -0.24; a.vx *= 0.7; return true; } this.land(a); return false; }); const n = this.q.seeds.length / 2; this.progress = clamp(n / 16) * 0.99; this.tip = n >= 40 ? 'sprinkleFull' : n > 8 ? 'sprinkleMore' : 'sesame';
  }
  draw(g: G) {
    const q = this.q; board(g); shadow(g, CX + 3, CY + 12, 92 * q.size, 78 * q.size, 0.24); for (const o of this.off) { g.save(); g.translate(o.x, o.y); g.scale(S, S); seed(g, 0, 0, o.i); g.restore(); } g.save(); q.into(g, CX, CY); q.whole(g); g.restore(); for (const a of this.air) { g.save(); g.translate(a.x, a.y); g.scale(S, S); g.rotate(this.t * 9 + a.i); seed(g, 0, 0, a.i); g.restore(); }
    const { x, y, a } = this.cur; g.save(); g.translate(x, y); g.rotate(Math.PI + a); rr(g, -18, -20, 36, 46, 9, 'rgba(255,255,255,.92)', INK, 2.4); g.save(); g.beginPath(); g.roundRect(-16, -18, 32, 42, 8); g.clip(); for (let i = 0; i < 46; i++) { g.save(); g.translate(-14 + (i * 11) % 29, -16 + (i * 7) % 30); g.scale(1.3, 1.3); seed(g, 0, 0, i); g.restore(); } g.restore(); rr(g, -20, -32, 40, 14, 6, vgrad(g, -32, -18, '#ffb3c8', '#e87a9f'), INK, 2.2); g.fillStyle = INK; for (const k of [-9, 0, 9]) { g.beginPath(); g.arc(k, -32, 1.7, 0, TAU); g.fill(); } paw(g, 15, 6, 1.2, Math.PI); g.restore(); cloth(g, q.seeds.length > 0); this.bits.draw(g);
  }
}
