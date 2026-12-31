/** Preparing: adding, cracking, mixing, whipping, kneading, rolling, cutting. */
import { Fluid } from './fluid';
import { ING } from '../cafeRecipes';
import { Jet, LIQUID, POWDER, Pile, leanFor, lipOf, paw, puddle, tipBowl, type Bowl, type Inside } from './pour';
import { Scene, type Host, type Pt } from './scene';
import { CX, H, INK, TAU, W, ball, bowlBack, bowlGloss, clamp, counterTop, dark, ell, hex, lerp, lite, mixc, rgb, rnd, rr, shadow, sideView, text, tool, vgrad, wrist, type G, type Tool } from './draw';

const toneOf = (id: string) => id === 'water' ? '#cdeafc' : ING[id]?.tint ?? ING[id]?.color ?? '#ffffff';

/* ───────── add: tip every ingredient into the bowl ───────── */
/** free measuring: bowls refill, and the cook decides when it is enough */
export interface FreeAdd { need?: Record<string, number>; optional?: string[]; max?: number; help?: string; on?: (id: string, n: number) => void; out: (counts: Record<string, number>) => void }
interface Item { id: string; x: number; y: number; hx: number; hy: number; left: number; tilt: number; dir: 1 | -1; jet: Jet; kind: Inside; r: number }
const RIM = 168, FLOOR = 296;
export class Add extends Scene {
  private items: Item[]; private grab = -1; private auto = -1; private pile = new Pile(CX, 122, RIM, FLOOR);
  private fall: { x: number; y: number; vx: number; vy: number; c: string; r: number; a: number; id?: string; rot: number; hop: number }[] = [];
  private chunks: { id: string; x: number; y: number; rot: number; sq: number }[] = [];
  private spilt = 0; private wet: { x: number; s: number; c: string }[] = []; private wait = 0; private free?: FreeAdd; private n: Record<string, number> = {}; private note = 0;
  constructor(h: Host, o: { items: string[]; base?: string; free?: FreeAdd }) {
    super(h); this.free = o.free; if (o.free) { this.finishLabel = 'next'; this.tip = o.free.need ? 'measure' : 'pickFlavor'; }
    if (o.base) { this.pile.liquid(CX, o.base, 5200, mixc); this.pile.level = 262; }
    const n = o.items.length;
    this.items = o.items.map((id, i) => { const two = n > 6, per = two ? Math.ceil(n / 2) : n, hx = W / 2 + ((i % per) - (per - 1) / 2) * Math.min(86, 320 / per), hy = two ? (i < per ? 312 : 361) : 338; return { id, hx, hy, x: hx, y: hy, left: 1, tilt: 0, dir: 1, jet: new Jet(), kind: LIQUID.has(id) ? 'liquid' : POWDER.has(id) ? 'powder' : 'pieces', r: two ? 24 : Math.min(38, 160 / n) }; });
  }
  guide(t: number) { const i = this.items.find((k) => k.left > 0); if (!i) return null; const k = clamp((t % 2.4) / 1.4); return { x: lerp(i.hx, i.hx > CX + 10 ? CX + 52 : CX - 52, k), y: lerp(i.hy, 96, k) }; }
  down(p: Pt) { let b = 52; this.items.forEach((k, i) => { const d = Math.hypot(k.x - p.x, k.y + 10 - p.y); if (k.left > 0 && d < b) { b = d; this.grab = i; } }); const f = this.free; if (f?.max && this.grab >= 0 && Object.keys(this.n).length >= f.max) { this.grab = -1; this.note = 1.8; this.tip = 'flavorMax'; this.h.sfx('wrong'); return; } if (f && this.grab >= 0 && this.total >= 7) { this.grab = -1; this.note = 1.8; this.tip = 'bowlFull'; this.h.sfx('wrong'); return; } if (this.grab >= 0) { this.auto = -1; this.h.sfx('pickup'); } }
  up() { if (this.free && this.grab >= 0 && this.p && this.p.y > 300) this.auto = this.grab; this.grab = -1; }
  private get total() { return Object.values(this.n).reduce((a, b) => a + b, 0); }
  finish() { this.free?.out({ ...this.n }); this.end(1 - this.spilt * 0.5); }
  private flow(k: Item, dt: number) {
    const b = k as Bowl, [x, y] = lipOf(b), c = k.id === 'egg' ? '#fff0c0' : toneOf(k.id);
    const before = k.left; k.left = Math.max(0, k.left - dt / 1.35);
    if (k.kind === 'liquid') { k.jet.emit(x, y, k.dir * 46, 6 + 6 * Math.min(1, k.left * 3), c, (before - k.left) * (this.free ? 2900 : 3700)); this.snd('glug', 0.34, 1.25 - k.left * 0.35); }
    else if (k.kind === 'powder') { for (let q = 0; q < 5; q++) this.fall.push({ x: x + rnd(-5, 5), y: y + rnd(-2, 7), vx: k.dir * rnd(18, 58), vy: rnd(10, 60), c, r: rnd(1.6, 3.4), a: (this.free ? (this.free.need ? 2500 : 1500) : 3300) * (before - k.left) / 5, rot: 0, hop: 0 }); this.snd('powder', 0.26, rnd(0.9, 1.1)); }
    else if (Math.ceil(before * 3 - 0.001) > Math.ceil(k.left * 3 - 0.001)) { this.fall.push({ x, y, vx: k.dir * rnd(30, 62), vy: 20, c, r: 15, a: 0, id: k.id, rot: k.tilt * k.dir, hop: 0 }); this.h.sfx('fold', { pitch: rnd(1.1, 1.3) }); }
    if (k.left <= 0 && this.free) { const m = (this.n[k.id] = (this.n[k.id] ?? 0) + 1), need = this.free.need?.[k.id]; this.free.on?.(k.id, m); if (need && m > need) { this.note = 2; this.tip = 'tooMuch'; } }
    if (k.left <= 0) { this.h.sfx('correct', { pitch: 0.95 + this.items.filter((q) => !q.left).length * 0.07 }); if (this.items[this.grab] === k) this.grab = -1; if (this.items[this.auto] === k) this.auto = -1; }
  }
  update(dt: number) {
    this.items.forEach((k, i) => {
      const auto = i === this.auto, held = i === this.grab && !!this.p;
      let lean = 0, home = !held && !auto;
      if (held || auto) {
        const side = k.x < CX ? 1 : -1; if (k.tilt < 0.12) k.dir = side;
        const tx = auto ? CX - k.dir * 54 : this.p!.x; let ty = auto ? 98 : this.p!.y - 8;
        // over the big bowl it hovers above the rim instead of dipping through it
        if (Math.abs(tx - CX) < 150 && ty < 236) ty = Math.min(ty, 108);
        k.x += (tx - k.x) * Math.min(1, dt * (auto ? 6 : 20)); k.y += (Math.min(ty, 334) - k.y) * Math.min(1, dt * (auto ? 7 : 20));
        const mouth = k.x + k.dir * k.r * 0.9; if (k.y < 122 && Math.abs(mouth - CX) < 96) lean = leanFor(k.left) + 0.05; if (k.left <= 0) { lean = 0; home = true; }
      }
      if (home) { k.x += (k.hx - k.x) * Math.min(1, dt * 9); k.y += (k.hy - k.y) * Math.min(1, dt * 9); }
      k.tilt += clamp(lean - k.tilt, -dt * 5, dt * 2.9);
      // back on the counter it is filled again for the next portion
      if (this.free?.need && k.left <= 0 && home && k.y > 326 && k.tilt < 0.05 && !k.jet.busy) k.left = 1;
      if (lean && k.left > 0 && k.tilt >= leanFor(k.left) - 0.06) this.flow(k, dt); else k.jet.stop();
      k.jet.step(dt, (x, y) => (Math.abs(x - CX) < 116 ? Math.max(this.pile.top(x), y > RIM + 6 ? 0 : RIM - 4) : 304), (x, q, y) => { if (Math.abs(x - CX) < 116) { this.pile.liquid(x, k.jet.color, q, mixc); if (Math.random() < 0.3) this.bits.splash(x, y, lite(k.jet.color, 0.25), 1, 46); } else this.miss(x, k.jet.color, q / 3700); });
    });
    this.fall = this.fall.filter((f) => {
      f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += dt * f.vx * 0.09;
      const inside = Math.abs(f.x - CX) < 114; if (inside && f.y > RIM) f.x = clamp(f.x, CX - 108, CX + 108);
      const floor = inside ? this.pile.top(f.x) - (f.id ? 11 : 0) : 304; if (f.y < floor) return true;
      if (!inside) { this.miss(f.x, f.c, f.id ? 0.2 : 0.004); return false; }
      if (!f.id) { this.pile.powder(f.x, f.c, f.a); if (Math.random() < 0.04) this.bits.puff(f.x, floor, lite(f.c, 0.4), 1); return false; }
      // a piece bounces once, then settles
      if (f.hop < 1 && !this.pile.vol) { f.hop++; f.y = floor; f.vy = -f.vy * 0.34; f.vx *= 0.5; this.h.sfx(f.id === 'butter' ? 'softLand' : 'knock', { pitch: rnd(0.9, 1.1) }); return true; }
      this.chunks.push({ id: f.id, x: f.x, y: floor, rot: f.rot, sq: 1 }); if (this.pile.vol) { this.h.sfx('plop', { pitch: rnd(0.85, 1.1) }); this.bits.splash(f.x, floor, lite(this.pile.tone, 0.3), 6); this.pile.wave.hit((f.x - CX + 122) / 244, 130); } return false;
    });
    this.pile.step(dt);
    this.chunks.forEach((c, i) => { c.sq *= Math.exp(-dt * 9); const rest = this.pile.top(c.x) - 9 - (i % 2) * 3; c.y += (rest - c.y) * Math.min(1, dt * 7); for (const o of this.chunks) if (o !== c && Math.abs(o.x - c.x) < 22) c.x = clamp(c.x + Math.sign(c.x - o.x || i - 1.5) * dt * 26, CX - 84, CX + 84); });
    this.bits.step(dt);
    if (this.free) {
      const f = this.free, need = Object.entries(f.need ?? {}), quiet = !this.fall.length && !this.items.some((k) => k.jet.busy || (k.left > 0 && k.left < 1)); this.note -= dt;
      this.canFinish = quiet && need.every(([k]) => this.n[k]); const got = need.reduce((a, [k, v]) => a + Math.min(1, (this.n[k] ?? 0) / v), 0); this.progress = (f.need ? got / need.length : this.total / (f.max ?? 2)) * 0.99;
      if (this.note <= 0) this.tip = f.need ? (got >= need.length ? 'measured' : 'measure') : this.total ? 'flavorMore' : 'pickFlavor'; return;
    }
    this.progress = this.items.reduce((a, k) => a + 1 - k.left, 0) / this.items.length;
    if (this.progress >= 1 && !this.fall.length && !this.items.some((k) => k.jet.busy)) { if ((this.wait += dt) > 0.55) this.end(1 - this.spilt * 0.5); }
  }
  private miss(x: number, c: string, s: number) { this.spilt += s; this.tip = 'spill'; const w = this.wet.find((q) => Math.abs(q.x - x) < 30); if (w) w.s = Math.min(1, w.s + s * 4); else this.wet.push({ x, s: 0.1, c }); }
  assist() { const f = this.free; if (f) { if (this.auto < 0) this.auto = f.need ? this.items.findIndex((k) => k.left >= 1 && (this.n[k.id] ?? 0) < (f.need![k.id] ?? 0)) : this.total ? -1 : this.items.findIndex((k) => k.id === f.help); return; } if (this.auto < 0) this.auto = this.items.findIndex((k) => k.left > 0); }
  private bit(g: G, id: string, x: number, y: number, s: number, a: number) { if (id === 'egg') { ell(g, x, y, s * 0.44, s * 0.4, ball(g, x, y, s * 0.5, s * 0.5, '#ffbf3f'), '#d98a1f', 2); ell(g, x - s * 0.14, y - s * 0.16, s * 0.1, s * 0.07, 'rgba(255,255,255,.9)', null); } else this.sprite(g, 'ing:' + id, x, y, s, a); }
  private small(g: G, k: Item) {
    const c = toneOf(k.id); if (k.y > 300) shadow(g, k.x, k.y + k.r + 2, k.r, 6, 0.24);
    g.globalAlpha = k.left > 0 || k.tilt > 0.05 ? 1 : 0.4;
    tipBowl(g, k, c, k.kind, { piece: (x, y, a) => this.bit(g, k.id, x, y, k.r * 0.86, a), label: () => { const f = clamp(1 - k.tilt * 1.6); if (f > 0 && k.kind !== 'pieces') this.sprite(g, 'ing:' + k.id, 0, k.r * 0.6, k.r * 0.72, 0, f); } });
    g.globalAlpha = 1;
    if (k === this.items[this.grab] || k === this.items[this.auto]) paw(g, k.x - k.dir * k.r * Math.cos(k.tilt) * 0.95, k.y + k.r * 0.4 - k.r * Math.sin(k.tilt) * 0.95, 0.95, k.tilt * k.dir * 0.6);
  }
  draw(g: G) {
    sideView(g, 296); shadow(g, CX, 304, 130, 16, 0.3); this.wet.forEach((w) => puddle(g, w.x, 306, w.s, w.c));
    // a glass bowl, so everything that lands inside can be seen
    const bowl = () => { g.beginPath(); g.moveTo(CX - 126, RIM); g.bezierCurveTo(CX - 122, 266, CX - 66, 300, CX, 300); g.bezierCurveTo(CX + 66, 300, CX + 122, 266, CX + 126, RIM); };
    ell(g, CX, RIM, 126, 20, 'rgba(255,255,255,.65)', INK, 2.5);
    this.items.forEach((k) => { if (k.jet.busy) k.jet.draw(g); });
    bowl(); g.fillStyle = 'rgba(236,244,255,.55)'; g.fill();
    g.save(); bowl(); g.closePath(); g.clip(); const wet = this.pile.vol > 0; if (wet) this.chunks.forEach((c) => this.lump(g, c)); this.pile.draw(g); if (!wet) this.chunks.forEach((c) => this.lump(g, c)); else { g.globalAlpha = 0.75; this.chunks.forEach((c) => this.lump(g, c)); g.globalAlpha = 1; } g.restore();
    bowl(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); g.beginPath(); g.ellipse(CX, RIM, 126, 20, 0, 0, Math.PI); g.strokeStyle = 'rgba(107,74,90,.45)'; g.lineWidth = 1.6; g.stroke();
    g.beginPath(); g.moveTo(CX - 108, 192); g.quadraticCurveTo(CX - 98, 252, CX - 58, 278); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 7; g.lineCap = 'round'; g.stroke();
    this.fall.forEach((f) => { if (f.id) this.bit(g, f.id, f.x, f.y, 34, f.rot); else { g.fillStyle = f.c; g.beginPath(); g.arc(f.x, f.y, f.r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(160,120,120,.25)'; g.lineWidth = 0.7; g.stroke(); } });
    const hot = Math.max(this.grab, this.auto); this.items.forEach((k, i) => { if (i !== hot) this.small(g, k); }); if (hot >= 0) this.small(g, this.items[hot]);
    this.items.forEach((k) => { if (k.left > 0 && Math.abs(k.y - k.hy) < 8) { text(g, this.h.words['ing:' + k.id] ?? k.id, k.x, this.items.length > 6 ? k.y + 32 : 390, this.items.length > 6 ? 10 : 11.5); const need = this.free?.need?.[k.id], n = this.n[k.id] ?? 0; if (need) { rr(g, k.x + k.r - 24, k.y - 21, 30, 17, 8, n === need ? '#5fc48a' : n > need ? '#ffb84d' : '#fff', INK, 1.6); text(g, `${n}/${need}`, k.x + k.r - 9, k.y - 12, 11, n >= need ? '#fff' : INK, false); } } });
    this.bits.draw(g);
  }
  private lump(g: G, c: { id: string; x: number; y: number; rot: number; sq: number }) { g.save(); g.translate(c.x, c.y); g.scale(1 + c.sq * 0.18, 1 - c.sq * 0.2); this.bit(g, c.id, 0, 0, 34, c.rot); g.restore(); }
}

/* ───────── crack: knock the egg on the rim, then pull the shell apart ───────── */
export class Crack extends Scene {
  private n: number; private left: number;
  private egg = { x: 270, y: 110 }; private hits = 0; private open = 0; private pull = 0; private cool = 0; private wait = 0;
  private yolks: { x: number; y: number; s: number }[] = []; private drop: { y: number; vy: number } | null = null;
  private bitsIn: { x: number; y: number }[] = []; private base: string; private grab = false; private sep: boolean; private squash = 0;
  /** separating: the yolk rides in one half-shell while the white drips away */
  private side = 1; private pass = 0; private ride = 1; private whites = 0;
  constructor(h: Host, o: { n: number; base?: string; sep?: boolean }) { super(h); this.n = this.left = o.n; this.base = o.base ?? '#f7efe2'; this.sep = !!o.sep; }
  guide(t: number) { if (this.hits < 2) { const k = Math.abs(Math.sin(t * 2.6)); return { x: 262, y: lerp(70, 168, k) }; } return { x: 180 + Math.sin(t * (this.sep ? 3.4 : 2)) * 70, y: 130 }; }
  down(p: Pt) { this.grab = true; if (this.hits >= 2) this.pull = p.x; }
  up() { this.grab = false; }
  private hit(v: number) {
    if (this.cool > 0 || this.hits >= 2 || this.wait > 0) return;
    this.cool = 0.28; this.hits++; this.squash = 1; this.h.sfx('eggTap', { pitch: this.hits === 1 ? 1.12 : 0.95 }); this.bits.splash(this.egg.x, 176, '#fff8ec', 5, 60);
    if (v > 1500) { this.score -= 0.1 / this.n; this.bitsIn.push({ x: rnd(120, 230), y: rnd(236, 268) }); this.tip = 'shell'; }
    if (this.hits >= 2) this.pull = this.p?.x ?? CX;
  }
  update(dt: number) {
    this.cool -= dt; this.squash *= 0.86; this.bits.step(dt);
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { if (this.left <= 0) { this.end(this.score); return; } this.hits = 0; this.open = 0; this.egg = { x: 330, y: 60 }; } }
    else if (this.hits < 2) {
      if (this.grab && this.p) {
        const y = Math.min(this.p.y, 170), vy = (y - this.egg.y) / dt;
        if (y > 148 && this.egg.y <= 150 && vy > 130) this.hit(vy);
        this.egg.x += (clamp(this.p.x, 60, 300) - this.egg.x) * 0.5; this.egg.y = y;
      } else { this.egg.x += (262 - this.egg.x) * 0.12; this.egg.y += (92 - this.egg.y) * 0.12; }
    } else {
      this.egg.x += (CX - this.egg.x) * 0.2; this.egg.y += (112 - this.egg.y) * 0.2;
      if (this.grab && this.p) this.open = Math.max(this.open, clamp(Math.abs(this.p.x - this.pull) / 74));
      if (this.sep) {
        if (this.open > 0.55) {
          this.open = Math.min(1, this.open + dt * 2); this.tip = 'passYolk';
          if (this.grab && this.p && Math.sign(this.p.x - CX) === -this.side && Math.abs(this.p.x - CX) > 26) this.toss();
          this.ride += (this.side - this.ride) * Math.min(1, dt * 11);
          if (this.pass >= 4 && Math.abs(this.ride - this.side) < 0.1) { this.pass = 0; this.left--; this.wait = 0.5; this.h.sfx('plop'); this.bits.spark(318, 330, 7); this.progress = 1 - this.left / this.n; }
        }
      } else if (this.open > 0.55 && !this.drop) { this.drop = { y: 132, vy: 20 }; this.h.sfx('eggOpen'); }
      if (this.drop) { this.open = Math.min(1, this.open + dt * 2); this.drop.vy += 520 * dt; this.drop.y += this.drop.vy * dt; if (this.drop.y > 244) { const i = this.yolks.length; this.yolks.push({ x: CX + [-34, 30, 0, -58, 56, 4][i % 6], y: 246 + (i % 3) * 12, s: 1.5 }); this.drop = null; this.left--; this.wait = 0.55; this.h.sfx('plop', { pitch: 0.9 }); this.bits.splash(CX, 240, '#fff6d8', 7, 80); this.progress = 1 - this.left / this.n; } }
    }
    this.yolks.forEach((y) => { y.s += (1 - y.s) * 0.14; });
  }
  private toss() { this.side = -this.side; this.pass++; this.whites = Math.min(1, this.whites + 0.25 / this.n); this.h.sfx('plop', { pitch: 1.1 + this.pass * 0.08 }); this.bits.splash(CX, 236, '#fffdf4', 4, 50); this.progress = (this.n - this.left + this.pass / 5) / this.n; }
  assist() { if (this.sep && this.hits >= 2 && this.wait <= 0) { if (this.open > 0.9) { if (this.pass < 4) this.toss(); } else this.open = 1; return; } if (this.hits < 2) { this.cool = 0; this.egg.x = 262; this.hit(300); } else this.open = 1; }
  private half(g: G, x: number, y: number, s: number, tilt: number) {
    g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, 1); g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(-34, -44, -42, 4, -34, 20); g.bezierCurveTo(-24, 40, -8, 38, 0, 38); g.lineTo(-6, 24); g.lineTo(5, 12); g.lineTo(-7, 0); g.lineTo(5, -14); g.lineTo(-5, -28); g.closePath();
    g.fillStyle = ball(g, -20, -10, 40, 50, '#fbe6cf'); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); g.beginPath(); g.moveTo(0, -46); g.lineTo(-5, -28); g.lineTo(5, -14); g.lineTo(-7, 0); g.lineTo(5, 12); g.lineTo(-6, 24); g.lineTo(0, 38); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); g.restore();
  }
  draw(g: G) {
    counterTop(g); bowlBack(g, CX, 262, 112); ell(g, CX, 262, 110, 110, ball(g, CX, 262, 190, 190, this.base), null);
    if (this.yolks.length || this.whites) { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = (this.sep ? 30 + this.whites * 62 : 58 + this.yolks.length * 7) + Math.sin(a * 5 + this.t) * 4; g.lineTo(CX + Math.cos(a) * r, 254 + Math.sin(a) * r * 0.86); } g.fillStyle = 'rgba(255,246,214,.75)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.stroke(); }
    this.yolks.forEach((y) => { ell(g, y.x, y.y, 21 * y.s, 21 / y.s, ball(g, y.x, y.y, 23, 23, '#ffbf3f'), '#d98a1f', 2); ell(g, y.x - 7, y.y - 8, 5, 3.4, 'rgba(255,255,255,.9)', null); });
    this.bitsIn.forEach((b) => { g.fillStyle = '#fbe6cf'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x + 11, b.y + 3); g.lineTo(b.x + 4, b.y + 10); g.closePath(); g.fill(); g.stroke(); });
    bowlGloss(g, CX, 262, 110);
    if (this.drop) { const y = this.drop.y; g.fillStyle = 'rgba(255,246,214,.7)'; g.beginPath(); g.moveTo(CX - 10, 126); g.quadraticCurveTo(CX - 22, y - 10, CX - 22, y); g.arc(CX, y, 22, Math.PI, 0, true); g.quadraticCurveTo(CX + 22, y - 10, CX + 10, 126); g.fill(); ell(g, CX, y, 19, 22, ball(g, CX, y, 22, 24, '#ffbf3f'), '#d98a1f', 2); }
    if (this.wait <= 0 && this.left > 0) {
      const { x, y } = this.egg;
      if (this.hits < 2) {
        g.save(); g.translate(x, y); g.scale(1 + this.squash * 0.12, 1 - this.squash * 0.12); shadow(g, 8, 48, 40, 14, 0.18); g.beginPath(); g.moveTo(0, -48); g.bezierCurveTo(36, -46, 44, 4, 35, 20); g.bezierCurveTo(24, 42, -24, 42, -35, 20); g.bezierCurveTo(-44, 4, -36, -46, 0, -48); g.fillStyle = ball(g, 0, 0, 42, 50, '#fbe6cf'); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); ell(g, -14, -18, 6, 10, 'rgba(255,255,255,.75)', null);
        if (this.hits) { g.beginPath(); g.moveTo(-26, 16); g.lineTo(-14, 6); g.lineTo(-6, 18); g.lineTo(6, 4); g.lineTo(14, 17); g.lineTo(28, 8); g.moveTo(-6, 18); g.lineTo(-2, 30); g.strokeStyle = INK; g.lineWidth = 2.2; g.stroke(); } g.restore();
      } else {
        const d = 4 + this.open * 62;
        if (this.sep && this.open > 0.5) {
          const yx = x + this.ride * 60, yy = y - 26 - (1 - this.ride * this.ride) * 34;
          if (Math.abs(this.ride) < 0.9) { g.fillStyle = 'rgba(255,253,244,.8)'; g.beginPath(); g.moveTo(yx - 12, yy + 8); g.quadraticCurveTo(CX - 7, 190, CX - 9, 244); g.lineTo(CX + 9, 244); g.quadraticCurveTo(CX + 7, 190, yx + 12, yy + 8); g.fill(); }
          ell(g, yx, yy, 20, 18, ball(g, yx, yy, 24, 22, '#ffbf3f'), '#d98a1f', 2); ell(g, yx - 6, yy - 6, 5, 3.4, 'rgba(255,255,255,.9)', null);
        }
        const lean = this.sep ? -0.62 + this.ride * 0.3 : 0.95, lean2 = this.sep ? 0.62 + this.ride * 0.3 : -0.95; this.half(g, x - d, y, 1, this.open * lean); this.half(g, x + d, y, -1, this.open * lean2); paw(g, x - d - 30, y + 4, 0.95, -0.9); paw(g, x + d + 30, y + 4, 0.95, 0.9);
      }
    }
    this.bits.draw(g); text(g, `${this.n - this.left}/${this.n}`, this.sep ? 34 : 330, 372, 20); if (this.sep) { const n = this.n - this.left; shadow(g, 320, 338, 34, 12, 0.25); ell(g, 318, 324, 34, 26, '#fff'); ell(g, 318, 324, 28, 20, '#ffeef4', null); for (let i = 0; i < n; i++) ell(g, 309 + i * 18, 324 + (i % 2) * 3, 11, 10, ball(g, 309 + i * 18, 324, 13, 12, '#ffbf3f'), '#d98a1f', 1.6); }
  }
}

