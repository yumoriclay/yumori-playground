/** Drinks: pouring with a moving surface, espresso, milk foam, latte art, ice, shaker. */
import { Fluid } from './fluid';
import { Jet, leanFor, lipOf, paw, puddle, tipBowl, tipJug, type Bowl } from './pour';
import { Scene, type Host, type Pt } from './scene';
import { CX, INK, TAU, W, ball, clamp, counterTop, dark, ell, lerp, lite, mixc, rnd, rr, shadow, sideView, steam, stream, text, topArea, vgrad, CY, dishTop, type G } from './draw';

export type Vessel = 'glass' | 'mug' | 'tin' | 'ramekin' | 'cases' | 'shells' | 'teacup' | 'bowl';
interface Cup { x: number; top: number; bot: number; w: number; w2: number }
const CUPS: Record<Vessel, Cup[]> = {
  glass: [{ x: CX, top: 150, bot: 336, w: 58, w2: 45 }], mug: [{ x: CX, top: 206, bot: 336, w: 72, w2: 62 }], teacup: [{ x: CX, top: 232, bot: 336, w: 82, w2: 46 }], bowl: [{ x: CX, top: 236, bot: 336, w: 100, w2: 52 }],
  tin: [{ x: CX, top: 236, bot: 336, w: 104, w2: 102 }], ramekin: [{ x: 98, top: 264, bot: 336, w: 58, w2: 50 }, { x: 262, top: 264, bot: 336, w: 58, w2: 50 }],
  cases: [0, 1, 2].map((i) => ({ x: 76 + i * 104, top: 272, bot: 336, w: 42, w2: 31 })), shells: [0, 1, 2].map((i) => ({ x: 76 + i * 104, top: 292, bot: 334, w: 44, w2: 24 })),
};
export interface Layer { c: string; to: number; id?: string; turns?: string }

