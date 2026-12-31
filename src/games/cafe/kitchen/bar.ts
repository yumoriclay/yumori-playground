/** The drink bar: one glass that keeps everything put into it, from the first drop to the cherry on top. */
import { CUPS, FLOOR, SYRUP_TINT, creamTiers, glassPath, pearls, seat } from '../lab/glass';
import type { DrinkLook } from '../lab/looks';
import { CX, H, INK, TAU, W, ball, clamp, dark, ell, hgrad, lerp, lite, mixc, rnd, rr, shadow, sideView, steam, text, vgrad, type G } from './draw';
import { cube } from './drink';
import { CLOTH, cloth, panel } from './drizzle';
import { Jet, paw, puddle, tipJug } from './pour';
import { Scene, type Host, type Pt } from './scene';

type Cup = DrinkLook['cup'];
const K = 1.3, BOT = 292;
const N = 25;
interface Cube { x: number; y: number; vx: number; vy: number; a: number; va: number }
interface Part { id: string; c: string; h: number }

export class Glass {
  cup: Cup = 'M'; parts: Part[] = []; syrups: (Part & { n: number })[] = []; mix = 0; way: 'stir' | 'shake' | null = null; cubes: Cube[] = []; tops: string[] = []; fizz = 0;
  /** tidy numbers of the last pour */
  spilt = false;
  private s = new Float32Array(N); private v = new Float32Array(N); private t = 0; turn = 0;
  get h() { return CUPS[this.cup].h * K; }
  get top() { return BOT - this.h; }
  half(y: number) { const w = CUPS[this.cup].w * K; return lerp(w * 0.4, w * 0.5, clamp((BOT - y) / this.h)); }
  get level() { return this.parts.reduce((a, b) => a + b.h, 0); }
  get full() { return this.level + this.syrups.reduce((a, b) => a + b.h, 0); }
  get surface() { return BOT - 3 - Math.min(1, this.full + this.cubes.length * 0.018) * (this.h - 7); }
  get tone() { const l = [...this.syrups.map((x) => ({ c: x.c, h: x.h * SYRUP_TINT })), ...this.parts]; let c = l[0]?.c ?? '#ffffff', n = l[0]?.h ?? 0; for (const p of l.slice(1)) { n += p.h; c = mixc(c, p.c, n ? p.h / n : 0); } return c; }
  has(id: string) { return this.parts.some((p) => p.id === id); }
  get cold() { return this.cubes.length > 0; }
  poke(x: number, f: number) { const i = clamp(Math.round((x - CX) / this.half(this.surface) * 12) + 12, 1, N - 2); this.v[i] += f; }
  add(id: string, c: string, h: number) { const l = this.parts[this.parts.length - 1]; if (l?.id === id) l.h += h; else this.parts.push({ id, c, h }); }
  step(dt: number) {
    this.t += dt; this.fizz = Math.max(0, this.fizz - dt);
    for (let i = 0; i < N; i++) { const l = this.s[Math.max(0, i - 1)], r = this.s[Math.min(N - 1, i + 1)]; this.v[i] = (this.v[i] + ((l + r - 2 * this.s[i]) * 190 - this.s[i] * 26) * dt) * Math.exp(-dt * 2.1); }
    for (let i = 0; i < N; i++) this.s[i] = clamp(this.s[i] + this.v[i] * dt, -11, 11);
    const R = 13, wet = this.full > 0.02, sf = this.surface;
    for (let k = 0; k < 2; k++) {
      const d = dt / 2;
      for (const q of this.cubes) {
        const deep = wet ? clamp((q.y + R - sf) / (R * 2)) : 0; q.vy += (900 - deep * 1120) * d; const drag = Math.exp(-d * (0.4 + deep * 5)); q.vx *= drag; q.vy *= drag; q.va = (q.va + Math.sin(this.t * 1.7 + q.x) * deep * d * 2) * drag;
        q.x += q.vx * d; q.y += q.vy * d; q.a += q.va * d; if (q.y > BOT - R - 3) { q.y = BOT - R - 3; if (Math.abs(q.vy) > 60) q.va += rnd(-2, 2); q.vy *= -0.25; q.vx *= 0.8; } const m = this.half(q.y) - R; if (Math.abs(q.x - CX) > m && q.y > this.top) { q.x = CX + Math.sign(q.x - CX) * m; q.vx *= -0.35; }
      }
      for (let i = 0; i < this.cubes.length; i++) for (let j = i + 1; j < this.cubes.length; j++) { const a = this.cubes[i], b = this.cubes[j]; let x = b.x - a.x, y = b.y - a.y; const l = Math.hypot(x, y) || 1; if (l >= R * 2) continue; x /= l; y /= l; const o = (R * 2 - l) / 2; a.x -= x * o; a.y -= y * o; b.x += x * o; b.y += y * o; const rv = (b.vx - a.vx) * x + (b.vy - a.vy) * y; if (rv < 0) { a.vx += x * rv * 0.6; a.vy += y * rv * 0.6; b.vx -= x * rv * 0.6; b.vy -= y * rv * 0.6; } }
    }
  }
  private unit(g: G) { g.translate(CX, BOT); g.scale(K, K); g.translate(-150, -FLOOR); }
  /** inside: painted within the glass, over the drink */
  draw(g: G, o: { inside?: () => void; cream?: number; spoon?: () => void } = {}) {
    const P = new Path2D(glassPath(this.cup)), sf = this.surface, tone = this.tone, T = this.top, w = this.half(T); shadow(g, CX + 4, BOT + 5, w * 1.35, 11, 0.3);
    g.save(); this.unit(g); g.fillStyle = 'rgba(240,248,255,.6)'; g.fill(P); g.clip(P); g.translate(150, FLOOR); g.scale(1 / K, 1 / K); g.translate(-CX, -BOT);
    if (this.full > 0.004) {
      const L = [...this.syrups, ...this.parts], tot = L.reduce((a, b) => a + b.h, 0), k = g.createLinearGradient(0, BOT, 0, sf); let at = 0;
      L.forEach((q, i) => { const a = at / tot, b = (at + q.h) / tot, pad = Math.min(0.05 + this.mix * 0.2, (b - a) / 2.4), c = mixc(q.c, tone, this.mix); k.addColorStop(clamp(a + (i ? pad : 0)), dark(c, 0.03)); k.addColorStop(clamp(b - (i < L.length - 1 ? pad : 0)), c); at += q.h; });
      g.beginPath(); g.moveTo(CX - w - 6, BOT + 6); for (let i = 0; i < N; i++) g.lineTo(CX - w + i / (N - 1) * w * 2, sf + this.s[i] + this.turn * (1 - ((i - 12) / 12) ** 2) * 9); g.lineTo(CX + w + 6, BOT + 6); g.closePath(); g.fillStyle = k; g.fill();
      if (this.turn > 0.02 && this.mix < 0.98 && L.length > 1) { g.save(); g.clip(); g.lineCap = 'round'; L.forEach((q, i) => { for (let j = 0; j < 2; j++) { g.globalAlpha = (1 - this.mix) * 0.6; g.strokeStyle = q.c; g.lineWidth = 9 - j * 3; g.beginPath(); for (let n = 0; n <= 14; n++) { const y = lerp(BOT - 4, sf + 8, n / 14); g.lineTo(CX + Math.sin(n * 0.55 + this.t * 7 + i * 2.1 + j * 3) * this.half(y) * 0.78, y); } g.stroke(); } }); g.restore(); g.globalAlpha = 1; }
      g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); for (let i = 0; i < N; i++) g.lineTo(CX - w + i / (N - 1) * w * 2, sf + 1.5 + this.s[i] + this.turn * (1 - ((i - 12) / 12) ** 2) * 9); g.stroke();
      if (this.has('soda')) for (let i = 0; i < 16; i++) { const p = (this.t * (0.25 + (i % 5) * 0.05) + i * 0.37) % 1, y = lerp(BOT - 6, sf + 4, p); ell(g, CX + ((i * 37) % 100 / 50 - 1) * (this.half(y) - 8) + Math.sin(p * 14 + i) * 3, y, 1.6 + (i % 3), 1.6 + (i % 3), 'rgba(255,255,255,.55)', 'rgba(255,255,255,.95)', 1); }
    }
    o.spoon?.(); for (const q of this.cubes) cube(g, q.x, q.y, 13, q.a); o.inside?.(); g.restore();
    g.save(); this.unit(g); g.strokeStyle = INK; g.lineWidth = 2.2; g.lineJoin = 'round'; g.stroke(P); g.restore(); ell(g, CX, T, w, 6, undefined, INK, 2.2); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(CX - w + 11, T + 20); g.lineTo(CX - w * 0.8 + 8, BOT - 26); g.stroke();
    if (this.fizz > 0) for (let i = 0; i < 14; i++) { const p = (this.t * 1.6 + i * 0.31) % 1; ell(g, CX + (i - 6.5) * 9 + Math.sin(i * 5) * p * 40, T - Math.sin(p * Math.PI) * (30 + (i % 4) * 14), 6 - p * 3, 6 - p * 3, 'rgba(255,255,255,.9)', tone, 1.4); }
    if (o.cream) this.cream(g, o.cream);
  }
  cream(g: G, k: number) { g.save(); this.unit(g); creamTiers(this.cup).forEach((d, i) => { const q = clamp(k * 3 - i); if (q <= 0) return; g.save(); const y = CUPS[this.cup].h; g.translate(150, FLOOR - y - i * 11); g.scale(0.4 + q * 0.6, q); g.translate(-150, -(FLOOR - y - i * 11)); const p = new Path2D(d); g.fillStyle = vgrad(g, FLOOR - y - i * 11 - 16, FLOOR - y - i * 11 + 4, '#ffffff', '#fbeedd'); g.fill(p); g.strokeStyle = INK; g.lineWidth = 1.9; g.stroke(p); g.restore(); }); g.restore(); }
  /** from picture units to the stage */
  at(x: number, y: number): [number, number] { return [CX + (x - 150) * K, BOT + (y - FLOOR) * K]; }
}
/** a small name; long ones take two lines */
const label = (g: G, s: string, x: number, y: number) => { const i = s.indexOf(' '); if (s.length < 9 || i < 0) text(g, s, x, y, 10, INK, false); else { text(g, s.slice(0, i), x, y - 4, 9, INK, false); text(g, s.slice(i + 1), x, y + 5, 9, INK, false); } };
const bench = (g: G) => sideView(g, 280);
const straw = (g: G, q: Glass) => { const y = q.surface; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 11; g.beginPath(); g.moveTo(CX + 6, Math.min(BOT - 12, y + 60)); g.lineTo(CX + 34, q.top - 52); g.stroke(); g.strokeStyle = '#ff8fb1'; g.lineWidth = 7; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.stroke(); };

