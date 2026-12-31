/**
 * Decorating by hand. Toppings are picked up from their dishes, hang from the
 * paw, drop with weight, sink into cream and nudge their neighbours. Sprinkles
 * come out of a shaker, cream out of a piping bag.
 */
import { Scene, type Host, type Pt } from './scene';
import { CX, CY, INK, clamp, counterTop, dark, dishTop, dollop, ell, lerp, lite, rnd, rr, shadow, text, topArea, type G, type TopKind } from './draw';
import { paw } from './pour';
import { bag } from './finish';
import { GRAINS, GRAIN_COLORS, footOf, highOf, lipPath, roomOf, type Placed } from '../lab/toppingArt';

/** a dish painted by the page (cake bench, dessert bench) instead of one seen from above */
export interface Backdrop {
  /** sprite id of the picture, 300×210 units, painted 360 wide */
  img: string;
  cx: number; cy: number; rx: number; ry: number;
  /** cream colour if things sink in, null if the top is firm */
  soft: string | null;
  /** piped cream already there, that fruit can sit on */
  mounts: { x: number; y: number; h: number; r: number }[];
  max: number;
  out: (list: Placed[]) => void;
  cheer?: () => void;
}
export interface GarnishOpt { items: string[]; on: TopKind; base: string; base2?: string; need?: number; cream?: string; back?: Backdrop }

const OY = 18, K = 1.2;
interface Item { id: string; v: number; x: number; y: number; s: number; a: number; z: number; vz: number; q: number; vq: number; sink: number; u: number; landed: boolean; ph: number; grow?: number; fly?: { x: number; y: number; k: number } }
interface Hold { id: string; v: number; a: number; s: number; x: number; y: number; tx: number; ty: number; tilt: number; vt: number; from: Pt; moved: boolean; placed: boolean; travel: number; still: number; cur: Item | null; made: number }

export class Garnish extends Scene {
  private o: GarnishOpt; private items: string[]; private need: number; private put: Item[] = []; private away: { it: Item; k: number; x: number; y: number }[] = []; private hold: Hold | null = null;
  private cx = CX; private cy = CY; private rx: number; private ry: number; private per = 1; private size: number; private soft: string | null; private liquid: boolean; private rows: number; private cheered = false; private full = 0; private pc: string;
  constructor(h: Host, o: GarnishOpt) {
    super(h); this.o = o; this.items = o.items; this.need = o.need ?? 5; this.finishLabel = 'pretty'; this.pc = o.cream ?? '#fffaf2';
    const b = o.back;
    if (b) { this.cx = b.cx * K; this.cy = b.cy * K + OY; this.rx = b.rx * K; this.ry = b.ry * K; this.per = b.ry / b.rx; this.size = K; this.soft = b.soft; if (b.soft) this.pc = b.soft; }
    else { [this.rx, this.ry] = topArea(o.on); this.size = this.need <= 2 ? 2 : this.need > 7 ? 1.32 : 1.55; this.soft = o.cream ?? (['tart', 'soup', 'glass', 'ramekin', 'cup'].includes(o.on) ? o.base : null); }
    this.liquid = o.on === 'soup' || o.on === 'glass'; this.rows = this.items.length > 6 ? 2 : 1;
  }

  /* ── the little dishes ── */
  private slot(i: number) { const per = Math.ceil(this.items.length / this.rows), r = Math.floor(i / per), n = Math.min(per, this.items.length - r * per); return { x: CX + (i % per - (n - 1) / 2) * Math.min(84, 336 / per), y: this.rows === 2 ? 314 + r * 47 : 366 }; }
  private get trayTop() { return this.rows === 2 ? 286 : 334; }
  private count() { let g = 0, n = 0; for (const q of this.put) if (q.id === 'sprinkles') g++; else n++; return n + Math.min(3, Math.ceil(g / 2)); }
  private isFull(id: string) { const max = this.o.back?.max ?? 14; return id === 'sprinkles' ? this.put.filter((q) => q.id === id).length >= 9 : this.put.filter((q) => q.id !== 'sprinkles').length >= max; }
  private inside(x: number, y: number, k = 1.06) { return ((x - this.cx) / (this.rx * k)) ** 2 + ((y - this.cy) / (this.ry * k)) ** 2 <= 1; }