/** Fill: hold to tip the jug; the liquid falls, splashes and rocks. */
export class Fill extends Scene {
  private v: Vessel; private cups: Cup[]; private layers: Layer[]; private li = 0; private lv: number[]; private made: { c: string; to: number }[][]; private tilt = 0; private jx = CX; private on = false; private surf: Float32Array[]; private sv: Float32Array[]; private idle = 0; private spilt = 0; private ice: number; private errs: number[] = []; private cream: string | null; private pearls: boolean; private cur = 0; private jet = new Jet(); private batter: boolean; private lipY: number; private auto = 0; private wet = 0; private left = 1; private started: boolean; private wetX = 0; private jy = -60;
  constructor(h: Host, o: { vessel: Vessel; layers: Layer[]; ice?: number; foam?: string; pearls?: boolean; start?: { c: string; to: number } }) {
    super(h); this.v = o.vessel; this.cups = CUPS[o.vessel]; this.layers = o.layers; this.lv = this.cups.map(() => o.start?.to ?? 0); this.made = this.cups.map(() => (o.start ? [{ ...o.start }] : [])); this.surf = this.cups.map(() => new Float32Array(25)); this.sv = this.cups.map(() => new Float32Array(25)); this.ice = o.ice ?? 0; this.cream = o.foam ?? null; this.pearls = !!o.pearls; this.started = !!o.start; this.jx = this.cups[0].x;
    // batter comes in its mixing bowl, drinks in a jug; both are held close above the rim
    this.batter = ['tin', 'cases', 'shells', 'ramekin'].includes(o.vessel); this.lipY = this.cups[0].top - (this.batter ? 74 : 46);
  }
  guide(t: number) { return { x: this.cups[this.cur].x - 46, y: this.lipY + ((t % 1.6) < 1.1 ? 8 : -4) }; }
  down(p: Pt) { this.on = true; this.auto = 0; this.pick(p.x + 46); } move(p: Pt) { this.pick(p.x + 46); } up() { this.on = false; }
  private tx = -1;
  /** milk leaves the jug white; it only turns brown once it meets the coffee */
  private get out() { const L = this.layers[this.li]; return !this.started ? L.c : L.id === 'milk' ? '#fffaf4' : L.id === 'water' ? '#cdeafc' : L.c; }
  private pick(x: number) { this.tx = clamp(x, 60, 320); }
  /** where the liquid leaves: the spout of the jug, or the lip of the bowl */
  private lip(): [number, number] { return this.batter ? lipOf(this.bowl()) : [this.jx - 7, this.jy + this.lipY]; }
  private bowl(): Bowl { const R = 58, lean = this.tilt * (leanFor(this.left) + 0.06); const b: Bowl = { x: 0, y: 0, r: R, tilt: lean, dir: 1, left: this.left }; const [x, y] = lipOf(b); b.x = this.jx - 7 - x; b.y = this.jy + this.lipY - y; return b; }
  private fillUp(i: number, dq: number, x: number) {
    const L = this.layers[this.li]; const list = this.made[i]; this.lv[i] += dq; let q = list.find((k) => k.c === L.c); if (!q) { q = { c: L.c, to: 0 }; list.push(q); } q.to += dq;
    if (L.turns) list.forEach((k) => { k.c = k === q ? k.c : mixc(k.c, L.turns!, clamp(dq * 5)); }); const m = clamp(Math.round((x - this.cups[i].x) / this.cups[i].w * 11) + 12, 1, 23); this.sv[i][m] += dq * (this.batter ? 5200 : 9000); if (Math.random() < (this.batter ? 0.05 : 0.3)) this.bits.splash(x, this.level(i), lite(L.c, 0.2), 1, 34);
  }
  private level(i: number) { const c = this.cups[i]; return lerp(c.bot - 3, c.top + 2, clamp(this.lv[i])); }
  update(dt: number) {
    const L = this.layers[this.li]; this.auto = Math.max(0, this.auto - dt); if (this.auto && this.lv[this.cur] >= L.to - 0.09) this.auto = 0;
    if (this.tx < 0) this.tx = this.jx; const far = Math.abs(this.tx - this.jx); this.jx += (this.tx - this.jx) * Math.min(1, dt * 16); this.jy += (0 - this.jy) * Math.min(1, dt * 6);
    // it leans first; only then does anything come out
    const on = (this.on || this.auto > 0) && far < 26 && !this.done; this.tilt = clamp(this.tilt + clamp((on ? 1 : 0) - this.tilt, -dt * 5, dt * 2.1)); const flow = clamp((this.tilt - 0.72) / 0.28);
    if (flow > 0 && on) { const [x, y] = this.lip(); this.jet.emit(x, y, 38, (this.batter ? 8 : 6.5) + flow * (this.batter ? 7 : 6), this.out, flow * dt * (this.cups.length > 1 ? 0.42 : 0.26)); this.left = Math.max(0.12, this.left - flow * dt * (this.cups.length > 1 ? 0.12 : 0.2)); this.snd('pour', 0.42, 0.9 + (this.lv[0] ?? 0) * 0.4); this.idle = 0; } else { this.jet.stop(); if (!this.on && !this.jet.busy) this.idle += dt; }
    this.jet.step(dt, (x) => { const i = this.cups.findIndex((c) => Math.abs(x - c.x) < c.w); return i < 0 ? 334 : this.level(i); }, (x, q) => { const i = this.cups.findIndex((c) => Math.abs(x - c.x) < c.w); if (i >= 0 && this.lv[i] < 1.02) this.fillUp(i, q, x); else if (i >= 0) { this.spilt += q; this.bits.splash(this.cups[i].x + (Math.random() < 0.5 ? -1 : 1) * this.cups[i].w, this.cups[i].top, L.c, 1, 40); } else { this.spilt += q; this.wet = Math.min(1, this.wet + q * 2); this.wetX = x; this.tip = 'spill'; } });
    this.surf.forEach((s, k) => { const v = this.sv[k]; for (let i = 0; i < 25; i++) { const l = s[Math.max(0, i - 1)], r = s[Math.min(24, i + 1)]; v[i] += ((l + r - 2 * s[i]) * 190 - s[i] * 26) * dt; v[i] *= Math.exp(-dt * 2.1); } for (let i = 0; i < 25; i++) s[i] = clamp(s[i] + v[i] * dt, -13, 13); });
    this.bits.step(dt); const done = this.lv.map((l) => l >= L.to - 0.055); this.cur = Math.max(0, done.findIndex((d) => !d)); const prev = this.li ? this.layers[this.li - 1].to : 0; this.progress = clamp((this.li + clamp(Math.min(...this.lv.map((l) => (l - prev) / Math.max(0.05, L.to - prev))))) / this.layers.length);
    if (flow > 0) { const i = this.cups.findIndex((c) => Math.abs(this.jx - c.x) < c.w); if (i >= 0) this.tip = this.lv[i] > L.to + 0.07 ? 'tooFull' : this.lv[i] > L.to - 0.09 ? 'stopNow' : 'pouring'; }
    if (done.every(Boolean) && this.idle > 0.35 && !this.done) { this.lv.forEach((l) => this.errs.push(Math.max(0, Math.abs(l - L.to) - 0.075))); this.h.sfx('correct', { pitch: 1 + this.li * 0.1 }); this.li++; this.idle = 0; if (this.li < this.layers.length) { this.left = 1; this.jy = -150; } if (this.li >= this.layers.length) { this.li = this.layers.length - 1; this.end(1 - this.errs.reduce((a, b) => a + b, 0) / this.errs.length * 3.4 - this.spilt * 0.35); } }
  }
  assist() { const L = this.layers[this.li]; const i = this.lv.findIndex((l) => l < L.to - 0.055); if (i >= 0) { this.tx = this.cups[i].x; this.auto = 1.1; } }
  private shape(g: G, c: Cup) { g.beginPath(); const round = this.v === 'teacup' || this.v === 'bowl' || this.v === 'shells'; g.moveTo(c.x - c.w, c.top); if (round) g.bezierCurveTo(c.x - c.w, c.bot - 22, c.x - c.w2, c.bot, c.x - c.w2 * 0.6, c.bot); else { g.lineTo(c.x - c.w2, c.bot - 8); g.quadraticCurveTo(c.x - c.w2, c.bot, c.x - c.w2 + 9, c.bot); } if (round) { g.lineTo(c.x + c.w2 * 0.6, c.bot); g.bezierCurveTo(c.x + c.w2, c.bot, c.x + c.w, c.bot - 22, c.x + c.w, c.top); } else { g.lineTo(c.x + c.w2 - 9, c.bot); g.quadraticCurveTo(c.x + c.w2, c.bot, c.x + c.w2, c.bot - 8); g.lineTo(c.x + c.w, c.top); } }
  draw(g: G) {
    sideView(g, 322); const L = this.layers[this.li]; if (this.jet.busy) this.jet.draw(g);
    this.cups.forEach((c, i) => {
      shadow(g, c.x + 4, c.bot + 6, c.w * 1.25, 12, 0.32); const solid = this.v === 'mug' || this.v === 'teacup'; if (solid) { g.strokeStyle = INK; g.lineWidth = 17; g.beginPath(); g.arc(c.x + c.w + 6, (c.top + c.bot) / 2 - 6, 23, -1.5, 1.6); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 12; g.stroke(); }
      this.shape(g, c); g.fillStyle = solid ? '#fffaf6' : this.v === 'cases' ? '#ffd9e6' : this.v === 'ramekin' ? '#fff4ee' : 'rgba(235,245,255,.55)'; g.fill(); g.save(); this.shape(g, c); g.closePath(); g.clip();
      const y = this.level(i); if (this.lv[i] > 0.004) {
        const list = this.made[i].filter((k) => k.to > 0.002); const k = g.createLinearGradient(0, c.bot, 0, y); const tot = list.reduce((a, b) => a + b.to, 0); let at = 0; list.forEach((q, n) => { const a = at / tot, b = (at + q.to) / tot, pad = Math.min(0.07, (b - a) / 3); k.addColorStop(clamp(a + (n ? pad : 0)), q.c); k.addColorStop(clamp(b - (n < list.length - 1 ? pad : 0)), q.c); at += q.to; });
        const s = this.surf[i]; g.beginPath(); g.moveTo(c.x - c.w - 4, c.bot + 4); for (let q = 0; q < 25; q++) g.lineTo(c.x - c.w + q / 24 * c.w * 2, y + s[q]); g.lineTo(c.x + c.w + 4, c.bot + 4); g.closePath(); g.fillStyle = k; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); for (let q = 0; q < 25; q++) g.lineTo(c.x - c.w + q / 24 * c.w * 2, y + s[q] + 2); g.stroke();
        if (this.li && list.length > 1) { g.globalAlpha = 0.35; for (let q = 0; q < 6; q++) { const yy = lerp(c.bot, y, list[0].to / tot) + Math.sin(this.t * 0.9 + q * 2) * 9 + 6; ell(g, c.x - c.w * 0.7 + q * c.w * 0.28, yy, 15, 8 + Math.sin(this.t + q) * 4, list[list.length - 1].c, null); } g.globalAlpha = 1; } if (this.cream && this.li === this.layers.length - 1) { g.fillStyle = this.cream; for (let q = 0; q < 9; q++) { g.beginPath(); g.arc(c.x - c.w + q * c.w / 4, y + s[Math.min(24, q * 3)] + 3, 9, 0, TAU); g.fill(); } }
      }
      if (this.pearls) for (let q = 0; q < 22; q++) { const X = c.x - c.w2 + 12 + (q % 6) * (c.w2 * 2 - 22) / 5 + (Math.floor(q / 6) % 2) * 5, Y = c.bot - 11 - Math.floor(q / 6) * 14; ell(g, X, Y, 8, 8, ball(g, X, Y, 10, 10, '#4a3032'), 'rgba(40,20,25,.7)', 1.4); }
      for (let q = 0; q < this.ice; q++) { const fy = this.lv[i] > 0.12 ? Math.min(c.bot - 26 - (q >> 1) * 6, y + 14 + (q >> 1) * 33) : c.bot - 22 - (q >> 1) * 33; cube(g, c.x + (q % 2 ? 20 : -20) + Math.sin(this.t * 1.4 + q) * 2, fy, 15, q * 0.7 + Math.sin(this.t + q) * 0.06); } g.restore();
      this.shape(g, c); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); if (this.v === 'glass' || this.v === 'tin' || this.v === 'bowl') { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(c.x - c.w + 12, c.top + 18); g.lineTo(c.x - lerp(c.w, c.w2, 0.75) + 12, c.bot - 32); g.stroke(); } if (this.v === 'cases') { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.5; for (const q of [-0.6, -0.2, 0.2, 0.6]) { g.beginPath(); g.moveTo(c.x + q * c.w, c.top + 3); g.lineTo(c.x + q * c.w2, c.bot - 3); g.stroke(); } }
      const ty = lerp(c.bot - 3, c.top + 2, L.to); const hit = Math.abs(this.lv[i] - L.to) < 0.06; g.setLineDash([7, 5]); g.strokeStyle = hit ? '#3fb981' : '#ff6f98'; g.lineWidth = 3; g.beginPath(); g.moveTo(c.x - c.w - 9, ty); g.lineTo(c.x + c.w + 9, ty); g.stroke(); g.setLineDash([]); g.fillStyle = hit ? '#3fb981' : '#ff6f98'; g.beginPath(); g.moveTo(c.x + c.w + 8, ty); g.lineTo(c.x + c.w + 18, ty - 6); g.lineTo(c.x + c.w + 18, ty + 6); g.fill();
    });
    puddle(g, this.wetX, 334, this.wet, this.out);
    if (this.batter) { const b = this.bowl(); tipBowl(g, b, L.c, 'liquid'); paw(g, b.x - b.r * 0.98 * Math.cos(b.tilt), b.y + b.r * 0.4 - b.r * 0.98 * Math.sin(b.tilt), 1.1, b.tilt * 0.6); }
    else { tipJug(g, this.jx - 7, this.jy + this.lipY, this.tilt * (0.5 + (1 - this.left) * 0.75) - 0.12, this.left, this.out, clamp((this.tilt - 0.4) / 0.32)); }
    if (L.id) this.sprite(g, L.id.includes(':') ? L.id : 'ing:' + L.id, 324, 74, 42);
    this.bits.draw(g); if (this.layers.length > 1) text(g, `${this.li + 1}/${this.layers.length}`, 326, 30, 18);
  }
}
export function cube(g: G, x: number, y: number, r: number, a: number) { g.save(); g.translate(x, y); g.rotate(a); rr(g, -r, -r, r * 2, r * 2, r * 0.36, 'rgba(226,244,255,.72)', 'rgba(120,150,190,.75)', 1.8); rr(g, -r * 0.6, -r * 0.62, r * 0.7, r * 0.42, 3, 'rgba(255,255,255,.95)', null); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(r * 0.5, -r * 0.4); g.lineTo(r * 0.15, r * 0.55); g.stroke(); g.restore(); }