/* ───────── choose a glass from the shelf ───────── */
export class PickGlass extends Scene {
  private q: Glass; private names: Record<string, string>; private i = -1; private k = 0; private demo: Glass[];
  constructor(h: Host, o: { glass: Glass; names: Record<string, string> }) { super(h); this.q = o.glass; this.names = o.names; this.demo = (['S', 'M', 'L'] as Cup[]).map((c) => { const d = new Glass(); d.cup = c; return d; }); }
  private x(i: number) { return [66, 176, 294][i]; }
  guide(t: number) { return { x: this.x(Math.floor(t / 1.1) % 3), y: 210 }; }
  private pick(i: number) { if (this.i >= 0) return; this.i = i; this.q.cup = this.demo[i].cup; this.h.sfx('pickup', { pitch: 1.2 }); }
  down(p: Pt) { let b = 0; [0, 1, 2].forEach((i) => { if (Math.abs(this.x(i) - p.x) < Math.abs(this.x(b) - p.x)) b = i; }); this.pick(b); }
  assist() { this.pick(1); }
  update(dt: number) { this.bits.step(dt); if (this.i < 0) return; this.k += dt / 0.75; this.progress = clamp(this.k); if (this.k >= 0.72 && this.k - dt / 0.75 < 0.72) { this.h.sfx('glassDown'); this.bits.spark(CX, BOT - 60, 7); } if (this.k > 1.25) this.end(1); }
  draw(g: G) {
    bench(g); const e = clamp(this.k / 0.72), s = e * e * (3 - 2 * e);
    this.demo.forEach((d, i) => { const on = i === this.i; g.save(); g.globalAlpha = this.i >= 0 && !on ? 1 - s * 0.75 : 1; const x = on ? lerp(this.x(i), CX, s) : this.x(i), z = on ? lerp(0.84, 1, s) : 0.84; g.translate(x, BOT - (on ? Math.sin(s * Math.PI) * 34 : this.i < 0 ? Math.max(0, Math.sin(this.t * 2.4 - i * 0.8)) * 5 : 0)); g.scale(z, z); g.translate(-CX, -BOT); d.draw(g); if (on) paw(g, CX + d.half(BOT - 60) + 4, BOT - 60, 1.1, -1.3); g.restore(); if (this.i < 0 || on) text(g, `${d.cup} · ${this.names[d.cup]}`, on ? x : this.x(i), 330, 16); }); g.globalAlpha = 1; this.bits.draw(g);
  }
}