  /** what closes around something pressed in here (null: firm) */
  private softAt(p: Item) { if (p.u > 0) return this.pc; if (this.o.cream && Math.hypot(p.x - CX, p.y - CY) > this.rx * 0.68) return null; return this.soft; }
  /** keep things on the pastry itself, not on the plate between */
  private seat(x: number, y: number) {
    const S = this.o.back ? null : this.o.on === 'donuts' ? [[-52, -42], [52, -42], [0, 48]] : this.o.on === 'eclairs' ? [[0, -62], [0, -4], [0, 54]] : null; if (!S) return { x, y };
    let b = S[0], bd = 1e9; for (const q of S) { const d = Math.hypot((x - CX - q[0]) * (S.length && this.o.on === 'eclairs' ? 0.1 : 1), y - CY - q[1]); if (d < bd) { bd = d; b = q; } }
    const dx = x - CX - b[0], dy = y - CY - b[1];
    if (this.o.on === 'eclairs') return { x: CX + b[0] + clamp(dx, -70, 70), y: CY + b[1] + clamp(dy, -5, 5) };
    const d = Math.hypot(dx, dy) || 0.01, k = clamp(d, 22, 33) / d; return { x: CX + b[0] + dx * k, y: CY + b[1] + dy * k };
  }
  guide(t: number) { const k = clamp((t % 2) / 1.3), s = this.slot(0), a = this.put.length * 2.4; return { x: lerp(s.x, this.cx + Math.cos(a) * this.rx * 0.4, k), y: lerp(s.y, this.cy + Math.sin(a) * this.ry * 0.4 + 12, k) }; }

  private make(id: string, x: number, y: number, p: Partial<Item> = {}): Item { return { id, v: Math.floor(rnd(0, 3)), x, y, s: 1, a: rnd(-0.16, 0.16), z: 26, vz: 0, q: 0, vq: 0, sink: 0, u: 0, landed: false, ph: rnd(0, 6), ...p }; }

  down(p: Pt) {
    let id = '', x = p.x, y = p.y, it: Item | null = null;
    if (p.y > this.trayTop) {
      let b = 40; this.items.forEach((q, i) => { const s = this.slot(i), d = Math.hypot(s.x - p.x, (s.y - p.y) * 1.1); if (d < b) { b = d; id = q; x = s.x; y = s.y; } });
      if (!id) return;
      if (this.isFull(id)) { this.full = 1.6; this.h.sfx('wrong'); return; }
    } else {
      let b = 26; for (const q of this.put) { if (q.id === 'sprinkles' || q.fly) continue; const d = Math.hypot(q.x - p.x, q.y - q.u - highOf(q.id) * 0.45 * this.size * q.s - p.y) - (q.u ? 6 : 0); if (d < b) { b = d; it = q; } }
      if (!it) return; this.put.splice(this.put.indexOf(it), 1); id = it.id; x = it.x; y = it.y - it.u; if (id === 'cream') this.settleRiders();
      if (this.soft && footOf(it.id, it.v)) this.bits.splash(x, y, this.softAt(it) ?? this.pc, 3, 40);
    }
    this.hold = { id, v: it?.v ?? Math.floor(rnd(0, 3)), a: it?.a ?? rnd(-0.14, 0.14), s: it?.s ?? 1, x, y, tx: x, ty: y, tilt: 0, vt: 0, from: p, moved: false, placed: !!it, travel: 0, still: 0, cur: null, made: 0 };
    this.h.sfx('pickup', { pitch: rnd(0.95, 1.15) });
  }
  private tool(h: Hold) { return !h.placed && (h.id === 'sprinkles' || h.id === 'cream'); }
  move(p: Pt) {
    const h = this.hold; if (!h) return;
    if (Math.hypot(p.x - h.from.x, p.y - h.from.y) > 9) h.moved = true;
    if (h.moved) { h.travel += Math.hypot(p.x - h.tx, p.y - 16 - h.ty); h.tx = p.x; h.ty = p.y - 16; }
  }
  up() {
    const h = this.hold; if (!h) return; this.hold = null; const { id } = h;
    if (h.cur) { this.setCream(h.cur); return; }
    if (!h.moved) {
      // a tap: turn what is there, or let the topping find its own place
      if (h.placed) { this.put.push(this.make(id, h.x, h.y, { v: (h.v + 1) % 3, a: rnd(-0.3, 0.3), s: h.s, z: 1, vz: 130 })); this.h.sfx('flip', { pitch: 1.2 }); }
      else this.auto(id, h.x, h.y);
      return;
    }
    if (!this.inside(h.tx, h.ty, 1.14)) { if (!this.tool(h)) this.send(this.make(id, h.x, h.y, { v: h.v, s: h.s, a: h.a })); this.h.sfx('remove'); return; }
    const { x, y } = this.seat(h.tx, h.ty);
    if (this.tool(h)) { if (h.made) return; if (id === 'sprinkles') this.pinch(x, y); else this.put.push(this.make(id, x, y, { s: 0.2, grow: 0.95, z: 0, sink: 1 })), this.h.sfx('pop'); return; }
    this.put.push(this.make(id, x, y, { v: h.v, s: h.s, a: clamp(h.a + h.tilt * 0.4, -0.4, 0.4), z: 24 * this.size }));
  }
  private send(it: Item) { const i = Math.max(0, this.items.indexOf(it.id)), s = this.slot(i); this.away.push({ it, k: 0, x: s.x, y: s.y }); }