/* ───────── mix: a real swirling batter ───────── */
export interface MixOpt { from: string[]; to?: string; tool?: Tool; gentle?: boolean; thick?: number; lumps?: string; pan?: boolean; chunks?: string }
export class Mix extends Scene {
  private f: Fluid; private o: MixOpt; private u0 = 1; private sm = { x: 0, y: 0, vx: 0, vy: 0 }; private on = false; private work = 0; private need: number; private speed = 0; private mess = 0; private to: string;
  private lump: { x: number; y: number; r: number }[] = []; private chunk: { x: number; y: number; r: number }[] = []; private check = 0;
  constructor(h: Host, o: MixOpt) {
    super(h); this.o = o; const [a, ...rest] = o.from; this.f = new Fluid(a);
    // the ingredients still lie next to each other, just as they were tipped in
    rest.forEach((c, i) => { const n = Math.max(3, 6 - rest.length); for (let k = 0; k < n; k++) { const an = (k / n + i * 0.21) * TAU + i, r = 0.2 + ((k * 7 + i * 3) % 5) * 0.12; this.f.blob(Math.cos(an) * r, Math.sin(an) * r, 0.34, c, 1, 0.6); } });
    this.to = o.to ?? hex(this.f.mean()); this.u0 = Math.max(6, this.f.uneven());
    this.need = (o.gentle ? 6 : 8.5) * (h.upgrades.includes('mixer') ? 0.75 : 1);
    if (o.lumps) for (let i = 0; i < 22; i++) { const an = i * 2.4, r = Math.sqrt(i / 22) * 0.78; this.lump.push({ x: Math.cos(an) * r, y: Math.sin(an) * r, r: rnd(4, 9) }); }
    if (o.chunks) for (let i = 0; i < 9; i++) { const an = i * 2.4, r = Math.sqrt(i / 9) * 0.66; this.chunk.push({ x: Math.cos(an) * r, y: Math.sin(an) * r, r: rnd(0, 6) }); }
  }
  guide(t: number) { return { x: CX + Math.cos(t * 3) * 62, y: 200 + Math.sin(t * 3) * 62 }; }
  private R = 138; private sway = { x: 0, y: 0 };
  down(p: Pt) { this.on = true; this.sm = { x: (p.x - CX) / this.R, y: (p.y - 200) / this.R, vx: 0, vy: 0 }; }
  up() { this.on = false; }
  update(dt: number) {
    const s = this.sm; let sp = 0;
    if (this.on && this.p) {
      let x = (this.p.x - CX) / this.R, y = (this.p.y - 200) / this.R; const m = Math.hypot(x, y); if (m > 0.84) { x *= 0.84 / m; y *= 0.84 / m; }
      const vx = (x - s.x) / dt, vy = (y - s.y) / dt; s.vx += (vx - s.vx) * 0.5; s.vy += (vy - s.vy) * 0.5; s.x = x; s.y = y; sp = Math.hypot(s.vx, s.vy);
      const cap = 7, k = sp > cap ? cap / sp : 1; if (sp > 0.05) this.f.stir(x, y, s.vx * k, s.vy * k, this.o.tool === 'spatula' ? 0.42 : 0.34, (this.o.thick ?? 0.5) * 0.9);
      if (sp > 0.6) { this.work += Math.min(sp, 6) * dt / 3.1; this.snd((this.o.thick ?? 0.5) > 0.45 ? (this.o.tool ?? 'whisk') === 'whisk' && (this.o.thick ?? 0.5) < 0.7 ? 'whisk' : 'stir' : 'stirThin', clamp(0.75 / sp, 0.16, 0.5), 0.9 + this.progress * 0.2); }
      const lim = this.o.gentle ? 6.2 : 11.5;
      if (sp > lim) { this.mess += dt; this.tip = this.o.gentle ? 'gentle' : 'tooFast'; if (Math.random() < 0.2) this.bits.splash(CX + x * this.R, 200 + y * this.R, this.to, 3); this.snd('splat', 0.5, rnd(0.9, 1.15)); } else if (sp > 0.6) this.tip = this.o.gentle ? 'nice' : sp > 2 ? 'nice' : 'slow';
    }
    this.speed += (sp - this.speed) * 0.2;
    const thick = this.o.thick ?? 0.5; this.f.step(Math.min(dt, 0.033), 1.2 + thick * 4, 2.6 - thick * 1.7, this.speed > 0.6 ? 0.1 + this.work / this.need * 0.55 : 0);
    if (this.o.to && this.speed > 0.6) this.f.tint(rgb(this.to), dt * 0.28 * clamp(this.work / this.need * 1.6));
    for (const l of [...this.lump, ...this.chunk]) { const [u, v] = this.f.flow(l.x, l.y); l.x += u * dt; l.y += v * dt; const m = Math.hypot(l.x, l.y); if (m > 0.86) { l.x *= 0.86 / m; l.y *= 0.86 / m; } }
    if (this.speed > 0.8) this.lump.forEach((l) => { l.r -= dt * 0.95 * (8.5 / this.need); }); this.lump = this.lump.filter((l) => l.r > 0.7);
    this.bits.step(dt);
    if ((this.check += dt) > 0.15) { this.check = 0; const even = 1 - clamp((this.f.uneven() - 3) / (this.u0 - 3)); const lum = this.o.lumps ? 1 - this.lump.length / 22 : 1; this.progress = Math.max(this.progress, clamp(Math.min(this.work / this.need, 0.35 + even * 0.68, 0.45 + lum * 0.55))); }
    if (this.progress >= 0.995 || this.work > this.need * 1.8) this.end(1 - this.mess * (this.o.gentle ? 0.16 : 0.1));
  }
  assist() { this.score = Math.min(this.score, 0.9); const a = this.work * 2.2; for (let i = 0; i < 10; i++) { const k = a + i * 0.3; this.f.stir(Math.cos(k) * 0.5, Math.sin(k) * 0.5, -Math.sin(k) * 4, Math.cos(k) * 4, 0.36, 0.4); this.f.step(0.03, 2, 1.5, 1.2); } this.work += this.need / 8; this.lump.splice(0, 4); this.speed = 2; this.snd('stir', 0); }
  draw(g: G) {
    counterTop(g); const R = this.R; g.save(); this.sway.x += (clamp(this.on ? this.sm.vx * 0.9 : 0, -5, 5) - this.sway.x) * 0.18; this.sway.y += (clamp(this.on ? this.sm.vy * 0.9 : 0, -5, 5) - this.sway.y) * 0.18; g.translate(this.sway.x, this.sway.y);
    if (this.o.pan) { rr(g, CX + 120, 176, 130, 44, 20, vgrad(g, 176, 220, '#8c7a8c', '#5f4f62')); shadow(g, CX + 6, 214, R * 1.2, R * 1.2, 0.28); ell(g, CX, 200, R * 1.1, R * 1.1, ball(g, CX, 200, R * 1.7, R * 1.7, '#8c7a8c')); ell(g, CX, 200, R * 1.02, R * 1.02, '#5f4f62', null); } else bowlBack(g, CX, 200, R);
    this.f.draw(g, CX, 200, R);
    this.lump.forEach((l) => { const x = CX + l.x * R, y = 200 + l.y * R; ell(g, x, y, l.r, l.r * 0.85, ball(g, x, y, l.r * 1.4, l.r * 1.4, this.o.lumps!), 'rgba(107,74,90,.28)', 1.2); });
    this.chunk.forEach((l) => this.sprite(g, 'ing:' + this.o.chunks, CX + l.x * R, 200 + l.y * R, 32, l.r));
    bowlGloss(g, CX, 200, R);
    const s = this.sm; const T = this.o.tool ?? 'whisk';
    if (this.on) { const m = this.f.at(s.x, s.y); tool(g, T, CX + s.x * R, 200 + s.y * R, wrist(s.x * R, s.y * R, s.vx), hex([m[0] + 10, m[1] + 10, m[2] + 10])); } else tool(g, T, CX + 46, 200 + 34, 0.1, hex(this.f.at(0.3, 0.25)));
    this.bits.draw(g); g.restore();
    // speed dial
    const lim = this.o.gentle ? 6.2 : 11.5; const k = clamp(this.speed / (lim * 1.25)); rr(g, 60, 372, 240, 12, 6, '#fff', INK, 2); rr(g, 62, 374, 236 * 0.8, 8, 4, '#c5efd2', null); rr(g, 62 + 236 * 0.8, 374, 236 * 0.2, 8, 4, '#ffc0c0', null); ell(g, 62 + 236 * k, 378, 8, 8, k > 0.8 ? '#ff8f8f' : '#8fdcb8', INK, 2);
  }
}