/* ───────── pour: pick a jug and hold ───────── */
const TARGET = 0.78;
export interface BaseOpt { glass: Glass; kinds: [string, string, string][]; start: string }
export class PourBase extends Scene {
  private q: Glass; private o: BaseOpt; private i: number; private jet = new Jet(); private tilt = 0; private jx = CX; private tx = CX; private jy = -90; private on = false; private auto = 0; private wet = 0; private runs: { side: number; y: number }[] = []; private want = -1;
  constructor(h: Host, o: BaseOpt) { super(h); this.o = o; this.q = o.glass; this.i = Math.max(0, o.kinds.findIndex((k) => k[0] === o.start)); this.finishLabel = 'next'; this.tip = 'pickBase'; }
  private spot(i: number) { return { x: 34 + i * 58.4, y: 346 }; }
  private get y() { return this.q.top - 42; }
  guide(t: number) { return { x: CX - 40, y: this.y + 34 + ((t % 1.6) < 1.1 ? 8 : -4) }; }
  private choose(i: number) { if (i === this.i || this.want >= 0) return; const kinds = new Set(this.q.parts.map((p) => p.id)); if (kinds.size >= 2 && !kinds.has(this.o.kinds[i][0])) { this.h.sfx('wrong'); this.tip = 'twoKinds'; return; } this.want = i; this.h.sfx('select'); }
  down(p: Pt) { if (p.y > 300) { this.o.kinds.forEach((_, i) => { if (Math.abs(this.spot(i).x - p.x) < 29) this.choose(i); }); return; } this.on = true; this.auto = 0; this.tx = clamp(p.x + 40, CX - 30, CX + 30); }
  move(p: Pt) { if (this.on) this.tx = clamp(p.x + 40, CX - 30, CX + 30); }
  up() { this.on = false; }
  assist() { const l = this.q.level; if (l < TARGET - 0.05) this.auto = Math.min(1.3, (TARGET - l) / 0.34 + 0.35); }
  finish() { const d = Math.abs(this.q.level - TARGET); this.end(this.q.spilt ? 0.4 : d <= 0.06 ? 1 : clamp(1 - (d - 0.06) * 2.4, 0.4)); }
  update(dt: number) {
    const q = this.q, [id, c] = this.o.kinds[this.i]; q.step(dt); this.bits.step(dt); this.auto = Math.max(0, this.auto - dt); if (this.auto && q.level > TARGET - 0.035) this.auto = 0;
    // the jug leaves and the next one comes in
    if (this.want >= 0) { this.jy -= dt * 620; if (this.jy < -200) { this.i = this.want; this.want = -1; } } else this.jy += (0 - this.jy) * Math.min(1, dt * 8);
    this.jx += (this.tx - this.jx) * Math.min(1, dt * 14); const on = (this.on || this.auto > 0) && this.want < 0 && this.jy > -12; this.tilt = clamp(this.tilt + clamp((on ? 1 : 0) - this.tilt, -dt * 5, dt * 2.6)); const flow = clamp((this.tilt - 0.72) / 0.28);
    if (on && flow > 0) { this.jet.emit(this.jx - 7, this.y + this.jy, 34, 6.5 + flow * 6, c, flow * dt * 0.34); this.snd('glug', 0.32, 0.9 + q.level * 0.45); } else this.jet.stop();
    this.jet.step(dt, () => q.surface, (x, a) => { if (q.full >= 0.995) { if (!q.spilt) { q.spilt = true; this.h.sfx('wobble'); } this.wet = Math.min(1, this.wet + a * 2.5); if (Math.random() < 0.3) this.runs.push({ side: Math.random() < 0.5 ? -1 : 1, y: q.top }); } else q.add(id, c, a); q.poke(x, a * 7000); if (Math.random() < 0.3) this.bits.splash(x, q.surface, lite(c, 0.2), 1, 34); });
    this.runs = this.runs.filter((r) => (r.y += dt * 170) < BOT); const l = q.level; this.canFinish = l >= 0.2 && !on && !this.jet.busy; this.progress = clamp(l / TARGET) * 0.99;
    this.tip = q.spilt ? 'spill' : l < 0.02 ? (this.tip === 'twoKinds' ? 'twoKinds' : 'pickBase') : l > TARGET + 0.07 ? 'tooFull' : l > TARGET - 0.1 ? 'stopNow' : on ? 'pouring' : this.tip === 'twoKinds' ? 'twoKinds' : 'secondKind';
  }
  draw(g: G) {
    const q = this.q, [, c] = this.o.kinds[this.i]; bench(g); if (this.jet.busy) this.jet.draw(g); q.draw(g); for (const r of this.runs) { const x = CX + r.side * (q.half(r.y) + 2); ell(g, x, r.y, 3.4, 7, c, dark(c, 0.3), 1.2); } puddle(g, CX + 40, 297, this.wet, c);
    const y = BOT - 3 - TARGET * (q.h - 7), hit = Math.abs(q.level - TARGET) < 0.06, w = q.half(y); g.setLineDash([7, 5]); g.strokeStyle = hit ? '#3fb981' : '#ff6f98'; g.lineWidth = 3; g.beginPath(); g.moveTo(CX - w - 9, y); g.lineTo(CX + w + 9, y); g.stroke(); g.setLineDash([]); g.fillStyle = g.strokeStyle; g.beginPath(); g.moveTo(CX + w + 8, y); g.lineTo(CX + w + 19, y - 6); g.lineTo(CX + w + 19, y + 6); g.fill();
    tipJug(g, this.jx - 7, this.y + this.jy, this.tilt * 0.8 - 0.12, 0.85, c, clamp((this.tilt - 0.4) / 0.32));
    panel(g); this.o.kinds.forEach(([k, kc, name], i) => { const s = this.spot(i), on = i === (this.want >= 0 ? this.want : this.i); if (on) rr(g, s.x - 27, 311, 54, 78, 14, '#ffe3ec', '#ff8fb1', 2); shadow(g, s.x, s.y + 22, 17, 5, 0.2); bottle(g, s.x, s.y - (on ? 3 + Math.sin(this.t * 4) : 0), kc); this.sprite(g, 'ing:' + k, s.x, s.y + 4 - (on ? 3 + Math.sin(this.t * 4) : 0), 24); text(g, name, s.x, s.y + 34, 11); }); this.bits.draw(g);
  }
}
/** a little carafe for the panel */
function bottle(g: G, x: number, y: number, c: string) { g.beginPath(); g.moveTo(x - 8, y - 26); g.lineTo(x + 8, y - 26); g.lineTo(x + 8, y - 15); g.bezierCurveTo(x + 21, y - 8, x + 20, y + 21, x + 14, y + 21); g.lineTo(x - 14, y + 21); g.bezierCurveTo(x - 20, y + 21, x - 21, y - 8, x - 8, y - 15); g.closePath(); g.fillStyle = hgrad(g, x - 20, x + 20, lite(c, 0.5), c, dark(c, 0.1)); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); rr(g, x - 10, y - 31, 20, 7, 3, '#ffb3c8', INK, 1.8); }