  /** a free spot, well away from the others */
  private free() { let best = { x: this.cx, y: this.cy }, bd = -1; const n = this.put.length; for (let i = 0; i < 26; i++) { const a = i * 2.4 + n, r = Math.sqrt((i + 0.5) / 26) * 0.8, x = this.cx + Math.cos(a) * this.rx * r, y = this.cy + Math.sin(a) * this.ry * r; let d = 1e3; for (const q of this.put) if (q.id !== 'sprinkles') d = Math.min(d, Math.hypot(q.x - x, (q.y - y) / this.per)); d = Math.min(d, 60) + rnd(0, 6); if (d > bd) { bd = d; best = { x, y }; } } return this.seat(best.x, best.y); }
  private auto(id: string, x0: number, y0: number) {
    const s = this.free();
    if (id === 'sprinkles') { this.pinch(s.x, s.y); this.pinch(this.cx * 2 - s.x, this.cy * 2 - s.y); return; }
    if (id === 'cream') { this.put.push(this.make(id, s.x, s.y, { s: 0.2, grow: 0.95, z: 0, sink: 1 })); this.h.sfx('pop'); return; }
    this.put.push(this.make(id, x0, y0, { fly: { ...s, k: 0 }, z: 0 }));
  }
  private pinch(x: number, y: number) { if (this.isFull('sprinkles')) return; const r = 9 * this.size; let px = x + rnd(-r, r), py = y + rnd(-r, r) * this.per; const d = Math.hypot((px - this.cx) / this.rx, (py - this.cy) / this.ry); if (d > 0.82) { px = this.cx + (px - this.cx) / d * 0.82; py = this.cy + (py - this.cy) / d * 0.82; } const e = this.seat(px, py); this.put.push(this.make('sprinkles', e.x, e.y, { z: 74, vz: -30 })); this.snd('shaker', 0.1, rnd(0.9, 1.15)); }
  private setCream(c: Item) { c.vq += 2.4; this.h.sfx('pop', { pitch: 1.25 - c.s * 0.3 }); }
  /** whatever sat on a rosette that was taken away comes down */
  private settleRiders() { for (const q of this.put) if (q.u > 0 && q.landed && !this.mount(q.x, q.y, q)) { q.z = q.u; q.u = 0; q.vz = 0; q.landed = false; } }
  private mount(x: number, y: number, me: Item): { x: number; y: number; h: number } | null {
    const S = this.size, taken = (mx: number, my: number) => this.put.some((q) => q !== me && q.u > 0 && Math.hypot(q.x - mx, q.y - my) < 7);
    for (const q of this.put) if (q.id === 'cream' && q !== me && Math.hypot(q.x - x, (q.y - 6 * S - y)) < 14 * S * q.s && !taken(q.x, q.y + 0.2)) return { x: q.x, y: q.y + 0.2, h: 15 * S * q.s };
    for (const m of this.o.back?.mounts ?? []) { const mx = m.x * K, my = m.y * K + OY; if (Math.hypot(mx - x, my - m.h * K * 0.4 - y) < m.r * K && !taken(mx, my + 0.2)) return { x: mx, y: my + 0.2, h: m.h * K }; }
    return null;
  }
  private rides(id: string) { return id !== 'cream' && id !== 'sprinkles'; }