/* ───────── whip: from liquid to stiff peaks (and not beyond) ───────── */
export class Whip extends Scene {
  private f: Fluid; private stiff = 0; private sm = { x: 0.3, y: 0.2, vx: 0, vy: 0 }; private on = false; private c: string; private lift = 0; private said = false;
  constructor(h: Host, o: { color: string; from?: string }) { super(h); this.c = o.color; this.f = new Fluid(o.from ?? mixc(o.color, '#fff6e0', 0.3)); this.finishLabel = 'peaks'; }
  guide(t: number) { return { x: CX + Math.cos(t * 6) * 58, y: 190 + Math.sin(t * 6) * 58 }; }
  down(p: Pt) { this.on = true; this.lift = 0; this.sm = { x: (p.x - CX) / 138, y: (p.y - 190) / 138, vx: 0, vy: 0 }; }
  up() { this.on = false; }
  update(dt: number) {
    const s = this.sm; let sp = 0;
    if (this.on && this.p) {
      let x = (this.p.x - CX) / 138, y = (this.p.y - 190) / 138; const m = Math.hypot(x, y); if (m > 0.82) { x *= 0.82 / m; y *= 0.82 / m; }
      s.vx += ((x - s.x) / dt - s.vx) * 0.5; s.vy += ((y - s.y) / dt - s.vy) * 0.5; s.x = x; s.y = y; sp = Math.hypot(s.vx, s.vy); const k = sp > 7 ? 7 / sp : 1;
      this.f.stir(x, y, s.vx * k, s.vy * k, 0.32, 0.25 + this.stiff * 1.1);
      if (sp > 1) { this.stiff += Math.min(sp, 8) * dt * 0.0165 * (this.h.upgrades.includes('mixer') ? 1.3 : 1); this.snd(this.stiff > 0.55 ? 'whiskThick' : 'whisk', clamp(0.8 / sp, 0.13, 0.4), 1.15 - this.stiff * 0.2); if (this.stiff < 0.35 && Math.random() < 0.1) this.bits.splash(CX + x * 138, 190 + y * 138, this.c, 2, 50); }
    } else if (this.stiff > 0.4) this.lift = Math.min(1, this.lift + dt * 3);
    const v = this.stiff; this.f.step(Math.min(dt, 0.033), 1 + v * 11, Math.max(0.06, 3.4 - v * 4), 0.2);
    const grain = clamp((v - 1.06) * 3); this.f.tint(rgb(grain > 0 ? mixc(this.c, '#f3dfa0', grain) : this.c), dt * 0.7);
    if (grain > 0.1 && this.on) for (let i = 0; i < 3; i++) this.f.blob(rnd(-0.8, 0.8), rnd(-0.8, 0.8), 0.06, dark(this.c, 0.12), 0.5, rnd(-0.5, 0.5));
    this.progress = clamp(v / 0.92); this.canFinish = v > 0.62; this.tip = v < 0.35 ? 'liquid' : v < 0.72 ? 'soft' : v < 1.02 ? 'stiff' : 'over';
    if (v > 0.8 && !this.said) { this.said = true; this.h.sfx('sparkle'); this.bits.spark(CX, 170, 10); }
    this.bits.step(dt); if (v > 1.3) this.end(0.45);
  }
  finish() { const v = this.stiff; this.end(v < 0.78 ? 0.55 + (v - 0.62) * 2 : v < 1.03 ? 1 : 1 - (v - 1.03) * 2.4); }
  assist() { if (this.stiff > 0.84) { this.finish(); return; } for (let i = 0; i < 8; i++) { const k = this.stiff * 30 + i * 0.5; this.f.stir(Math.cos(k) * 0.5, Math.sin(k) * 0.5, -Math.sin(k) * 5, Math.cos(k) * 5, 0.33, 0.5 + this.stiff); this.f.step(0.03, 4, 1, 0.4); } this.stiff += 0.12; this.h.sfx(this.stiff > 0.55 ? 'whiskThick' : 'whisk'); }
  draw(g: G) {
    counterTop(g, '#f3dcc4'); bowlBack(g, CX, 190, 138, '#dfe6f2'); this.f.draw(g, CX, 190, 138, 138, 1.15); bowlGloss(g, CX, 190, 138);
    const s = this.sm, x = CX + s.x * 138, y = 190 + s.y * 138;
    if (!this.on && this.lift > 0) { // the peak test: lift the whisk and see if it stands
      const hgt = 16 + clamp(this.stiff) * 26, flop = (1 - clamp(this.stiff / 0.85)) * 22; g.beginPath(); g.moveTo(x - 24, y + 12); g.quadraticCurveTo(x - 7, y + 4, x + flop, y - hgt); g.quadraticCurveTo(x + 9 + flop * 0.4, y + 2, x + 24, y + 12); g.quadraticCurveTo(x, y + 24, x - 24, y + 12); g.fillStyle = ball(g, x - 6, y, 24, 30, this.c); g.fill(); g.strokeStyle = 'rgba(107,74,90,.45)'; g.lineWidth = 2; g.stroke(); tool(g, 'whisk', x, y - hgt - 16 * this.lift, 0, this.c);
    } else tool(g, 'whisk', x, y, wrist(s.x * 138, s.y * 138, s.vx), this.stiff > 0.3 ? this.c : '');
    this.bits.draw(g);
    rr(g, 50, 356, 260, 18, 9, '#fff', INK, 2); const z = (v: number) => 52 + clamp(v / 1.3) * 256; g.fillStyle = '#d8ecff'; g.fillRect(z(0) + 4, 359, z(0.62) - z(0) - 4, 12); g.fillStyle = '#ffe9a8'; g.fillRect(z(0.62), 359, z(0.78) - z(0.62), 12); g.fillStyle = '#a9e8c0'; g.fillRect(z(0.78), 359, z(1.03) - z(0.78), 12); g.fillStyle = '#ffc0c0'; g.fillRect(z(1.03), 359, z(1.3) - z(1.03) - 4, 12); ell(g, z(this.stiff), 365, 10, 10, '#ff9fbd', INK, 2.5);
  }
}