/* ───────── syrup: press the pump; it sinks and settles ───────── */
const PUMP = 0.06;
export interface SyrupOpt { glass: Glass; kinds: [string, string, string][] }
export class Syrup extends Scene {
  private q: Glass; private o: SyrupOpt; private i = -1; private push = 0; private held = 0; private give = 0; private jet = new Jet(); private sink: { x: number; y: number; vy: number; r: number; ph: number; id: number; q: number }[] = []; private due = 0; private slide = 1; private note = 0;
  constructor(h: Host, o: SyrupOpt) { super(h); this.o = o; this.q = o.glass; this.canFinish = true; this.finishLabel = 'next'; this.tip = 'pickSyrup'; }
  private spot(i: number) { return { x: 34 + i * 41.7, y: 340 }; }
  private get n() { return this.q.syrups.reduce((a, b) => a + b.n, 0); }
  guide(t: number) { if (this.i < 0) return { x: this.spot(Math.floor(t / 1.1) % this.o.kinds.length).x, y: 344 }; return { x: 284, y: this.q.top - 62 + ((t % 1.2) < 0.5 ? 16 : 0) }; }
  private choose(i: number) { const id = this.o.kinds[i][0]; if (this.q.syrups.length >= 2 && !this.q.syrups.some((s) => s.id === id)) { this.h.sfx('wrong'); this.note = 1.6; return; } if (i !== this.i) { this.i = i; this.slide = 1; this.h.sfx('select'); } }
  private pump() { if (this.push > 0.3 || this.n >= 6 || this.slide > 0.3) return; const [id, c] = this.o.kinds[this.i], s = this.q.syrups.find((x) => x.id === id); if (s) s.n++; else this.q.syrups.push({ id, c, h: 0, n: 1 }); this.give = 0.3; this.held = 0.3; this.h.sfx('pump', { pitch: 1.1 + this.n * 0.05 }); }
  down(p: Pt) { if (Math.hypot(p.x - CLOTH.x, p.y - CLOTH.y) < 28 && this.n) { this.q.syrups = []; this.sink = []; this.jet = new Jet(); this.give = 0; this.h.sfx('remove'); return; } if (p.y > 300) { this.o.kinds.forEach((_, i) => { if (Math.abs(this.spot(i).x - p.x) < 21) this.choose(i); }); return; } if (this.i < 0) this.choose(0); else this.pump(); }
  assist() { if (this.i < 0) this.choose(0); else if (this.n < 2) this.pump(); }
  finish() { for (const s of this.q.syrups) s.h = s.n * PUMP; const n = this.n; this.end(n === 0 ? 0.85 : n <= 3 ? 1 : n === 4 ? 0.7 : 0.5); }
  update(dt: number) {
    const q = this.q; q.step(dt); this.bits.step(dt); this.note -= dt; this.slide = Math.max(0, this.slide - dt * 3.4); this.held = Math.max(0, this.held - dt); this.push += ((this.held > 0 || (this.p && this.p.y < 300 && this.i >= 0 && this.give > 0) ? 1 : 0) - this.push) * Math.min(1, dt * 16);
    if (this.give > 0 && this.push > 0.5) { this.give -= dt; this.due = this.i; this.jet.emit(CX + 2, q.top - 34, -8, 7, this.o.kinds[this.i][1], dt / 0.3 * PUMP); } else this.jet.stop();
    this.jet.step(dt, () => (q.full > 0.02 ? q.surface : BOT - 4), (x, a) => { q.poke(x, 90); if (q.full > 0.02) this.sink.push({ x: x + rnd(-3, 3), y: q.surface + 3, vy: rnd(60, 100), r: rnd(4, 7), ph: rnd(0, TAU), id: this.due, q: a }); else this.settle(this.due, a); if (Math.random() < 0.3) this.bits.splash(x, q.surface, this.o.kinds[this.due][1], 1, 30); });
    this.sink = this.sink.filter((b) => { b.vy += (52 - b.vy) * dt * 1.4; b.y += b.vy * dt; b.ph += dt * 3; b.x += Math.sin(b.ph) * 26 * dt; const f = BOT - 4 - q.syrups.reduce((a, s) => a + s.h, 0) * (q.h - 7); if (b.y < f) return true; this.settle(b.id, b.q); return false; });
    this.progress = clamp(this.n / 2) * 0.99; this.tip = this.note > 0 ? 'twoSyrups' : this.i < 0 ? 'pickSyrup' : this.n >= 4 ? 'tooSweet' : this.n ? 'sinking' : 'pressPump';
  }
  private settle(i: number, a: number) { const s = this.q.syrups.find((x) => x.id === this.o.kinds[i][0]); if (s) s.h = Math.min(s.n * PUMP, s.h + a); }
  draw(g: G) {
    const q = this.q; bench(g); if (this.i >= 0) { const c = this.o.kinds[this.i][1], x = 284 + this.slide * 120, y = q.top - 6, d = this.push * 13;
      // a wooden block brings the bottle up to the rim
      shadow(g, x, BOT + 4, 40, 8, 0.25); rr(g, x - 30, y + 62, 60, BOT - y - 62, 6, vgrad(g, y + 62, BOT, '#f0c48f', '#d99f63')); rr(g, x - 23, y - 14, 46, 78, 13, hgrad(g, x - 23, x + 23, lite(c, 0.55), c, dark(c, 0.12))); rr(g, x - 17, y + 10, 34, 32, 9, 'rgba(255,255,255,.9)', INK, 1.6); this.sprite(g, 'ing:' + this.o.kinds[this.i][0], x, y + 26, 28); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 16, y - 2); g.lineTo(x - 16, y + 4); g.stroke();
      rr(g, x - 4, y - 38 + d, 8, 28 - d, 2, '#e9eef6', INK, 1.8); rr(g, x - 13, y - 22, 26, 10, 4, '#fff', INK, 2);
      g.beginPath(); g.moveTo(x, y - 42 + d); g.lineTo(CX + 14 + this.slide * 120, y - 42 + d); g.quadraticCurveTo(CX + 4 + this.slide * 120, y - 42 + d, CX + 3 + this.slide * 120, y - 30 + d * 0.4); g.strokeStyle = INK; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#ffc2d6'; g.lineWidth = 7.5; g.stroke(); rr(g, x - 17, y - 53 + d, 34, 15, 7, '#ff9fbd'); paw(g, x + 2, y - 60 + d, 1.15, 0); }
    if (this.jet.busy) this.jet.draw(g);
    q.draw(g, { inside: () => { for (const b of this.sink) { const c = this.o.kinds[b.id][1]; g.globalAlpha = 0.28; ell(g, b.x + Math.sin(b.ph - 0.8) * 5, b.y - 13, b.r * 0.6, b.r * 1.7, c, null); g.globalAlpha = 0.85; ell(g, b.x, b.y, b.r, b.r * 0.85, dark(c, 0.06), null); g.globalAlpha = 1; } } });
    panel(g); this.o.kinds.forEach(([k, c, name], i) => { const s = this.spot(i), on = i === this.i, n = q.syrups.find((x) => x.id === k)?.n; if (on) rr(g, s.x - 20, 310, 40, 80, 12, '#ffe3ec', '#ff8fb1', 2); const y = s.y - (on ? 2 + Math.sin(this.t * 4) : 0); rr(g, s.x - 12, y - 14, 24, 36, 8, hgrad(g, s.x - 12, s.x + 12, lite(c, 0.45), c, dark(c, 0.1)), INK, 1.8); rr(g, s.x - 2, y - 22, 4, 8, 1, '#fff', INK, 1.4); rr(g, s.x - 12, y - 27, 18, 6, 3, '#ff9fbd', INK, 1.5); this.sprite(g, 'ing:' + k, s.x, y + 6, 20); label(g, name, s.x, s.y + 38); if (n) { ell(g, s.x + 13, 316, 9, 9, '#ff6f98', '#fff', 2); text(g, String(n), s.x + 13, 316.5, 11, '#fff', false); } });
    cloth(g, this.n > 0); this.bits.draw(g);
  }
}