  private land(p: Item, hit: number) {
    const S = this.size;
    if (!p.landed) {
      p.landed = true;
      if (this.rides(p.id)) { const m = this.mount(p.x, p.y, p); if (m) { p.x = m.x; p.y = m.y; p.u = m.h; for (const q of this.put) if (q.id === 'cream' && Math.hypot(q.x - m.x, q.y - m.y) < 2) q.vq += 3; } }
      if (p.id !== 'sprinkles') this.h.sfx(p.id === 'chocolate' ? 'knock' : p.id === 'cream' ? 'dollop' : 'softLand', { pitch: clamp(1.45 - roomOf(p.id, p.v) * 0.04, 0.8, 1.4) + rnd(-0.06, 0.06) });
      if (this.liquid) { this.bits.splash(p.x, p.y, lite(this.o.base, 0.3), 5, 60); this.snd('plop', 0.2, 1.2); } else { const c = this.softAt(p); if (c && footOf(p.id, p.v)) this.bits.splash(p.x, p.y - p.u, c, 4, 34); }
      for (const q of this.put) if (q !== p && q.landed && q.id !== 'sprinkles') { const d = Math.hypot(q.x - p.x, (q.y - p.y) / this.per); if (d < 60 * S) q.vq += (1 - d / (60 * S)) * 1.5; }
      if (this.count() >= 3 && !this.cheered) { this.cheered = true; this.o.back?.cheer?.(); this.bits.spark(p.x, p.y - 16, 6); }
    }
    p.vq += clamp(hit / 90, 0, 4.5);
  }