/* ───────── knead: a soft dough you press and fold ───────── */
export class Knead extends Scene {
  private n = 30; private r: number[]; private v: number[]; private c: string; private work = 0; private need: number; private fold = 0; private dir = 0; private dents: { x: number; y: number; a: number }[] = []; private from: { x: number; y: number } | null = null;
  constructor(h: Host, o: { color: string; need?: number }) { super(h); this.c = o.color; this.need = o.need ?? 9; this.r = Array(this.n).fill(1); this.v = Array(this.n).fill(0); }
  guide(t: number) { const k = (t % 1.3) / 1.3; return { x: CX, y: lerp(150, 262, Math.min(1, k * 1.5)) }; }
  down(p: Pt) { this.from = { x: p.x, y: p.y }; this.dents.push({ x: p.x, y: p.y, a: 1 }); this.squish(p.x, p.y, 0.35); this.h.sfx('press', { pitch: rnd(0.9, 1.1) }); }
  up() { if (this.from && this.p) { const d = Math.hypot(this.p.x - this.from.x, this.p.y - this.from.y); if (d > 60) { this.work += 1; this.fold = 1; this.dir = Math.atan2(this.p.y - this.from.y, this.p.x - this.from.x); this.h.sfx('slap', { pitch: rnd(0.9, 1.1) }); this.bits.puff(this.p.x, this.p.y, '#fffaf0', 4); } } this.from = null; }
  private squish(x: number, y: number, k: number) { const a = Math.atan2(y - 205, x - CX); for (let i = 0; i < this.n; i++) { const d = Math.cos(i / this.n * TAU - a); this.v[i] += (d > 0 ? -d * 1.8 : 0.2) * k + (Math.abs(d) < 0.4 ? 1.2 * k : 0); } this.work += k * 0.7; }
  move(p: Pt) {
    if (!this.from) return; const d = Math.hypot(p.vx, p.vy) / 1000; if (d < 0.02) return;
    const a = Math.atan2(p.vy, p.vx); for (let i = 0; i < this.n; i++) { const c = Math.cos(i / this.n * TAU - a); this.v[i] += (c * 1.7 - 0.25) * Math.min(d, 1.2) * 0.5; }
    this.work += Math.min(d, 1) * 0.035; const l = this.dents[this.dents.length - 1]; if (!l || Math.hypot(l.x - p.x, l.y - p.y) > 20) this.dents.push({ x: p.x, y: p.y, a: 1 }); this.snd('press', 0.3, rnd(1, 1.2));
  }
  update(dt: number) {
    for (let i = 0; i < this.n; i++) { const nb = (this.r[(i + 1) % this.n] + this.r[(i + this.n - 1) % this.n]) / 2; this.v[i] += ((1 - this.r[i]) * 26 + (nb - this.r[i]) * 60) * dt; this.v[i] *= Math.exp(-dt * 5); this.r[i] = clamp(this.r[i] + this.v[i] * dt, 0.62, 1.42); }
    this.dents.forEach((d) => { d.a -= dt * 0.9; }); this.dents = this.dents.filter((d) => d.a > 0).slice(-14); this.fold = Math.max(0, this.fold - dt * 1.7); this.bits.step(dt); this.progress = clamp(this.work / this.need); if (this.progress >= 1) this.end(1);
  }
  assist() { this.squish(CX + rnd(-40, 40), 170, 0.9); this.work += 0.9; this.h.sfx('press', { pitch: rnd(0.9, 1.1) }); }
  draw(g: G) {
    counterTop(g); g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 110 + (i * 37) % 62; g.beginPath(); g.arc(CX + Math.cos(a) * r, 205 + Math.sin(a) * r * 0.9, 2 + (i % 4), 0, TAU); g.fill(); }
    const R = 104, pts = this.r.map((r, i) => ({ x: CX + Math.cos(i / this.n * TAU) * R * r, y: 205 + Math.sin(i / this.n * TAU) * R * r * 0.88 })); shadow(g, CX + 5, 226, R * 1.28, R * 1.08, 0.3);
    const path = () => { g.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % this.n]; const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2; if (!i) g.moveTo(mx, my); else g.quadraticCurveTo(p.x, p.y, mx, my); }); g.closePath(); }; path(); g.fillStyle = ball(g, CX, 200, R * 1.3, R * 1.2, this.c); g.fill();
    g.save(); path(); g.clip(); const rough = 1 - this.progress;
    g.globalAlpha = rough * 0.8; for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i / 34) * 96; ell(g, CX + Math.cos(a) * r, 205 + Math.sin(a) * r * 0.88, 5 + (i * 5) % 8, 4 + (i * 3) % 5, i % 2 ? dark(this.c, 0.14) : lite(this.c, 0.55), null); } g.globalAlpha = 1;
    this.dents.forEach((d) => { const k = g.createRadialGradient(d.x - 3, d.y - 4, 2, d.x, d.y, 32); k.addColorStop(0, `rgba(150,90,70,${0.34 * d.a})`); k.addColorStop(0.7, `rgba(150,90,70,${0.12 * d.a})`); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.beginPath(); g.arc(d.x, d.y, 32, 0, TAU); g.fill(); g.strokeStyle = `rgba(255,255,255,${0.6 * d.a})`; g.lineWidth = 3; g.beginPath(); g.arc(d.x, d.y, 27, 0.3, 1.7); g.stroke(); });
    if (this.fold > 0) { g.save(); g.translate(CX, 205); g.rotate(this.dir); const x = lerp(100, -60, this.fold); g.beginPath(); g.ellipse(x - 90, 0, 90, 120, 0, -1.5, 1.5); g.strokeStyle = dark(this.c, 0.3); g.lineWidth = 4; g.stroke(); g.restore(); } g.restore();
    path(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); ell(g, CX - 38, 160, 24, 12, `rgba(255,255,255,${0.25 + this.progress * 0.5})`, null);
    if (this.from && this.p) { paw(g, this.p.x - 17, this.p.y + 2, 1.35, -0.25); paw(g, this.p.x + 17, this.p.y + 2, 1.35, 0.25); } this.bits.draw(g);
  }
}