/* ───────── espresso: tamp the grounds, then pull the shot ───────── */
export class Espresso extends Scene {
  private phase: 'tamp' | 'lock' | 'pull' = 'tamp'; private press = 0; private held = 0; private on = false; private y0 = 0; private lock = 0; private lv = 0; private run = false; private q1 = 1;
  constructor(h: Host) { super(h); this.tip = 'tamp'; }
  guide(t: number) { return this.phase === 'tamp' ? { x: CX, y: lerp(120, 188, clamp((t % 2) / 1.1)) } : { x: CX, y: 60 + ((t % 1) < 0.5 ? 0 : 7) }; }
  down(p: Pt) { this.on = true; this.y0 = p.y; if (this.phase === 'pull') { if (!this.run) { this.run = true; this.h.sfx('start'); this.tip = 'pouring'; } else if (this.lv > 0.25) this.stop(); } } up() { this.on = false; }
  private stop() { const e = Math.abs(this.lv - 0.72); this.h.sfx('switch'); this.end(this.q1 * 0.4 + 0.6 * (e < 0.07 ? 1 : clamp(1 - (e - 0.07) * 2.6))); }
  update(dt: number) {
    this.bits.step(dt);
    if (this.phase === 'tamp') { const want = this.on && this.p ? clamp((this.p.y - this.y0) / 84) : 0; this.press += (want - this.press) * Math.min(1, dt * 9); if (this.press > 0.6 && this.press < 0.86) { this.held += dt; this.tip = 'holdPress'; } else { if (this.press >= 0.86) { this.q1 = Math.max(0.6, this.q1 - dt * 0.3); this.tip = 'softer'; } else this.tip = 'tamp'; } this.progress = clamp(this.held / 0.9) * 0.4; if (this.held > 0.9) { this.phase = 'lock'; this.h.sfx('snap'); this.bits.spark(CX, 230, 8); } }
    else if (this.phase === 'lock') { this.lock += dt * 1.4; if (this.lock >= 1) { this.phase = 'pull'; this.tip = 'pressButton'; } }
    else if (this.run) { this.lv += dt * 0.155; this.progress = 0.4 + clamp(this.lv / 0.72) * 0.6; this.snd('pour', 0.5, 0.8); this.tip = this.lv > 0.79 ? 'tooFull' : this.lv > 0.65 ? 'stopNow' : 'pouring'; if (this.lv > 1) this.stop(); }
  }
  assist() { if (this.phase === 'tamp') { this.press = 0.72; this.held += 0.35; } else if (this.phase === 'pull') { if (!this.run) this.run = true; else if (this.lv > 0.67) this.stop(); } }
  draw(g: G) {
    if (this.phase === 'tamp') {
      counterTop(g, '#f3dcc4'); shadow(g, CX + 4, 252, 118, 114, 0.3); rr(g, CX + 80, 214, 170, 38, 18, vgrad(g, 214, 252, '#8d6354', '#5e3d33')); ell(g, CX, 234, 104, 104, ball(g, CX, 234, 160, 160, '#dfe6f2')); ell(g, CX, 234, 88, 88, '#b9c3d6', null); const d = this.press * 0.1 + clamp(this.held) * 0.06; ell(g, CX, 234 + d * 24, 86 - d * 34, 86 - d * 34, ball(g, CX, 230, 130, 130, '#6f4636'), 'rgba(50,25,20,.5)', 2); for (let i = 0; i < 90; i++) { const a = i * 2.4, r = Math.sqrt(i / 90) * 78; g.fillStyle = i % 2 ? 'rgba(160,105,80,.6)' : 'rgba(60,32,26,.5)'; g.beginPath(); g.arc(CX + Math.cos(a) * r, 234 + Math.sin(a) * r, 2.6 * (1 - this.held * 0.6), 0, TAU); g.fill(); }
      const y = 96 + this.press * 100; shadow(g, CX, 236, 74, 70, 0.2 + this.press * 0.25); ell(g, CX, y + 46, 76, 40, vgrad(g, y + 6, y + 86, '#f4f7fc', '#aab4c8')); rr(g, CX - 17, y - 52, 34, 88, 14, vgrad(g, y - 52, y + 36, '#ffb3c8', '#e87a9f')); ell(g, CX, y - 54, 34, 18, ball(g, CX, y - 56, 40, 24, '#ff9fbd')); rr(g, 24, 100, 20, 200, 10, '#fff'); g.fillStyle = '#a9e8c0'; g.fillRect(27, 300 - 0.86 * 194, 14, 0.26 * 194); ell(g, 34, 300 - this.press * 194, 13, 9, '#ff9fbd'); this.bits.draw(g); return;
    }
    sideView(g, 344, '#f3e6ee'); rr(g, 48, 18, 264, 128, 24, vgrad(g, 18, 146, '#ffd3e2', '#ffabc6')); rr(g, 62, 30, 236, 8, 4, 'rgba(255,255,255,.7)', null); rr(g, 60, 140, 34, 204, 8, vgrad(g, 140, 344, '#ffc2d6', '#f093b3')); rr(g, 48, 330, 264, 20, 8, vgrad(g, 330, 350, '#eef1f7', '#b8c1d3')); ell(g, 254, 82, 27, 27, '#fff'); g.strokeStyle = '#ff7f9f'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(254, 82); const a = -2.4 + (this.run ? 3 + Math.sin(this.t * 12) * 0.08 : 0); g.lineTo(254 + Math.cos(a) * 19, 82 + Math.sin(a) * 19); g.stroke(); ell(g, CX, 82, 25, 25, ball(g, CX, 82, 34, 34, this.run ? '#8fe0b4' : '#fff3c9')); text(g, this.run ? '■' : '▶', CX + 1, 83, 18, INK, false);
    const k = clamp(this.lock); rr(g, CX - 46, 146, 92, 20, 5, vgrad(g, 146, 166, '#f4f7fc', '#a9b4c9')); g.save(); g.translate(0, (1 - k) * 60); rr(g, CX - 38, 165, 76, 18, 7, vgrad(g, 165, 183, '#dfe6f2', '#98a3ba')); rr(g, CX + 34, 167, 96, 15, 7, '#6b4538'); rr(g, CX - 17, 182, 34, 11, 4, '#b9c3d6'); g.restore();
    shadow(g, CX, 333, 74, 8, 0.3); const y = 326 - this.lv * 76; if (this.run && this.lv < 1.02) for (const s of [-10, 10]) stream(g, CX + s, 193, CX + s * 0.8, y, 3.4, '#7a4632', this.t + s); const cup = () => { g.beginPath(); g.moveTo(CX - 52, 244); g.lineTo(CX - 42, 322); g.quadraticCurveTo(CX - 40, 330, CX - 32, 330); g.lineTo(CX + 32, 330); g.quadraticCurveTo(CX + 40, 330, CX + 42, 322); g.lineTo(CX + 52, 244); }; cup(); g.fillStyle = 'rgba(240,248,255,.6)'; g.fill(); g.save(); cup(); g.closePath(); g.clip(); if (this.lv > 0) { g.fillStyle = vgrad(g, y, 330, '#7a4632', '#4a271c'); g.fillRect(CX - 60, y, 120, 100); g.fillStyle = vgrad(g, y - 2, y + 13, '#e9b877', '#b97a42'); g.fillRect(CX - 60, y, 120, 5 + this.lv * 9); g.fillStyle = 'rgba(255,235,200,.6)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(CX - 44 + i * 11, y + 3 + Math.sin(this.t * 4 + i) * 1.5, 2.2, 0, TAU); g.fill(); } } g.restore(); cup(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); const ty = 326 - 0.72 * 76; g.setLineDash([6, 5]); g.strokeStyle = Math.abs(this.lv - 0.72) < 0.07 ? '#3fb981' : '#ff6f98'; g.lineWidth = 3; g.beginPath(); g.moveTo(CX - 62, ty); g.lineTo(CX + 62, ty); g.stroke(); g.setLineDash([]); if (this.run) steam(g, CX, 236, this.t, 0.5); this.bits.draw(g);
  }
}

/* ───────── steam: keep the wand just under the surface ───────── */
export class SteamMilk extends Scene {
  private pos = 0.2; private want = 0.5; private foam = 0; private temp = 20; private ok = 0; private all = 0; private on = false; private grabDy = 0;
  guide(t: number) { return { x: 150, y: 250 + Math.sin(t * 2) * 24 }; }
  down(p: Pt) { this.on = true; this.grabDy = this.pos - (320 - p.y) / 130; } up() { this.on = false; } move(p: Pt) { if (this.on) this.pos = clamp((320 - p.y) / 130 + this.grabDy); }
  update(dt: number) { this.bits.step(dt); this.want = 0.5 + Math.sin(this.t * 0.75) * 0.2 + Math.sin(this.t * 1.7) * 0.08; if (!this.touched) return; const e = Math.abs(this.pos - this.want); this.all += dt; const good = e < 0.13; if (good) { this.ok += dt; this.foam = Math.min(1, this.foam + dt / 6.2); this.snd('rustle', 0.28, 1.5); } else if (this.pos > this.want) { this.snd('bubble', 0.35, 0.6); this.foam = Math.min(1, this.foam + dt / 16); } else { this.snd('pop', 0.4, 1.2); this.foam = Math.min(1, this.foam + dt / 14); if (Math.random() < 0.2) this.bits.splash(196, 250, '#ffffff', 2, 60); } this.temp = 20 + this.foam * 45; this.tip = good ? 'silky' : this.pos > this.want ? 'lowerJug' : 'raiseJug'; this.progress = this.foam; if (this.foam >= 1) this.end(0.4 + 0.7 * this.ok / Math.max(0.1, this.all)); }
  assist() { this.pos = this.want; this.foam = Math.min(1, this.foam + 0.12); this.ok += 0.8; this.all += 1; this.h.sfx('rustle', { pitch: 1.5 }); }
  draw(g: G) {
    sideView(g, 350, '#f3e6ee'); rr(g, 120, -20, 180, 92, 24, vgrad(g, -20, 72, '#ffd3e2', '#ffabc6')); g.strokeStyle = INK; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(230, 66); g.quadraticCurveTo(222, 150, 192, 262); g.stroke(); g.strokeStyle = '#dfe6f2'; g.lineWidth = 10; g.stroke();
    const top = 316 - this.pos * 130, y0 = top; const lvl = y0 + 60 - this.foam * 24; shadow(g, 170, 356, 90, 10, 0.25); const jug = () => { g.beginPath(); g.moveTo(92, y0); g.lineTo(84, y0 + 118); g.quadraticCurveTo(84, y0 + 134, 100, y0 + 134); g.lineTo(244, y0 + 134); g.quadraticCurveTo(260, y0 + 134, 260, y0 + 118); g.lineTo(250, y0); g.lineTo(268, y0 - 14); }; g.strokeStyle = INK; g.lineWidth = 17; g.beginPath(); g.arc(82, y0 + 58, 30, 1.7, 4.6); g.stroke(); g.strokeStyle = '#c5cede'; g.lineWidth = 11; g.stroke(); jug(); g.fillStyle = 'rgba(226,234,246,.55)'; g.fill(); g.save(); jug(); g.closePath(); g.clip();
    g.fillStyle = vgrad(g, lvl, y0 + 134, '#ffffff', '#efe6f4'); g.beginPath(); g.moveTo(70, y0 + 140); for (let x = 70; x <= 280; x += 8) { const d = (x - 192) / 40; g.lineTo(x, lvl + Math.sin(x * 0.09 + this.t * 9) * 2 + Math.exp(-d * d) * 9); } g.lineTo(280, y0 + 140); g.fill(); g.strokeStyle = 'rgba(190,170,200,.4)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(172, y0 + 96, 24 + i * 20, 9 + i * 7, 0, this.t * 5 + i, this.t * 5 + i + 3.6); g.stroke(); } const fh = 4 + this.foam * 24; for (let i = 0; i < 70; i++) { const x = 92 + (i * 37) % 164, y = lvl + ((i * 13) % 10) / 10 * fh + Math.sin(this.t * 5 + i) * 1.4; const r = Math.abs(this.pos - this.want) < 0.13 ? 3 : 5.4; ell(g, x, y, r, r, '#fff', 'rgba(200,185,210,.5)', 0.9); } g.restore(); jug(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 6; g.beginPath(); g.moveTo(104, y0 + 16); g.lineTo(100, y0 + 100); g.stroke();
    const Y = (v: number) => 330 - v * 200; rr(g, 312, 126, 24, 208, 12, '#fff'); g.fillStyle = '#a9e8c0'; g.fillRect(316, Y(this.want + 0.13), 16, 52); ell(g, 324, Y(this.pos), 15, 9, '#ff9fbd'); text(g, `${Math.round(this.temp)}°`, 44, 40, 22); steam(g, 150, y0, this.t, 0.55); this.bits.draw(g);
  }
}

/* ───────── latte art: pour white into the crema and draw ───────── */
export type Art = 'heart' | 'leaf' | 'dots' | 'drizzle' | 'bear';
export const inside = (a: Art, x: number, y: number): boolean => {
  if (a === 'heart') { const X = x / 0.6, Y = -(y - 0.05) / 0.6; return (X * X + Y * Y - 0.62) ** 3 - X * X * Y ** 3 * 1.6 < 0; }
  if (a === 'leaf') { const w = 0.46 * Math.sqrt(Math.max(0, 1 - ((y + 0.05) / 0.72) ** 2)) * (1 - (y + 0.05) * 0.35); return Math.abs(x) < w && Math.abs(x) > -1 && ((y * 6.2 + Math.abs(x) * 3 + 20) % 1.55) < 1.05; }
  if (a === 'dots') return [[0, -0.5], [0.45, -0.16], [0.28, 0.4], [-0.28, 0.4], [-0.45, -0.16]].some(([p, q]) => Math.hypot(x - p, y - q) < 0.19);
  if (a === 'bear') return Math.hypot(x, y - 0.12) < 0.46 || Math.hypot(x - 0.4, y + 0.34) < 0.19 || Math.hypot(x + 0.4, y + 0.34) < 0.19;
  return [-0.4, 0, 0.4].some((k) => Math.abs(x - k) < 0.08 || Math.abs(y - k) < 0.08) && Math.hypot(x, y) < 0.74;
};
export class LatteArt extends Scene {
  private f: Fluid; private art: Art; private milk = 1; private ink: string; private base: string; private last0: { x: number; y: number } | null = null; private mask: HTMLCanvasElement;
  constructor(h: Host, o: { art: Art; base?: string; ink?: string }) { super(h); this.art = o.art; this.base = o.base ?? '#b9784c'; this.ink = o.ink ?? '#fffaf2'; this.f = new Fluid(this.base, 110); this.f.blob(0.4, -0.3, 0.7, lite(this.base, 0.14)); this.f.blob(-0.4, 0.4, 0.6, dark(this.base, 0.1)); this.finishLabel = 'done'; this.mask = document.createElement('canvas'); this.mask.width = this.mask.height = 200; const g = this.mask.getContext('2d')!; for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) { const X = (x + 0.5) / 50 - 1, Y = (y + 0.5) / 50 - 1, v = inside(this.art, X, Y); if (v && [[0.02, 0], [-0.02, 0], [0, 0.02], [0, -0.02]].some(([a, b]) => !inside(this.art, X + a, Y + b))) { g.fillStyle = this.art === 'drizzle' ? '#ff7fa5' : '#fff'; g.beginPath(); g.arc(x * 2, y * 2, 1.9, 0, TAU); g.fill(); } } }
  guide(t: number) { const k = t * 1.6; return this.art === 'heart' ? { x: CX + Math.sin(k) * 40, y: CY - 20 + Math.sin(k * 0.5) * 34 } : { x: CX + Math.sin(k * 1.7) * 44, y: CY + Math.sin(k * 0.6) * 60 }; }
  private pour(x: number, y: number, vx: number, vy: number, dt: number) { const r = this.art === 'drizzle' ? 0.1 : this.art === 'heart' || this.art === 'bear' ? 0.2 : 0.14; this.f.blob(x, y, r, this.ink, Math.min(1, dt * 26), 0.5); const sp = Math.hypot(vx, vy), k = sp > 1.6 ? 1.6 / sp : 1; this.f.stir(x, y, vx * k * 0.5, vy * k * 0.5, r * 1.2); this.milk -= dt / (this.art === 'drizzle' ? 8 : 7); }
  up() { this.last0 = null; }
  private lean = 0; private lumB = 0; private lumI = 0;
  /** 0 bare surface … 1 fully covered with the poured colour */
  private cover(x: number, y: number) { const sum = (h: string) => [1, 3, 5].reduce((a, k) => a + parseInt(h.slice(k, k + 2), 16), 0); if (!this.lumI) { this.lumB = sum(this.base); this.lumI = sum(this.ink); } const c = this.f.at(x, y); return clamp((c[0] + c[1] + c[2] - this.lumB) / (this.lumI - this.lumB)); }
  private rate() { let a = 0, an = 0, b = 0, bn = 0; for (let y = -0.88; y < 0.9; y += 0.07) for (let x = -0.88; x < 0.9; x += 0.07) { if (Math.hypot(x, y) > 0.88) continue; const w = this.cover(x, y); if (inside(this.art, x, y)) { a += w; an++; } else { b += w; bn++; } } return { inn: a / an, out: b / bn }; }
  private tick = 0;
  update(dt: number) {
    if (this.p && this.milk > 0) { const x = (this.p.x - CX) / 100, y = (this.p.y - CY) / 100; if (Math.hypot(x, y) < 0.95) { const l = this.last0 ?? { x, y }; const n = Math.max(1, Math.ceil(Math.hypot(x - l.x, y - l.y) / 0.05)); for (let i = 1; i <= n; i++) this.pour(lerp(l.x, x, i / n), lerp(l.y, y, i / n), (x - l.x) / dt, (y - l.y) / dt, dt / n * (n > 1 ? 1.5 : 1)); this.last0 = { x, y }; this.snd('pour', 0.45, 1.3); } }
    this.f.step(Math.min(dt, 0.033), 5.5, 1.2); this.bits.step(dt); if ((this.tick += dt) > 0.2) { this.tick = 0; const { inn } = this.rate(); this.progress = clamp(inn / 0.8); this.canFinish = inn > 0.3; this.tip = this.milk < 0.25 ? 'lastDrops' : 'drawInside'; } if (this.milk <= 0 && !this.p) this.finish();
  }
  finish() { const { inn, out } = this.rate(); this.end(clamp(0.28 + inn * 0.98 - out * 0.7)); this.bits.spark(CX, CY, 14); }
  assist() { const pts: [number, number][] = []; for (let y = -0.8; y < 0.8; y += 0.1) for (let x = -0.8; x < 0.8; x += 0.1) if (inside(this.art, x, y) && this.cover(x, y) < 0.6) pts.push([x, y]); if (pts.length < 6) { this.finish(); return; } for (let i = 0; i < 26 && pts.length; i++) { const [x, y] = pts.splice(Math.floor(Math.random() * pts.length), 1)[0]; this.f.blob(x, y, 0.13, this.ink, 0.8, 0.3); } this.milk -= 0.08; this.h.sfx('pour', { pitch: 1.3 }); this.canFinish = true; }
  draw(g: G) {
    counterTop(g, '#f3dcc4'); dishTop(g, 'cup', this.base); this.f.draw(g, CX, CY, 100, 100, 0.55); g.save(); g.globalAlpha = 0.62 + Math.sin(this.t * 4) * 0.14; g.drawImage(this.mask, CX - 100, CY - 100); g.restore(); const k = g.createRadialGradient(CX, CY, 70, CX, CY, 101); k.addColorStop(0, 'rgba(90,45,30,0)'); k.addColorStop(1, 'rgba(90,45,30,.35)'); ell(g, CX, CY, 101, 101, k, null);
    const x = this.p?.x ?? 300, y = this.p?.y ?? 90; if (this.p && this.milk > 0) stream(g, x, y - 40, x, y, 5, this.ink, this.t); g.save(); g.translate(x, y - 44); this.lean += ((this.p ? 0.55 + (1 - this.milk) * 0.55 : 0) - this.lean) * 0.2; g.rotate(this.lean); if (this.art === 'drizzle') { g.beginPath(); g.moveTo(-5, 4); g.lineTo(5, 4); g.lineTo(18, -26); g.lineTo(18, -86); g.lineTo(-18, -86); g.lineTo(-18, -26); g.closePath(); g.fillStyle = ball(g, 0, -50, 26, 50, this.ink); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); paw(g, 2, -62, 1, 0); } g.restore(); if (this.art !== 'drizzle') { g.save(); g.translate(x, y - 40); g.scale(0.74, 0.74); tipJug(g, 0, 0, this.lean, this.milk, this.ink, this.p ? 1 : 0); g.restore(); } rr(g, 60, 366, 240, 16, 8, '#fff', INK, 2); rr(g, 63, 369, Math.max(0, 234 * clamp(this.milk)), 10, 5, this.ink === '#fffaf2' ? '#ffd9e6' : this.ink, null); this.bits.draw(g); void W; void topArea;
  }
}