  update(dt: number) {
    this.bits.step(dt); this.full = Math.max(0, this.full - dt); const S = this.size, h = this.hold;
    if (h) {
      const k = Math.min(1, dt * 20), ox = h.x; h.x += (h.tx - h.x) * k; h.y += (h.ty - h.y) * k; const vx = (h.x - ox) / Math.max(dt, 0.001);
      h.vt += (clamp(-vx * 0.0018, -0.55, 0.55) - h.tilt) * 190 * dt - h.vt * 9 * dt; h.tilt += h.vt * dt;
      const over = h.moved && this.inside(h.tx, h.ty, 1.02);
      if (this.tool(h) && h.id === 'sprinkles' && over && h.travel > 34) { h.travel = 0; h.made++; this.pinch(h.x, h.y); }
      if (this.tool(h) && h.id === 'cream') {
        const c = h.cur, far = c ? Math.hypot(h.tx - c.x, h.ty - c.y) > (this.o.on === 'eclairs' ? 24 : 13) * S : false;
        h.still = over && Math.hypot(h.tx - h.x, h.ty - h.y) < 3 ? h.still + dt : 0;
        if (c && far) { this.setCream(c); h.cur = null; h.still = 0; }
        else if (c) { c.s = Math.min(1.25, c.s + dt * 0.95); c.q = Math.sin(this.t * 26) * 0.03; this.snd('squeeze', 0.17, rnd(0.95, 1.1)); }
        else if (h.still > 0.1) { if (this.isFull('cream')) this.full = 1.6; else if (!this.put.some((q) => q.id === 'cream' && Math.hypot(q.x - h.tx, q.y - h.ty) < 10 * S)) { h.made++; const e = this.seat(h.tx, h.ty); h.cur = this.make('cream', e.x, e.y, { s: 0.25, z: 0, landed: true, sink: 1, a: 0 }); this.put.push(h.cur); } }
      }
    }
    for (const p of this.put) {
      if (p.fly) { const f = p.fly, x0 = p.x, y0 = p.y; f.k += dt / 0.46; const k = clamp(f.k), e = dt / 0.46 / Math.max(0.02, 1 - (f.k - dt / 0.46)); p.x = lerp(x0, f.x, clamp(e)); p.y = lerp(y0, f.y, clamp(e)); p.z = Math.sin(k * Math.PI * 0.86) * 62; if (k >= 1) { p.x = f.x; p.y = f.y; p.fly = undefined; p.vz = -190; } continue; }
      if (p.grow) { p.s += (p.grow - p.s) * Math.min(1, dt * 9); if (p.grow - p.s < 0.02) { p.s = p.grow; p.grow = undefined; p.landed = true; this.setCream(p); } continue; }
      if (p.id === 'sprinkles') { if (p.z > -90) { p.vz -= 700 * dt; p.z += p.vz * dt; if (p.z <= -90) { p.z = -90; } } continue; }
      if (p.z > 0 || p.vz > 0) {
        p.vz -= 980 * dt; p.z += p.vz * dt;
        if (p.z <= 0) { const hit = -p.vz; p.z = 0; p.vz = 0; this.land(p, hit); if (!this.soft && !p.u && hit > 130) { p.vz = hit * 0.24; p.z = 0.1; } }
      } else { if (!p.landed) this.land(p, 60); p.sink += (1 - p.sink) * Math.min(1, dt * 9); }
      p.vq += (-p.q * 260 - p.vq * 10) * dt; p.q = clamp(p.q + p.vq * dt, -0.3, 0.3);
    }
    // toppings make room for each other
    const L = this.put.filter((p) => p.landed && !p.u && p.id !== 'sprinkles');
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], want = (roomOf(a.id, a.v) * a.s + roomOf(b.id, b.v) * b.s) * S * 0.86; let dx = b.x - a.x, dy = (b.y - a.y) / this.per; const d = Math.hypot(dx, dy) || 0.01;
      if (d < want) { if (d < 0.1) { dx = 0.1; dy = 0.05; } const f = (want - d) / d * Math.min(0.5, dt * 7), wa = h?.cur === a ? 0 : 1, wb = h?.cur === b ? 0 : 1; this.shift(a, -dx * f * wa, -dy * f * wa * this.per); this.shift(b, dx * f * wb, dy * f * wb * this.per); }
    }
    this.away = this.away.filter((w) => { w.k += dt / 0.4; return w.k < 1; });
    const n = this.count(), b = this.o.back; this.progress = b ? clamp(n / 6) : clamp(n / this.need); this.canFinish = (!h && !!b) || n >= Math.min(this.need, 3) || n >= this.need;
    this.tip = this.full ? 'dishFull' : h && this.tool(h) ? (h.id === 'cream' ? 'squeezeTop' : 'shakeTop') : n === 0 ? 'placeTops' : n < 3 ? 'turnTop' : 'addMore';
  }
  private shift(p: Item, dx: number, dy: number) {
    const x0 = p.x, y0 = p.y; let x = x0 + dx, y = y0 + dy; const d = Math.hypot((x - this.cx) / this.rx, (y - this.cy) / this.ry); if (d > 0.96) { x = this.cx + (x - this.cx) / d * 0.96; y = this.cy + (y - this.cy) / d * 0.96; }
    if (p.id === 'cream') for (const q of this.put) if (q.u > 0 && Math.hypot(q.x - x0, q.y - y0) < 2) { q.x += x - x0; q.y += y - y0; }
    const e = this.seat(x, y); p.x = e.x; p.y = e.y;
  }

  private result(): Placed[] { return this.put.filter((q) => !q.fly).map((q) => ({ id: q.id, v: q.v, x: Math.round(q.x / K * 10) / 10, y: Math.round((q.y - OY) / K * 10) / 10, a: Math.round(q.a * 100) / 100, s: Math.round((q.grow ?? q.s) * 100) / 100, u: Math.round(q.u / K * 10) / 10 })); }
  finish() {
    for (const q of this.put) if (q.fly) { q.x = q.fly.x; q.y = q.fly.y; q.fly = undefined; }
    this.o.back?.out(this.result());
    const L = this.put, n = this.count(); if (!L.length) { this.end(0.4); return; }
    const mx = L.reduce((a, q) => a + (q.x - this.cx) / this.rx, 0) / L.length, my = L.reduce((a, q) => a + (q.y - this.cy) / this.ry, 0) / L.length;
    this.end(0.62 + 0.38 * clamp(n / this.need) - Math.max(0, Math.hypot(mx, my) - 0.22) * 0.4);
  }
  private helped = 0;
  assist() { if (!this.o.back && this.count() >= this.need) { this.finish(); return; } const i = this.helped++ % this.items.length, id = this.items[i], s = this.slot(i); if (this.isFull(id)) { this.full = 1.6; if (!this.o.back) this.finish(); return; } this.auto(id, s.x, s.y); }

  /* ── painting ── */
  private art(g: G, id: string, v: number, x: number, y: number, s: number, a: number, q = 0) {
    const im = this.h.img(`top:${id}:${v}${id === 'cream' ? ':' + this.pc : ''}`); if (!im) return;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s * (1 + q), s * (1 - q)); g.drawImage(im, -24, -38, 48, 48); g.restore();
  }
  private grains(g: G, p: Item) {
    const S = this.size; g.save(); g.lineWidth = 0.7; g.strokeStyle = 'rgba(107,74,90,.45)'; const c = Math.cos(p.v * 118 * 0.01745), s = Math.sin(p.v * 118 * 0.01745);
    GRAINS.forEach(([x, y, a, k], i) => { const z = Math.max(0, p.z + i * 9); g.save(); g.translate(p.x + (x * c - y * s) * S, p.y + (x * s + y * c) * 0.8 * S - z); g.rotate(a * 0.01745 + z * 0.09); rr(g, -3 * S, -1.2 * S, 6 * S, 2.4 * S, 1.2 * S, GRAIN_COLORS[k], 'rgba(107,74,90,.45)', 0.7); g.restore(); }); g.restore();
  }
  private piece(g: G, p: Item) {
    if (p.id === 'sprinkles') { this.grains(g, p); return; }
    const S = this.size * p.s, w = footOf(p.id, p.v) * S, bob = this.liquid && p.landed ? Math.sin(this.t * 1.7 + p.ph) * 1.3 : 0, y = p.y - p.u + bob, sc = this.softAt(p), lip = sc !== null && w > 0 && p.id !== 'cream', up = clamp(p.z / 60), sw = (w || 10 * S) * (1.25 - up * 0.3);
    shadow(g, p.x + 3 + p.z * 0.12, y + 3, sw, sw * 0.5, 0.34 * (1 - up * 0.6));
    if (lip && p.sink > 0.02) { g.globalAlpha = p.sink * 0.5; ell(g, p.x, y + 1, w * 1.2, w * 0.56, dark(sc!, 0.16), null); g.globalAlpha = 1; }
    this.art(g, p.id, p.v, p.x, y - p.z + (lip ? p.sink * 3.4 * S : 0), S, p.a * (0.4 + 0.6 * clamp(1 - up)) + (this.liquid ? bob * 0.03 : 0), p.q);
    if (lip && p.sink > 0.05) { g.save(); g.translate(p.x, y); g.scale(1 + p.q * 0.6, p.sink); const L = new Path2D(lipPath(w)); g.fillStyle = sc!; g.globalAlpha = this.liquid ? 0.8 : 1; g.fill(L); g.globalAlpha = 0.5; g.strokeStyle = dark(sc!, 0.22); g.lineWidth = 1; g.stroke(L); g.globalAlpha = 0.8; g.beginPath(); g.moveTo(-w * 0.7, w * 0.52); g.quadraticCurveTo(-w * 0.3, w * 0.7, w * 0.1, w * 0.68); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6; g.lineCap = 'round'; g.stroke(); g.restore(); }
    if (this.liquid && p.landed) { const k = (this.t * 0.5 + p.ph) % 1; g.globalAlpha = (1 - k) * 0.35; ell(g, p.x, y + 2, (w || 12) * (1.2 + k * 0.7), (w || 12) * (0.55 + k * 0.35), undefined, '#fff', 1.4); g.globalAlpha = 1; }
  }
  private shaker(g: G, x: number, y: number, a: number) {
    g.save(); g.translate(x, y); g.rotate(a); rr(g, -15, -52, 30, 34, 9, 'rgba(255,240,247,.95)'); for (let i = 0; i < 14; i++) ell(g, -10 + (i * 7) % 21, -46 + (i * 11) % 24, 2.6, 1.6, GRAIN_COLORS[i % 5], null); rr(g, -13, -20, 26, 12, 4, '#8fd3f7'); for (const k of [-6, 0, 6]) ell(g, k, -8.6, 1.5, 1, INK, null); paw(g, 17, -36, 0.95, 0.3); g.restore();
  }
  draw(g: G) {
    const b = this.o.back, S = this.size; counterTop(g);
    if (b) { const im = this.h.img(b.img); shadow(g, CX, OY + 176 * K, 150, 34, 0.22); if (im) g.drawImage(im, 0, OY, 360, 252); }
    else { dishTop(g, this.o.on, this.o.base, this.o.base2); if (this.o.cream) dollop(g, CX, CY, this.rx * 0.66, this.o.cream); }
    for (const p of [...this.put].sort((x, y) => Number(y.id === 'sprinkles') - Number(x.id === 'sprinkles') || x.y - y.y)) if (!p.fly) this.piece(g, p);
    const h = this.hold;
    if (h && h.moved && this.inside(h.x, h.y, 1.1)) shadow(g, h.x + 4, h.y + 3, 15 * S, 7.5 * S, 0.26);
    // the toppings waiting in their dishes
    rr(g, 8, this.trayTop, 344, 396 - this.trayTop, 18, 'rgba(255,255,255,.94)');
    this.items.forEach((id, i) => {
      const s = this.slot(i), k = this.rows === 2 ? 0.8 : 1; shadow(g, s.x, s.y + 8, 27 * k, 7, 0.2); ell(g, s.x, s.y + 5, 27 * k, 10 * k, '#fff', INK, 1.8); ell(g, s.x, s.y + 3.4, 21 * k, 6.6 * k, '#f6eef8', null);
      if (id === 'sprinkles') this.sprite(g, 'ing:sprinkles', s.x, s.y - 8 * k, 40 * k);
      else if (id === 'cream') this.art(g, id, 0, s.x, s.y + 5, 1.2 * k, 0);
      else { const f = 0.94 * k; this.art(g, id, 1, s.x + 9 * k, s.y + 1, f, 0.12); this.art(g, id, 2, s.x - 9 * k, s.y + 2, f, -0.12); this.art(g, id, 0, s.x, s.y + 6, f, 0); }
      const w = this.h.words['top:' + id] ?? this.h.words['ing:' + id]; if (w) text(g, w, s.x, s.y + 22, this.rows === 2 ? 9.5 : 11);
    });
    for (const p of this.put) if (p.fly) this.art(g, p.id, p.v, p.x, p.y - p.z, S, p.a + p.z * 0.004);
    for (const w of this.away) this.art(g, w.it.id, w.it.v, lerp(w.it.x, w.x, w.k), lerp(w.it.y, w.y, w.k) - Math.sin(w.k * Math.PI) * 34, S * lerp(w.it.s, 0.8, w.k), w.it.a);
    this.bits.draw(g);
    if (h) {
      if (this.tool(h) && h.id === 'sprinkles') this.shaker(g, h.x, h.y - 30, h.tilt * 1.6);
      else if (this.tool(h)) bag(g, h.x, h.y - (h.cur ? 19 * S * h.cur.s : 14), this.pc, h.cur ? 0.7 + Math.sin(this.t * 20) * 0.2 : 0);
      else { const lift = 22 * S, top = highOf(h.id) * S * h.s; g.save(); g.translate(h.x, h.y - lift - top); g.rotate(h.tilt); this.art(g, h.id, h.v, 0, top, S * h.s, h.a * 0.4); paw(g, 3, -5, 0.95, 0.1); g.restore(); }
    }
  }
}