/* ───────── roll: the rolling pin widens and thins the dough ───────── */
export class Roll extends Scene {
  private w = 62; private hh = 62; private pin = 205; private c: string; private rot = 0; private on = false; private even = 0;
  constructor(h: Host, o: { color: string }) { super(h); this.c = o.color; }
  guide(t: number) { return { x: CX, y: 205 + Math.sin(t * 3) * 78 }; }
  down(p: Pt) { this.on = Math.abs(p.y - this.pin) < 90; if (this.on) this.pin = p.y; } up() { this.on = false; }
  private go(y: number) { const d = y - this.pin; this.rot += d * 0.05; const inside = Math.abs(y - 205) < this.hh + 12; if (inside) { this.w = Math.min(140, this.w + Math.abs(d) * 0.05); this.hh = Math.min(116, this.hh + Math.abs(d) * 0.039); this.even += d; if (Math.abs(d) > 2) this.snd('rollpin', 0.22, rnd(0.93, 1.07)); } this.pin = clamp(y, 70, 340); }
  move(p: Pt) { if (this.on) this.go(p.y); }
  update(dt: number) { this.bits.step(dt); this.progress = clamp((this.w - 62) / 78 * 0.5 + (this.hh - 62) / 54 * 0.5); if (this.progress >= 0.995) this.end(1); }
  assist() { this.go(this.pin > 205 ? 130 : 280); this.w += 5; this.hh += 3; }
  draw(g: G) {
    counterTop(g); g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 83) % W, 40 + (i * 57) % 330, 2 + i % 3, 0, TAU); g.fill(); }
    g.setLineDash([8, 7]); ell(g, CX, 205, 140, 116, undefined, '#ff8fb1', 3); g.setLineDash([]); const th = 16 * (1 - this.progress) + 4; shadow(g, CX + 3, 205 + th, this.w * 1.12, this.hh * 1.12, 0.3); ell(g, CX, 205 + th, this.w, this.hh, dark(this.c, 0.2)); ell(g, CX, 205, this.w, this.hh, ball(g, CX, 205, this.w * 1.5, this.hh * 1.5, this.c));
    const y = this.pin; shadow(g, CX, y + 20, 150, 20, 0.34); for (const s of [-1, 1]) rr(g, CX + s * 146 - 26, y - 9, 52, 18, 9, vgrad(g, y - 9, y + 9, '#ffc2d6', '#e87a9f')); rr(g, CX - 124, y - 22, 248, 44, 14, vgrad(g, y - 22, y + 22, '#fbe0b8', '#eabb80', '#c98f55')); g.save(); g.beginPath(); g.rect(CX - 122, y - 20, 244, 40); g.clip(); g.strokeStyle = 'rgba(150,90,50,.35)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const k = ((this.rot + i / 6 * TAU) % TAU + TAU) % TAU; if (k < Math.PI) { const yy = y - Math.cos(k) * 21; g.beginPath(); g.moveTo(CX - 118 + i * 12, yy); g.lineTo(CX + 60 + i * 9, yy); g.stroke(); } } g.restore(); for (const s of [-1, 1]) paw(g, CX + s * 146, y, 1.2, s * 0.2); this.bits.draw(g);
  }
}