/* ───────── ice: real cubes that splash, bump and float ───────── */
export class IceBar extends Scene {
  private q: Glass; private want: number; private hold: Cube | null = null; private out: (Cube & { life: number })[] = []; private from = 0;
  constructor(h: Host, o: { glass: Glass; want: number }) { super(h); this.q = o.glass; this.want = o.want; this.canFinish = true; this.finishLabel = 'next'; this.tip = 'dropIce'; }
  guide(t: number) { const k = clamp((t % 1.9) / 1.2); return { x: CX, y: lerp(344, this.q.top - 30, k) }; }
  down(p: Pt) {
    const i = this.q.cubes.findIndex((c) => Math.hypot(c.x - p.x, c.y - p.y) < 20);
    if (i >= 0) { this.hold = this.q.cubes.splice(i, 1)[0]; this.h.sfx('pickup', { pitch: 1.4 }); this.from = 1; } else if (p.y > 300 && this.q.cubes.length < 6) { this.hold = { x: p.x, y: p.y, vx: 0, vy: 0, a: rnd(0, 1), va: 0 }; this.h.sfx('pickup', { pitch: 1.3 }); this.from = 0; }
    if (this.hold) { this.hold.vx = p.x; this.hold.vy = p.y; }
  }
  private drop(x: number, y: number, vx = 0) { this.air.push({ x, y, vx, vy: 20, a: rnd(0, 6), va: rnd(-4, 4) }); }
  private air: Cube[] = [];
  up() { const c = this.hold; if (!c) return; this.hold = null; const P = this.p; if (P && !this.from && P.y > 296) { this.drop(CX + rnd(-16, 16), this.q.top - 70); return; } this.drop(P?.x ?? c.x, Math.min(P?.y ?? c.y, 284), clamp((P?.vx ?? 0) * 0.15, -120, 120)); }
  assist() { if (this.q.cubes.length + this.air.length < this.want) this.drop(CX + rnd(-16, 16), this.q.top - 60); }
  finish() { for (const a of this.air) this.q.cubes.push({ ...a, x: CX, y: this.q.top + 14 }); const n = this.q.cubes.length; this.end(n === 0 ? 0.9 : clamp(1 - Math.abs(n - this.want) * 0.2, 0.4)); }
  update(dt: number) {
    const q = this.q; q.step(dt); this.bits.step(dt); if (this.hold && this.p) { this.hold.x += (this.p.x - this.hold.x) * Math.min(1, dt * 24); this.hold.y += (this.p.y - 6 - this.hold.y) * Math.min(1, dt * 24); }
    this.air = this.air.filter((c) => { const y0 = c.y; c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt; const w = q.half(q.top); if (c.y > q.top && y0 <= q.top + 2 && Math.abs(c.x - CX) < w + 6) { c.x = clamp(c.x, CX - w + 14, CX + w - 14); q.cubes.push(c); const deep = q.full > 0.05; this.h.sfx('ice', { pitch: rnd(0.92, 1.1) }); if (deep) { this.splash = { x: c.x, c }; } return false; } if (c.y > 284) { if (c.vy < 90) { this.out.push({ ...c, life: 0.9 }); return false; } c.y = 284; c.vy *= -0.35; c.vx += Math.sign(c.x - CX || 1) * 60; this.h.sfx('knock', { pitch: 1.2 }); } return true; });
    if (this.splash && this.splash.c.y + 8 > q.surface) { q.poke(this.splash.x, 190); this.bits.splash(this.splash.x, q.surface, lite(q.tone, 0.15), 7, 80); this.h.sfx('plop', { pitch: 1.1 }); this.splash = null; }
    this.out = this.out.filter((c) => (c.life -= dt) > 0); const n = q.cubes.length; this.progress = clamp(n / this.want) * 0.99; this.tip = n === 0 ? 'dropIce' : n < this.want ? 'moreIce' : n === this.want ? 'exact' : 'lotsIce';
  } private splash: { x: number; c: Cube } | null = null;
  draw(g: G) {
    bench(g); this.q.draw(g); for (const c of this.out) { g.globalAlpha = c.life; cube(g, c.x, c.y, 13 * (0.6 + c.life * 0.4), c.a); ell(g, c.x, 294, 20 * (1 - c.life) + 6, 4, 'rgba(200,232,250,.8)', null); g.globalAlpha = 1; } for (const c of this.air) cube(g, c.x, c.y, 13, c.a);
    shadow(g, CX, 392, 120, 10, 0.25); ell(g, CX, 322, 112, 20, '#fff'); for (let i = 0; i < 11; i++) cube(g, CX - 84 + i * 17, 320 - (i % 3) * 8, 14, i * 1.3); g.beginPath(); g.moveTo(CX - 112, 322); g.bezierCurveTo(CX - 106, 376, CX - 84, 392, CX - 66, 392); g.lineTo(CX + 66, 392); g.bezierCurveTo(CX + 84, 392, CX + 106, 376, CX + 112, 322); g.bezierCurveTo(CX + 84, 348, CX - 84, 348, CX - 112, 322); g.fillStyle = hgrad(g, CX - 112, CX + 112, '#f4f9ff', '#c5dcf2', '#e6f1fb'); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke();
    if (this.hold) { cube(g, this.hold.x, this.hold.y, 14, this.hold.a + Math.sin(this.t * 3) * 0.1); paw(g, this.hold.x + 3, this.hold.y - 17, 1.1, 0.1); } text(g, `${this.q.cubes.length}/${this.want}`, 326, 36, 20); this.bits.draw(g);
  }
}