/* ───────── ice: drop cubes that tumble and splash ───────── */
export class Ice extends Scene {
  private n: number; private c: string; private cubes: { x: number; y: number; vx: number; vy: number; a: number; va: number; s: boolean }[] = []; private hold: { x: number; y: number } | null = null; private lvl: number; private miss = 0; private in = 0; private pearls: boolean;
  constructor(h: Host, o: { n: number; color?: string; level?: number; pearls?: boolean }) { super(h); this.n = o.n; this.c = o.color ?? '#e9f5ff'; this.lvl = o.level ?? 0; this.pearls = !!o.pearls; }
  guide(t: number) { const k = clamp((t % 1.9) / 1.2); return { x: lerp(62, CX, k), y: lerp(300, 96, k) }; }
  down(p: Pt) { if (this.in + this.cubes.filter((q) => !q.s).length < this.n) { this.hold = { x: p.x, y: p.y }; this.h.sfx('pickup', { pitch: 1.3 }); } } move(p: Pt) { if (this.hold) this.hold = { x: p.x, y: p.y }; }
  up() { if (!this.hold) return; const { x, y } = this.hold; this.hold = null; this.cubes.push({ x, y: Math.min(y, 330), vx: clamp((this.p?.vx ?? 0) * 0.2, -90, 90), vy: 30, a: rnd(0, 6), va: rnd(-4, 4), s: false }); }
  update(dt: number) {
    this.bits.step(dt); const top = 150, bot = 330; const liq = bot - this.lvl * 176;
    for (const q of this.cubes) { if (q.s) { const i = this.cubes.filter((k) => k.s).indexOf(q); const ty = this.lvl > 0.2 ? liq + 10 + (i >> 1) * 30 : bot - 19 - (i >> 1) * 33; q.y += (ty - q.y) * dt * 6; q.x += (CX + (i % 2 ? 20 : -20) - q.x) * dt * 6; q.a += Math.sin(this.t * 1.5 + i) * dt * 0.2; continue; } q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; if (q.y > top && q.y < top + 40 && Math.abs(q.x - CX) < 48) { q.s = true; this.in++; this.h.sfx('crunch', { pitch: rnd(1.3, 1.7) }); this.bits.splash(q.x, this.lvl > 0.2 ? liq : bot - 30, this.lvl > 0.2 ? this.c : '#dff3ff', 6); } }
    this.cubes = this.cubes.filter((q) => { if (!q.s && q.y > 372) { this.miss++; this.h.sfx('thud'); this.tip = 'intoGlass'; return false; } return true; }); this.progress = this.in / this.n; if (this.in >= this.n && !this.cubes.some((q) => !q.s)) { if ((this.wait += dt) > 0.5) this.end(1 - this.miss * 0.1); }
  } private wait = 0;
  assist() { if (this.in < this.n) this.cubes.push({ x: CX + rnd(-14, 14), y: 80, vx: 0, vy: 40, a: 0, va: 3, s: false }); }
  draw(g: G) {
    sideView(g, 322); shadow(g, CX, 340, 74, 12, 0.3); const gl = () => { g.beginPath(); g.moveTo(CX - 60, 146); g.lineTo(CX - 47, 326); g.quadraticCurveTo(CX - 46, 336, CX - 36, 336); g.lineTo(CX + 36, 336); g.quadraticCurveTo(CX + 46, 336, CX + 47, 326); g.lineTo(CX + 60, 146); }; gl(); g.fillStyle = 'rgba(235,245,255,.55)'; g.fill(); g.save(); gl(); g.closePath(); g.clip(); if (this.lvl) { const y = 334 - this.lvl * 180 - this.in * 3; g.fillStyle = vgrad(g, y, 334, lite(this.c, 0.2), dark(this.c, 0.08)); g.beginPath(); g.moveTo(CX - 70, 340); for (let x = CX - 70; x < CX + 72; x += 7) g.lineTo(x, y + Math.sin(x * 0.12 + this.t * 6) * 2); g.lineTo(CX + 72, 340); g.fill(); } if (this.pearls) for (let q = 0; q < 22; q++) { const X = CX - 34 + (q % 6) * 14 + (Math.floor(q / 6) % 2) * 5, Y = 325 - Math.floor(q / 6) * 14; ell(g, X, Y, 8, 8, ball(g, X, Y, 10, 10, '#4a3032'), 'rgba(40,20,25,.7)', 1.4); } this.cubes.filter((q) => q.s).forEach((q) => cube(g, q.x, q.y, 17, q.a)); g.restore(); gl(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(CX - 46, 168); g.lineTo(CX - 38, 296); g.stroke();
    ell(g, 58, 300, 46, 13, '#fff'); for (let i = 0; i < 5; i++) cube(g, 34 + i * 12, 290 - (i % 2) * 12, 12, i); g.beginPath(); g.moveTo(12, 300); g.bezierCurveTo(16, 340, 36, 352, 58, 352); g.bezierCurveTo(80, 352, 100, 340, 104, 300); g.bezierCurveTo(90, 314, 26, 314, 12, 300); g.fillStyle = vgrad(g, 300, 352, '#dff0ff', '#b5d4f0'); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); this.cubes.filter((q) => !q.s).forEach((q) => cube(g, q.x, q.y, 17, q.a)); if (this.hold) cube(g, this.hold.x, this.hold.y, 18, 0.3); this.bits.draw(g); text(g, `${this.in}/${this.n}`, 326, 36, 20);
  }
}