/* ───────── stamp: press the cutter without overlapping ───────── */
export class Stamp extends Scene {
  private c: string; private n: number; private shape: string; private cuts: { x: number; y: number; k: number }[] = []; private cur = { x: CX, y: 90 }; private press = 0; private r: number; private bad = 0;
  constructor(h: Host, o: { color: string; n: number; shape: 'round' | 'ring' | 'heart' }) { super(h); this.c = o.color; this.n = o.n; this.shape = o.shape; this.r = o.n > 4 ? 32 : 42; }
  guide(t: number) { const i = this.cuts.length; return { x: CX + [-60, 60, -60, 60, 0, 0][i % 6], y: 150 + [0, 0, 100, 100, 50, 50][i % 6] + (Math.sin(t * 4) > 0 ? 0 : -14) }; }
  private cut(x: number, y: number) {
    if (this.press > 0 || this.done) return; const R = this.r; const inside = ((x - CX) / (150 - R)) ** 2 + ((y - 200) / (138 - R)) ** 2 <= 1.02; const hit = this.cuts.some((q) => Math.hypot(q.x - x, q.y - y) < R * 1.9);
    if (!inside || hit) { this.h.sfx('wrong'); this.tip = hit ? 'overlap' : 'outside'; this.bad++; return; } this.tip = 'nice'; this.cuts.push({ x, y, k: 1 }); this.press = 0.25; this.h.sfx('cutter', { pitch: rnd(0.94, 1.06) }); this.bits.puff(x, y, '#fffaf0', 5); this.progress = this.cuts.length / this.n;
  }
  down(p: Pt) { this.cur = { x: p.x, y: p.y }; } move(p: Pt) { this.cur = { x: p.x, y: p.y }; } up() { this.cut(this.cur.x, this.cur.y); }
  update(dt: number) { this.press -= dt; this.cuts.forEach((q) => { q.k *= 0.88; }); this.bits.step(dt); if (this.progress >= 1 && this.press < 0) this.end(1 - this.bad * 0.06); }
  assist() { this.press = 0; for (let i = 0; i < 200; i++) { const x = rnd(60, 300), y = rnd(90, 310), R = this.r; if (((x - CX) / (150 - R)) ** 2 + ((y - 200) / (138 - R)) ** 2 <= 1 && !this.cuts.some((q) => Math.hypot(q.x - x, q.y - y) < R * 1.92)) { this.cur = { x, y }; this.cut(x, y); return; } } this.cuts = this.cuts.slice(0, -1); }
  private path(g: G, x: number, y: number, r: number) { g.beginPath(); if (this.shape === 'heart') { g.moveTo(x, y + r * 0.95); g.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.8, y - r * 1.25, x, y - r * 0.45); g.bezierCurveTo(x + r * 0.8, y - r * 1.25, x + r * 1.7, y - r * 0.1, x, y + r * 0.95); } else { g.arc(x, y, r, 0, TAU); if (this.shape === 'ring') { g.moveTo(x + r * 0.32, y); g.arc(x, y, r * 0.32, 0, TAU, true); } } }
  draw(g: G) {
    counterTop(g); shadow(g, CX + 3, 208, 164, 150, 0.28); ell(g, CX, 205, 150, 138, dark(this.c, 0.2)); ell(g, CX, 200, 150, 138, ball(g, CX, 200, 230, 210, this.c));
    this.cuts.forEach((q) => { this.path(g, q.x, q.y, this.r + 2.5); g.fillStyle = 'rgba(150,90,60,.35)'; g.fill('evenodd'); this.path(g, q.x, q.y - q.k * 8, this.r - 1); g.fillStyle = ball(g, q.x, q.y, this.r * 1.5, this.r * 1.5, lite(this.c, 0.22)); g.fill('evenodd'); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); });
    const { x, y } = this.cur, d = this.press > 0 ? 0 : 9; g.globalAlpha = 0.25; this.path(g, x + 4, y + 6, this.r); g.strokeStyle = '#5a2f2a'; g.lineWidth = 6; g.stroke(); g.globalAlpha = 1; this.path(g, x, y - d, this.r); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#dfe6f2'; g.lineWidth = 4.5; g.stroke(); this.bits.draw(g); text(g, `${this.cuts.length}/${this.n}`, 326, 372, 20);
  }
}