/* ───────── stir in the glass with a long spoon ───────── */
export class StirGlass extends Scene {
  private q: Glass; private sx = CX + 14; private sy = 0; private lx = -1; private ly = 0; private work = 0; private fast = 0; private over = 0; private auto = 0; private ph = 0; private wait = 0;
  constructor(h: Host, o: { glass: Glass }) { super(h); this.q = o.glass; this.sy = BOT - 26; }
  guide(t: number) { return { x: CX + Math.cos(t * 7) * 34, y: 190 + Math.sin(t * 7) * 20 }; }
  down(p: Pt) { this.lx = p.x; this.ly = p.y; this.auto = 0; }
  assist() { this.auto = 1.2; }
  update(dt: number) {
    const q = this.q; let sp = 0; this.bits.step(dt); this.auto = Math.max(0, this.auto - dt); let gx = CX + 14, gy = BOT - 30;
    if (this.auto) { this.ph += dt * 9; gx = CX + Math.cos(this.ph) * 34; gy = BOT - 44 + Math.sin(this.ph) * 16; sp = 330; }
    else if (this.p) { const p = this.p; sp = Math.hypot(p.x - this.lx, p.y - this.ly) / Math.max(dt, 0.008); this.lx = p.x; this.ly = p.y; gx = p.x; gy = lerp(q.surface + 26, BOT - 20, clamp((p.y - 120) / 130)); }
    this.fast += (sp - this.fast) * Math.min(1, dt * 7); const w = q.half(this.sy) - 14; const ox = this.sx; this.sx += (clamp(gx, CX - w, CX + w) - this.sx) * Math.min(1, dt * 20); this.sy += (gy - this.sy) * Math.min(1, dt * 12); const vx = (this.sx - ox) / dt;
    q.turn += (clamp(this.fast / 700) - q.turn) * Math.min(1, dt * 3); for (const c of q.cubes) { const d = Math.hypot(c.x - this.sx, c.y - this.sy); if (d < 32) { c.vx += vx * dt * 7; c.va += vx * dt * 0.08; } c.vx += Math.cos(this.t * 8 + c.y) * q.turn * 260 * dt; c.vy += Math.sin(this.t * 8 + c.x) * q.turn * 160 * dt; } q.step(dt);
    if (Math.abs(vx) > 60) q.poke(this.sx, vx * 0.05); const good = clamp(this.fast / 160) * clamp(1.6 - this.fast / 1500, 0.35); if (this.fast > 40) { this.work += good * dt / 2.7; 
      // one long swish runs into the next, so the water never stops moving; the spoon only now and then meets the glass
      this.snd('stirThin', clamp(0.42 - this.fast / 5000, 0.24, 0.42), 0.88 + clamp(this.fast / 1600) * 0.3);
      if (Math.abs(this.sx - CX) > w - 3 && Math.abs(gx - CX) > w) this.snd('glassTap', rnd(0.7, 1.6), rnd(0.92, 1.08));
      if (q.cubes.length) this.snd('iceNudge', rnd(1.5, 3), rnd(0.9, 1.1));
     }
    if (this.fast > 1500) { this.over += dt; this.bits.splash(CX + rnd(-30, 30), q.surface - 4, q.tone, 1, 60); }
    q.mix = clamp(this.work); this.progress = q.mix; this.tip = this.fast > 1500 ? 'tooFast' : q.mix > 0.7 ? 'nice' : 'stirGlass'; if (this.work >= 1 && (this.wait += dt) > 0.45) { q.turn = 0; this.end(1 - this.over * 0.15); }
  }
  draw(g: G) {
    const q = this.q; bench(g); const hx = lerp(this.sx, CX + 20, 0.4) + 14, hy = q.top - 62, a = Math.atan2(hx - this.sx, this.sy - hy), l = Math.hypot(hx - this.sx, this.sy - hy);
    const spoon = () => { g.save(); g.translate(this.sx, this.sy); g.rotate(a); rr(g, -3, -l, 6, l - 8, 3, hgrad(g, -3, 3, '#fff', '#c9d1e0'), INK, 1.8); ell(g, 0, 2, 10, 15, ball(g, 0, 0, 12, 16, '#dfe6f2'), INK, 2); g.restore(); };
    spoon(); q.draw(g, { spoon: () => { spoon(); if (q.full > 0.05) { g.globalAlpha = 0.45; g.fillStyle = q.tone; g.fillRect(CX - 70, q.surface + 6, 140, 300); g.globalAlpha = 1; } } }); g.save(); g.beginPath(); g.rect(0, 0, W, q.top + 3); g.clip(); spoon(); g.restore(); paw(g, hx + 1, hy + 8, 1.2, a + 0.2); if (!q.cold && !q.has('soda')) steam(g, CX, q.top - 6, this.t, 0.5); this.bits.draw(g);
  }
}