/* ───────── shake: up and down until frost covers the shaker ───────── */
export class Shake extends Scene {
  private y = 200; private v = 0; private dir = 0; private work = 0; private c: string; private rot = 0; private dist = 0; private blender: boolean;
  constructor(h: Host, o: { color: string; blender?: boolean }) { super(h); this.c = o.color; this.blender = !!o.blender; }
  guide(t: number) { return { x: CX, y: 200 + Math.sin(t * 8) * 60 }; }
  move(p: Pt) { const d = clamp(p.y, 90, 300) - this.y; this.y += d; this.dist += Math.abs(d); this.rot = clamp(p.vx * 0.0003, -0.25, 0.25); const s = Math.sign(d); if (s && s !== this.dir) { if (this.dist > 42) { this.work += Math.min(1, this.dist / 100); this.h.sfx(this.work % 2 < 1 ? 'crunch' : 'rustle', { pitch: rnd(1.3, 1.7) }); this.bits.splash(CX + rnd(-40, 40), this.y - 90, '#dff3ff', 2, 40); } this.dir = s; this.dist = 0; } }
  update(dt: number) { this.bits.step(dt); if (!this.p) { this.y += (200 - this.y) * 0.12; this.rot *= 0.9; } this.progress = clamp(this.work / 13); this.tip = this.progress > 0.7 ? 'frosty' : 'shakeMore'; if (this.progress >= 1) this.end(1); void this.v; void this.blender; }
  assist() { this.work += 1.6; this.y = this.y > 200 ? 140 : 260; this.h.sfx('rustle', { pitch: 1.5 }); }
  draw(g: G) { sideView(g, 344, '#e9f2fb'); shadow(g, CX, 356, 66 - (200 - this.y) * 0.1, 11, 0.25); g.save(); g.translate(CX, this.y); g.rotate(this.rot + Math.sin(this.y * 0.05) * 0.06); g.beginPath(); g.moveTo(-50, -34); g.lineTo(-40, 112); g.quadraticCurveTo(-38, 122, -26, 122); g.lineTo(26, 122); g.quadraticCurveTo(38, 122, 40, 112); g.lineTo(50, -34); g.closePath(); g.fillStyle = vgrad(g, -34, 122, '#fff', lite(this.c, 0.35), this.c); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); rr(g, -54, -58, 108, 28, 8, vgrad(g, -58, -30, '#ffd3e2', '#ff9fbd')); g.beginPath(); g.moveTo(-42, -58); g.quadraticCurveTo(-34, -98, 0, -98); g.quadraticCurveTo(34, -98, 42, -58); g.closePath(); g.fillStyle = vgrad(g, -98, -58, '#fff', '#dfe6f2'); g.fill(); g.stroke(); rr(g, -14, -114, 28, 18, 7, '#ff9fbd'); this.sprite(g, 'art:yumoriMini', 0, 44, 58); g.fillStyle = `rgba(255,255,255,${this.progress * 0.75})`; for (let i = 0; i < 44; i++) { const a = -40 + (i * 29) % 80, b = -20 + (i * 47) % 130; g.beginPath(); g.arc(a, b, 1.5 + (i % 4) * this.progress, 0, TAU); g.fill(); } g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(-36, -14); g.lineTo(-29, 84); g.stroke(); g.restore(); this.bits.draw(g); }
}