/* ───────── slice: swipe the knife along the marks ───────── */
export type SliceWhat = 'strawberry' | 'lemon' | 'banana' | 'mushroom' | 'log' | 'cake' | 'peach';
/** squashy things give way slowly; the rest snaps under the knife */
const SOFT_CUT = new Set<SliceWhat>(['cake', 'log', 'banana', 'peach']);
export class Slice extends Scene {
  private what: SliceWhat; private cuts: number[] = []; private marks: number[]; private sh: HTMLCanvasElement; private c: string; private c2: string; private prev: Pt | null = null; private knife = { x: 330, y: 90, a: 0 }; private gap: number[]; private err = 0; private armed = true;
  constructor(h: Host, o: { what: SliceWhat; n: number; color?: string; inner?: string }) {
    super(h); this.what = o.what; this.c = o.color ?? '#ffd9a0'; this.c2 = o.inner ?? '#fffaf0'; this.marks = Array.from({ length: o.n }, (_, i) => 60 + (i + 1) / (o.n + 1) * 240); this.gap = Array(o.n + 1).fill(0);
    this.sh = document.createElement('canvas'); this.sh.width = 720; this.sh.height = 400; const g = this.sh.getContext('2d')!; g.scale(2, 2); this.paint(g);
  }
  guide(t: number) { const m = this.marks.find((k) => !this.cuts.includes(k)) ?? CX; const k = (t % 1.2) / 1.2; return { x: m, y: lerp(90, 310, k) }; }
  private paint(g: G) {
    const y = 100; const w = this.what;
    if (w === 'strawberry') { g.beginPath(); g.moveTo(46, y); g.bezierCurveTo(46, 14, 150, 16, 318, y); g.bezierCurveTo(150, 184, 46, 186, 46, y); g.fillStyle = ball(g, 150, 80, 170, 100, '#ff5f7d'); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ffe28a'; for (let i = 0; i < 40; i++) { const X = 74 + (i * 47) % 200, Y = 50 + (i * 31) % 100, lim = 60 * (1 - ((X - 90) / 240) ** 2); if (Math.abs(Y - y) < lim) { g.beginPath(); g.ellipse(X, Y, 3.6, 2.2, 0, 0, TAU); g.fill(); } } g.fillStyle = '#7fcf8c'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(44, y + (i - 2) * 16, 20, 8, (i - 2) * 0.35, 0, TAU); g.fill(); g.stroke(); } }
    else if (w === 'banana') { g.beginPath(); g.moveTo(34, 70); g.quadraticCurveTo(180, 170, 326, 62); g.quadraticCurveTo(336, 96, 300, 128); g.quadraticCurveTo(180, 212, 56, 126); g.quadraticCurveTo(30, 104, 34, 70); g.fillStyle = vgrad(g, 60, 190, '#fff6cf', '#ffe48a', '#f0c451'); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
    else if (w === 'lemon' || w === 'peach') { const c = w === 'lemon' ? '#ffdf4f' : '#ffb58f'; g.beginPath(); g.moveTo(28, y); g.quadraticCurveTo(52, y - 14, 74, 56); g.bezierCurveTo(120, 10, 240, 10, 288, 56); g.quadraticCurveTo(306, 86, 332, y); g.quadraticCurveTo(306, 114, 288, 144); g.bezierCurveTo(240, 190, 120, 190, 74, 144); g.quadraticCurveTo(52, 114, 28, y); g.fillStyle = ball(g, 170, 84, 170, 100, c); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.fillStyle = dark(c, 0.12); for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(80 + (i * 53) % 200, 50 + (i * 37) % 100, 1.8, 0, TAU); g.fill(); } }
    else if (w === 'mushroom') { rr(g, 180, 72, 130, 56, 26, vgrad(g, 72, 128, '#fffaf2', '#f0dccb')); g.beginPath(); g.moveTo(196, 22); g.bezierCurveTo(70, 14, 40, 70, 44, y); g.bezierCurveTo(40, 130, 70, 186, 196, 178); g.quadraticCurveTo(222, y, 196, 22); g.fillStyle = ball(g, 120, 80, 120, 100, '#f0b7a4'); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); for (const [X, Y, r] of [[92, 72, 13], [140, 112, 17], [84, 130, 10], [150, 54, 10]]) ell(g, X, Y, r, r, '#fff6ee', null); }
    else if (w === 'cake') { rr(g, 40, 44, 280, 116, 12, '#fff'); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? this.c2 : this.c; g.fillRect(42, 58 + i * 20, 276, 20); } rr(g, 38, 36, 284, 26, 10, vgrad(g, 36, 62, lite(this.c2, 0.4), this.c2)); rr(g, 40, 44, 280, 116, 12); }
    else { rr(g, 38, 40, 284, 120, 58, vgrad(g, 40, 160, lite(this.c, 0.4), this.c, dark(this.c, 0.2))); g.strokeStyle = dark(this.c, 0.25); g.lineWidth = 3; g.beginPath(); g.moveTo(64, 74); g.lineTo(300, 74); g.stroke(); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(80, 56, 180, 6); }
  }
  private cut(x: number) { const left = this.marks.filter((m) => !this.cuts.includes(m)); if (!left.length) return; const m = left.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)); const e = Math.abs(m - x); if (e > 40) { this.tip = 'onLine'; return; } this.err += Math.max(0, e - 6) / 34; this.tip = e < 9 ? 'exact' : 'nice'; const i = this.marks.indexOf(m); this.marks[i] = lerp(m, x, 0.7); this.cuts.push(this.marks[i]); this.h.sfx(SOFT_CUT.has(this.what) ? 'sliceSoft' : 'slice', { pitch: rnd(0.93, 1.08) }); this.bits.splash(x, 205, this.what === 'strawberry' ? '#ff8fa8' : this.c, 6, 60); this.progress = this.cuts.length / this.marks.length; }
  down(p: Pt) { this.prev = p; this.armed = true; } up() { this.prev = null; }
  move(p: Pt) { this.knife.x = p.x; this.knife.y = p.y; if (!this.prev) return; if (this.armed && this.prev.y < 205 && p.y >= 205) { this.cut(p.x); this.armed = false; } if (p.y < 150) this.armed = true; this.prev = { ...p }; }
  update(dt: number) { this.bits.step(dt); let k = 0; for (let i = 0; i <= this.marks.length; i++) { const cutsLeft = this.marks.slice(0, i).filter((m) => this.cuts.includes(m)).length; k = (cutsLeft - this.cuts.length / 2) * 9; this.gap[i] += (k - this.gap[i]) * 0.18; } if (!this.p) { this.knife.x += (322 - this.knife.x) * 0.08; this.knife.y += (110 - this.knife.y) * 0.08; } if (this.progress >= 1 && Math.abs(this.gap[0] - (-this.cuts.length / 2) * 9) < 0.6) this.end(1 - this.err / this.marks.length * 0.7); }
  assist() { const m = this.marks.find((k) => !this.cuts.includes(k)); if (m !== undefined) this.cut(m + 7); }
  draw(g: G) {
    counterTop(g, '#fbe3ea'); shadow(g, CX, 262, 182, 100, 0.22); rr(g, 14, 104, 332, 200, 24, vgrad(g, 104, 304, '#f8dcb2', '#e8bb82')); g.strokeStyle = 'rgba(160,95,60,.2)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(26, 128 + i * 30); g.bezierCurveTo(120, 120 + i * 31, 240, 140 + i * 29, 334, 128 + i * 30); g.stroke(); } ell(g, 322, 128, 8, 8, '#fbe3ea');
    const xs = [0, ...this.marks, 360]; const off = this.gap; shadow(g, CX, 262, 150, 26, 0.25);
    for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1]; g.drawImage(this.sh, a * 2, 0, (b - a) * 2, 400, a + off[i], 105, b - a, 200); if (i && this.cuts.includes(this.marks[i - 1])) { const X = a + off[i]; g.save(); g.globalAlpha = 0.85; g.beginPath(); g.ellipse(X + 1.5, 205, 4.5, this.what === 'mushroom' && a > 200 ? 24 : 50, 0, 0, TAU); g.fillStyle = this.what === 'strawberry' ? '#ffd3da' : this.what === 'lemon' ? '#fff6c0' : this.c2; g.fill(); g.strokeStyle = 'rgba(107,74,90,.5)'; g.lineWidth = 1.4; g.stroke(); g.restore(); } }
    this.marks.forEach((m) => { if (this.cuts.includes(m)) return; const i = this.marks.indexOf(m); g.setLineDash([7, 6]); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(m + off[i], 116); g.lineTo(m + off[i], 296); g.stroke(); g.strokeStyle = '#ff7fa5'; g.lineWidth = 2.5; g.stroke(); g.setLineDash([]); });
    g.save(); g.translate(this.knife.x, this.knife.y); g.rotate(this.p ? lerp(0.42, 0.02, clamp((this.knife.y - 90) / 190)) : 0.3); g.globalAlpha = 0.2; rr(g, 6, -96, 24, 120, 8, '#5a2f2a', null); g.globalAlpha = 1; g.beginPath(); g.moveTo(-3, -98); g.lineTo(22, -98); g.lineTo(22, -8); g.quadraticCurveTo(18, 20, -3, 24); g.closePath(); g.fillStyle = hgrad2(g); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); rr(g, -4, -170, 26, 76, 10, vgrad(g, -170, -94, '#ffb3c8', '#ff8fb1')); paw(g, 9, -126, 1.15); g.restore(); this.bits.draw(g); void H;
  }
}
const hgrad2 = (g: G) => { const k = g.createLinearGradient(-3, 0, 22, 0); k.addColorStop(0, '#ffffff'); k.addColorStop(0.35, '#dfe6f2'); k.addColorStop(1, '#b9c3d6'); return k; };