/* ───────── toppings for a drink ───────── */
export interface TopOpt { glass: Glass; items: [string, string][] }
export class TopGlass extends Scene {
  private q: Glass; private o: TopOpt; private hold: { i: number; x: number; y: number; sw: number } | null = null; private at: Record<string, { x: number; y: number; vy: number; ok: boolean; bob: number }> = {}; private cream = 0; private pearl: { x: number; y: number; vy: number; tx: number; ty: number; wait: number }[] = []; private lift = 0; private full = 0;
  constructor(h: Host, o: TopOpt) { super(h); this.o = o; this.q = o.glass; this.canFinish = true; this.finishLabel = 'pretty'; this.tip = 'topDrink'; }
  private spot(i: number) { return { x: 36 + i * 48, y: 342 }; }
  guide(t: number) { const k = clamp((t % 1.9) / 1.2); return { x: lerp(this.spot(3).x, CX, k), y: lerp(342, this.q.top - 20, k) }; }
  private goal(id: string) { const s = seat(this.q.cup, id, this.cream > 0.8), [x, y] = this.q.at(s[0], s[1]); return { x, y: this.cream > 0.8 ? y : Math.max(y, Math.min(this.q.surface - 1, y + 24)), s }; }
  private remove(id: string) { this.q.tops = this.q.tops.filter((x) => x !== id); delete this.at[id]; if (id === 'cream') this.cream = 0; if (id === 'tapioca') this.pearl = []; this.h.sfx('remove'); }
  down(p: Pt) { if (p.y > 300) { const i = this.o.items.findIndex((_, k) => Math.abs(this.spot(k).x - p.x) < 24); if (i < 0) return; const id = this.o.items[i][0]; if (this.q.tops.includes(id)) { this.remove(id); return; } if (this.q.tops.length >= 3) { this.full = 1.6; this.h.sfx('wrong'); return; } this.hold = { i, x: p.x, y: p.y, sw: 0 }; this.h.sfx('pickup', { pitch: 1.2 }); } }
  up() { const h = this.hold; if (!h) return; this.hold = null; const P = this.p; if (P && P.y > 300) this.let(h.i, CX, this.q.top - 96); else if (P && Math.abs(P.x - CX) < 90) this.let(h.i, P.x, Math.min(P.y - 6, this.q.top - 34)); else this.h.sfx('remove'); }
  private let(i: number, x: number, y: number) {
    const id = this.o.items[i][0]; this.q.tops.push(id); x = clamp(x, CX - 34, CX + 34);
    if (id === 'tapioca') { this.pearl = pearls(this.q.cup).map(([a, b], n) => { const [tx, ty] = this.q.at(a, b); const lid = this.cream > 0; return { x: clamp((lid ? CX : x) + rnd(-18, 18), CX - 40, CX + 40), y: lid ? this.q.top - 6 : y - n * 9 - rnd(0, 8), vy: 0, tx, ty, wait: lid ? 0.35 + rnd(0, 0.75) : 0 }; }); return; }
    if (id !== 'cream') this.at[id] = { x, y, vy: 0, ok: false, bob: 0 };
  }
  assist() { const n = this.q.tops.length; if (n < 2) { const i = this.o.items.findIndex(([id]) => id === (n ? 'cherry' : 'cream') && !this.q.tops.includes(id)); this.let(i >= 0 ? i : this.o.items.findIndex(([id]) => !this.q.tops.includes(id)), CX, this.q.top - 90); } }
  finish() { this.end(this.q.tops.length ? 1 : 0.8); }
  update(dt: number) {
    const q = this.q; q.step(dt); this.bits.step(dt); this.full -= dt; const h = this.hold; if (h && this.p) { const ox = h.x; h.x += (this.p.x - h.x) * Math.min(1, dt * 22); h.y += (this.p.y - 10 - h.y) * Math.min(1, dt * 22); h.sw += (clamp((ox - h.x) * 0.05, -0.5, 0.5) - h.sw) * Math.min(1, dt * 8); }
    if (q.tops.includes('cream') && this.cream < 1) { this.cream = Math.min(1, this.cream + dt / 1.1); this.snd('squeeze', 0.18, rnd(0.95, 1.1)); if (this.cream >= 1) this.h.sfx('dollop', { pitch: 1.2 }); }
    for (const [id, a] of Object.entries(this.at)) { const G0 = this.goal(id); if (!a.ok) { a.vy += 1000 * dt; a.y += a.vy * dt; a.x += (G0.x - a.x) * Math.min(1, dt * 9); if (a.y >= G0.y) { a.y = G0.y; a.ok = true; a.bob = 1; if (this.cream > 0.8) { this.h.sfx('softLand', { pitch: rnd(1, 1.25) }); this.bits.splash(a.x, a.y, '#fffaf2', 4, 40); } else { q.poke(a.x, 130); this.h.sfx('plop', { pitch: 1.1 }); this.bits.splash(a.x, a.y, q.tone, 5, 60); } } } else { a.bob = Math.max(0, a.bob - dt * 2.2); a.x += (G0.x - a.x) * Math.min(1, dt * 8); a.y += (G0.y - a.y) * Math.min(1, dt * 8); } }
    // cream makes room like a lid while pearls go in
    this.lift += ((this.cream > 0 && this.pearl.some((b) => b.wait > 0 || b.y < this.q.top + 14) ? 34 : 0) - this.lift) * Math.min(1, dt * 9);
    for (const b of this.pearl) { if (b.wait > 0) { b.wait -= dt; continue; } const w = b.y > q.surface && q.full > 0.05, was = b.y; b.vy = w ? b.vy + (120 - b.vy) * dt * 6 : b.vy + 1000 * dt; b.y += b.vy * dt; if (b.y > q.top) b.x += (b.tx - b.x) * Math.min(1, dt * (w ? 3 : 1)); if (was < q.surface && b.y >= q.surface) { q.poke(b.x, 60); this.snd('drip', 0.07, rnd(0.8, 1.1)); } if (b.y >= b.ty) { b.y = b.ty; b.x += (b.tx - b.x) * Math.min(1, dt * 12); b.vy = 0; } }
    this.progress = clamp(q.tops.length / 3) * 0.99; this.tip = this.full > 0 ? 'threeTops' : q.tops.length ? 'topMore' : 'topDrink';
  }
  draw(g: G) {
    const q = this.q; bench(g); q.draw(g, { spoon: () => { if (q.cold || q.has('soda')) straw(g, q); }, inside: () => { for (const b of this.pearl) if (b.wait <= 0 && b.y > q.top) pearl(g, b.x, b.y); } }); for (const b of this.pearl) if (b.wait <= 0 && b.y <= q.top) pearl(g, b.x, b.y);
    if (q.cold || q.has('soda')) { g.save(); g.beginPath(); g.rect(0, 0, W, q.top); g.clip(); straw(g, q); g.restore(); } else steam(g, CX, q.top - 8 - this.cream * 40, this.t, 0.5);
    g.save(); g.translate(0, -this.lift); if (this.cream > 0) q.cream(g, this.cream); if (q.tops.includes('cream') && this.cream < 1) { const a = this.t * 13, r = (1 - this.cream) * 34, x = CX + Math.cos(a) * r, y = q.top - 6 - this.cream * 48 + Math.sin(a) * 5; g.save(); g.translate(x, y); g.rotate(0.35); g.beginPath(); g.moveTo(-4, 0); g.lineTo(4, 0); g.lineTo(22, -56); g.quadraticCurveTo(0, -70, -22, -56); g.closePath(); g.fillStyle = hgrad(g, -22, 22, '#fff', '#ffd3e2'); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.2; g.stroke(); paw(g, 4, -62, 1.15); g.restore(); }
    Object.entries(this.at).sort((a, b) => a[1].y - b[1].y).forEach(([id, a]) => { const [, , v, r, s] = this.goal(id).s, float = this.cream > 0.8 || !a.ok ? 0 : Math.sin(this.t * 2 + a.x) * 1.6, sq = Math.sin(a.bob * 9) * a.bob * 0.16; g.save(); g.translate(a.x, a.y + float); g.scale(1 + sq, 1 - sq); g.rotate(a.ok ? r + float * 0.03 : r + Math.sin(this.t * 12) * 0.12); this.topping(g, id, v, 0, 0, s * K); g.restore(); }); g.restore();
    panel(g); this.o.items.forEach(([id, name], i) => { const s = this.spot(i), on = q.tops.includes(id); if (on) rr(g, s.x - 23, 310, 46, 80, 12, '#e3f7e8', '#7fcf9d', 2); g.globalAlpha = this.hold?.i === i ? 0.35 : 1; this.topping(g, id, 0, s.x, s.y + 10, 1.05); g.globalAlpha = 1; label(g, name, s.x, s.y + 36); if (on) { ell(g, s.x + 15, 317, 8, 8, '#5fc48a', '#fff', 2); g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(s.x + 11, 317); g.lineTo(s.x + 14, 320); g.lineTo(s.x + 19, 314); g.stroke(); } });
    if (this.hold) { const h = this.hold; g.save(); g.translate(h.x, h.y - 12); g.rotate(h.sw); this.topping(g, this.o.items[h.i][0], 0, 0, 14, 1.35); g.restore(); paw(g, h.x, h.y - 34, 1.15); } this.bits.draw(g);
  }
  private topping(g: G, id: string, v: number, x: number, y: number, s: number) { if (id === 'tapioca') { for (const [a, b] of [[-8, -4], [0, -3], [8, -4], [-4, -11], [4, -11], [0, -18]]) pearl(g, x + a * s, y + b * s, 5.4 * s); return; } const im = this.h.img(`top:${id}:${v}${id === 'cream' ? ':#fffaf2' : ''}`), z = 48 * s; if (im) g.drawImage(im, x - z / 2, y - z * 38 / 48, z, z); }
}
const pearl = (g: G, x: number, y: number, r = 6.4) => ell(g, x, y, r, r, ball(g, x, y, r * 1.3, r * 1.3, '#4a3032'), 'rgba(40,20,25,.7)', 1.2);
void H;
