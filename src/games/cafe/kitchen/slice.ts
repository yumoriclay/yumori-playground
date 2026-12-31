/**
 * Slicing on the board. The food is painted once; every cut then finds how
 * thick it is right there, so the fresh face always fits the fruit, whatever
 * its curve. When the last cut is made the pieces topple and show their inside.
 */
import { ball, clamp, counterTop, dark, ell, INK, lerp, lite, rnd, rr, shadow, TAU, vgrad, type G } from './draw';
import { paw } from './pour';
import { Scene, type Host, type Pt } from './scene';

const CX = 180;
const CY = 205;
/** the painted food: 360 wide, its middle line at y = 130 */
const PH = 260;
const MID = 130;

export type SliceWhat = 'strawberry' | 'lemon' | 'banana' | 'mushroom' | 'log' | 'cake' | 'peach';
/** soft bakes give way slowly; fruit snaps under the knife */
const SOFT_CUT = new Set<SliceWhat>(['cake', 'log']);
/** where the first and last cut may be */
const SPAN: Record<SliceWhat, [number, number]> = { strawberry: [96, 264], mushroom: [82, 278], lemon: [82, 278], peach: [94, 266], banana: [64, 296], log: [48, 312], cake: [48, 312] };

interface Cut { y: number; r: number; tilt: number }

const line = (g: G, w = 3, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };

/* ── outside ── */

function berry(g: G) {
  g.beginPath(); g.moveTo(180, 62);
  g.bezierCurveTo(214, 44, 268, 58, 266, 106); g.bezierCurveTo(264, 158, 214, 214, 180, 222);
  g.bezierCurveTo(146, 214, 96, 158, 94, 106); g.bezierCurveTo(92, 58, 146, 44, 180, 62); g.closePath();
}
function shroom(g: G) {
  g.beginPath(); g.moveTo(150, 140); g.bezierCurveTo(154, 176, 146, 192, 140, 206); g.quadraticCurveTo(180, 226, 220, 206); g.bezierCurveTo(214, 192, 206, 176, 210, 140);
  g.bezierCurveTo(240, 150, 282, 148, 280, 118); g.bezierCurveTo(276, 58, 226, 40, 180, 40); g.bezierCurveTo(134, 40, 84, 58, 80, 118); g.bezierCurveTo(78, 148, 120, 150, 150, 140); g.closePath();
}
function nana(g: G) {
  g.beginPath(); g.moveTo(38, 88); g.bezierCurveTo(96, 136, 264, 136, 322, 88); g.bezierCurveTo(336, 84, 340, 96, 334, 108);
  g.bezierCurveTo(290, 192, 70, 192, 26, 108); g.bezierCurveTo(20, 96, 24, 84, 38, 88); g.closePath();
}
function citrus(g: G) {
  g.beginPath(); g.moveTo(62, 130); g.quadraticCurveTo(66, 114, 84, 106); g.bezierCurveTo(104, 40, 256, 40, 276, 106); g.quadraticCurveTo(294, 114, 298, 130);
  g.quadraticCurveTo(294, 146, 276, 154); g.bezierCurveTo(256, 220, 104, 220, 84, 154); g.quadraticCurveTo(66, 146, 62, 130); g.closePath();
}
function round(g: G) {
  g.beginPath(); g.moveTo(180, 54); g.bezierCurveTo(222, 34, 274, 72, 272, 130); g.bezierCurveTo(270, 184, 224, 214, 180, 214); g.bezierCurveTo(136, 214, 90, 184, 88, 130); g.bezierCurveTo(86, 72, 138, 34, 180, 54); g.closePath();
}

function body(g: G, w: SliceWhat, c: string, c2: string) {
  if (w === 'strawberry') { berry(g); g.fillStyle = ball(g, 152, 100, 120, 130, '#ff5a78'); g.fill(); line(g); }
  else if (w === 'banana') { nana(g); g.fillStyle = vgrad(g, 88, 178, '#fffbe4', '#fff0bf', '#f3d68d'); g.fill(); line(g); }
  else if (w === 'lemon') { citrus(g); g.fillStyle = ball(g, 156, 100, 150, 120, '#ffdc48'); g.fill(); line(g); }
  else if (w === 'peach') { round(g); g.fillStyle = ball(g, 152, 100, 130, 130, '#ffb27e'); g.fill(); line(g); }
  else if (w === 'mushroom') { shroom(g); g.fillStyle = vgrad(g, 130, 216, '#fffaf0', '#f3e0cc'); g.fill(); line(g); }
  else if (w === 'cake') { rr(g, 40, 74, 280, 116, 12, '#fff'); for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? c2 : c; g.fillRect(42, 88 + i * 20, 276, 20); } rr(g, 38, 66, 284, 26, 10, vgrad(g, 66, 92, lite(c2, 0.4), c2)); }
  else { rr(g, 36, 78, 288, 104, 50, vgrad(g, 78, 182, lite(c, 0.45), c, dark(c, 0.2))); }
}

function trim(g: G, w: SliceWhat, c: string) {
  if (w === 'strawberry') {
    g.save(); berry(g); g.clip(); for (let r = 0; r < 8; r++) for (let k = -4; k <= 4; k++) { const x = 180 + (k + (r % 2) / 2) * 23, y = 84 + r * 18; ell(g, x, y + 1.4, 2.9, 4.1, dark('#ff5a78', 0.22), null); ell(g, x, y, 2.3, 3.5, '#ffe9a0', null); }
    g.globalAlpha = 0.5; g.translate(130, 96); g.rotate(0.5); ell(g, 0, 0, 9, 20, '#fff', null); g.restore();
    for (const [a, l] of [[-1.25, 44], [-0.62, 40], [0, 36], [0.62, 40], [1.25, 44]]) { g.save(); g.translate(180, 60); g.rotate(-a); g.beginPath(); g.moveTo(-9, -4); g.quadraticCurveTo(-13, l * 0.5, 0, l); g.quadraticCurveTo(13, l * 0.5, 9, -4); g.closePath(); g.fillStyle = vgrad(g, -4, l, '#6fc684', '#9be0a4'); g.fill(); line(g, 2.4); g.restore(); }
    rr(g, 175, 38, 10, 24, 5, '#8ed49a');
  } else if (w === 'banana') {
    g.lineCap = 'round'; for (const [d, a] of [[0, 0.28], [18, 0.2]]) { g.beginPath(); g.moveTo(58, 116 + d * 0.8); g.bezierCurveTo(110, 150 + d, 250, 150 + d, 302, 116 + d * 0.8); g.globalAlpha = a; line(g, 2.4, '#c99a45'); } g.globalAlpha = 1;
    ell(g, 30, 98, 5, 7, '#a9794f', null); ell(g, 331, 98, 4, 6, '#a9794f', null);
  } else if (w === 'lemon' || w === 'peach') {
    g.save(); (w === 'lemon' ? citrus : round)(g); g.clip();
    if (w === 'lemon') for (let i = 0; i < 70; i++) { const a = i * 2.4, r = Math.sqrt(i / 70); ell(g, 180 + Math.cos(a) * r * 104, 130 + Math.sin(a) * r * 72, 1.7, 1.5, '#eebf2c', null); }
    else { const b = g.createRadialGradient(236, 150, 6, 236, 150, 84); b.addColorStop(0, 'rgba(255,104,110,.75)'); b.addColorStop(1, 'rgba(255,104,110,0)'); g.fillStyle = b; g.fillRect(80, 30, 210, 200); g.beginPath(); g.moveTo(180, 54); g.bezierCurveTo(204, 96, 204, 160, 184, 214); line(g, 2.6, '#e9835f'); }
    g.globalAlpha = 0.55; g.translate(132, 92); g.rotate(0.7); ell(g, 0, 0, 9, 22, '#fff', null); g.restore();
    if (w === 'peach') { rr(g, 176, 36, 8, 22, 4, '#a9794f'); g.save(); g.translate(186, 46); g.rotate(-0.35); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(22, -20, 48, 0); g.quadraticCurveTo(22, 16, 0, 0); g.fillStyle = '#8fd79b'; g.fill(); line(g, 2.4); g.restore(); }
  } else if (w === 'mushroom') {
    g.beginPath(); g.moveTo(80, 118); g.bezierCurveTo(84, 58, 134, 40, 180, 40); g.bezierCurveTo(226, 40, 276, 58, 280, 118); g.bezierCurveTo(282, 142, 240, 146, 180, 138); g.bezierCurveTo(120, 146, 78, 142, 80, 118); g.closePath(); g.fillStyle = ball(g, 150, 76, 130, 90, '#e9a991'); g.fill(); line(g);
    for (const [x, y, r] of [[122, 88, 12], [178, 66, 14], [232, 92, 12], [160, 112, 9], [206, 116, 7]]) ell(g, x, y, r, r * 0.86, '#fff6ee', null);
  } else if (w === 'log') { g.beginPath(); g.moveTo(70, 106); g.bezierCurveTo(140, 98, 220, 98, 292, 106); line(g, 3, dark(c, 0.22)); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.roundRect(84, 88, 176, 7, 4); g.fill(); }
}

/* ── inside, lying flat: 2r tall, centred on 0,0 ── */

const HALF: Partial<Record<SliceWhat, [(g: G) => void, number]>> = { strawberry: [berry, 81], mushroom: [shroom, 88] };

function face(g: G, w: SliceWhat, r: number, c: string, c2: string, rim: string) {
  const shape = HALF[w];
  if (shape) {
    const k = r / shape[1]; const path = shape[0]; g.save(); g.scale(k, k); g.translate(-180, w === 'mushroom' ? -128 : -138);
    path(g); g.fillStyle = rim; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.6 / k; g.stroke();
    if (w === 'strawberry') {
      g.save(); g.translate(180, 134); g.scale(0.86, 0.86); g.translate(-180, -134); path(g); g.fillStyle = '#ff9fb0'; g.fill(); g.restore();
      g.beginPath(); g.moveTo(180, 84); g.bezierCurveTo(212, 88, 210, 140, 180, 186); g.bezierCurveTo(150, 140, 148, 88, 180, 84); g.fillStyle = '#fff1ee'; g.fill();
      g.lineCap = 'round'; g.globalAlpha = 0.75; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const y = 96 + i * 17; g.beginPath(); g.moveTo(180 + s * (22 - i * 3), y); g.lineTo(180 + s * (58 - i * 9), y - 4 + i * 5); line(g, 3.4, '#fff1ee'); } g.globalAlpha = 1;
      for (const a of [-0.9, 0, 0.9]) { g.save(); g.translate(180, 62); g.rotate(-a); g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-10, 16, 0, 30); g.quadraticCurveTo(10, 16, 8, 0); g.closePath(); g.fillStyle = '#86d493'; g.fill(); line(g, 2.4); g.restore(); }
    } else {
      g.save(); g.translate(180, 122); g.scale(0.9, 0.9); g.translate(-180, -122); path(g); g.fillStyle = '#fffaf1'; g.fill(); g.restore();
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(180 + s * 28, 132); g.quadraticCurveTo(180 + s * 56, 118, 180 + s * 88, 128); line(g, 6, '#c99a86'); }
    }
    g.restore(); return;
  }
  if (w === 'cake') { rr(g, -r * 0.8, -r, r * 1.6, r * 2, 6, c2); for (let i = 0; i < 3; i++) { g.fillStyle = c; g.fillRect(-r * 0.8 + 2, -r * 0.72 + i * r * 0.56, r * 1.6 - 4, r * 0.4); } return; }
  ell(g, 0, 0, r, r, rim, INK, 2.6);
  if (w === 'lemon') {
    ell(g, 0, 0, r * 0.88, r * 0.88, '#fffdf0', null);
    for (let i = 0; i < 9; i++) { g.save(); g.rotate(i / 9 * TAU); g.beginPath(); g.moveTo(r * 0.12, 0); g.lineTo(r * 0.7, -r * 0.2); g.quadraticCurveTo(r * 0.86, 0, r * 0.7, r * 0.2); g.closePath(); g.lineJoin = 'round'; g.fillStyle = '#ffe267'; g.fill(); line(g, r * 0.07, '#ffe267'); g.beginPath(); g.moveTo(r * 0.34, -r * 0.03); g.lineTo(r * 0.62, -r * 0.09); line(g, 1.6, 'rgba(255,255,255,.8)'); g.restore(); }
  } else if (w === 'banana') {
    ell(g, 0, 0, r * 0.9, r * 0.9, ball(g, -r * 0.2, -r * 0.2, r * 1.4, r * 1.4, '#fff3c6'), null);
    for (let i = 0; i < 3; i++) { g.save(); g.rotate(i / 3 * TAU - 0.5); ell(g, r * 0.24, 0, r * 0.27, r * 0.15, '#f6dc95', null); for (const k of [0.16, 0.32]) ell(g, r * k, 0, 1.7, 1.3, '#a9794f', null); g.restore(); }
  } else if (w === 'peach') {
    ell(g, 0, 0, r * 0.9, r * 0.9, '#ffd694', null); const b = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.62); b.addColorStop(0, '#f0506a'); b.addColorStop(1, 'rgba(255,150,110,0)'); ell(g, 0, 0, r * 0.62, r * 0.62, b, null);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3); g.lineTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55); line(g, 1.8, 'rgba(240,80,106,.5)'); } ell(g, 0, 0, r * 0.25, r * 0.3, '#b56a4c', INK, 1.8);
  } else {
    ell(g, 0, 0, r * 0.9, r * 0.9, lite(c, 0.25), null); g.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * TAU * 2.6, d = r * (0.08 + 0.72 * i / 80); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.lineCap = 'round'; line(g, r * 0.13, c2);
  }
}

export class Slice extends Scene {
  private what: SliceWhat; private c: string; private c2: string; private rim: string;
  private marks: number[]; private cuts: number[] = []; private art: HTMLCanvasElement; private top: number[] = []; private bot: number[] = [];
  private gap: number[]; private rock: number[]; private err = 0; private armed = true; private prev: Pt | null = null; private knife = { x: 322, y: 110 }; private chop = 0; private wait = 0; private lay = 0;
  constructor(h: Host, o: { what: SliceWhat; n: number; color?: string; inner?: string }) {
    super(h); this.what = o.what; this.c = o.color ?? '#ffd9a0'; this.c2 = o.inner ?? '#fffaf0';
    this.rim = { strawberry: '#ff5a78', lemon: '#ffd23f', banana: '#f5dc97', mushroom: '#e9a991', peach: '#ff9d78', cake: this.c, log: dark(this.c, 0.12) }[o.what];
    const [a, b] = SPAN[o.what]; this.marks = Array.from({ length: o.n }, (_, i) => lerp(a, b, (i + 1) / (o.n + 1))); this.gap = Array(o.n + 1).fill(0); this.rock = Array(o.n + 1).fill(0);
    this.art = document.createElement('canvas'); this.art.width = 720; this.art.height = PH * 2; const g = this.art.getContext('2d', { willReadFrequently: true })!; g.scale(2, 2); if (o.what === 'banana') { g.translate(CX, 0); g.scale(0.9, 1); g.translate(-CX, 0); } body(g, o.what, this.c, this.c2);
    const px = g.getImageData(0, 0, 720, PH * 2).data;
    for (let x = 0; x < 360; x++) { let t = -1, e = -1; for (let y = 0; y < PH * 2; y++) if (px[(y * 720 + x * 2) * 4 + 3] > 128) { if (t < 0) t = y; e = y; } this.top.push(t < 0 ? MID : t / 2); this.bot.push(t < 0 ? MID : e / 2); }
    trim(g, o.what, this.c);
  }
  /** the middle, half thickness and slant of the food at x */
  private at(x: number): Cut {
    const i = Math.round(clamp(x, 6, 353)), m = (k: number) => (this.top[k] + this.bot[k]) / 2;
    const tilt = this.what === 'banana' ? Math.atan2(m(i + 5) - m(i - 5), 10) : 0;
    return { y: m(i), r: Math.max(4, (this.bot[i] - this.top[i]) / 2 * Math.cos(tilt)), tilt };
  }
  guide(t: number) { if (this.progress >= 1) return null; const m = this.marks.find((k) => !this.cuts.includes(k)) ?? CX; const k = (t % 1.2) / 1.2; return { x: m, y: lerp(90, 310, k) }; }
  private cut(x: number) {
    const left = this.marks.filter((m) => !this.cuts.includes(m)); if (!left.length) return;
    const m = left.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)), e = Math.abs(m - x); if (e > 40) { this.tip = 'onLine'; return; }
    this.err += Math.max(0, e - 6) / 34; this.tip = e < 9 ? 'exact' : 'nice'; const i = this.marks.indexOf(m); this.marks[i] = lerp(m, x, 0.6); this.cuts.push(this.marks[i]);
    this.h.sfx(SOFT_CUT.has(this.what) ? 'sliceSoft' : 'slice', { pitch: rnd(0.93, 1.08) }); this.rock[i] = -1; this.rock[i + 1] = 1;
    this.bits.splash(this.marks[i], CY - MID + this.at(this.marks[i]).y, this.what === 'log' ? lite(this.c, 0.3) : this.rim, SOFT_CUT.has(this.what) ? 4 : 8, 70); this.progress = this.cuts.length / this.marks.length;
  }
  down(p: Pt) { this.prev = { ...p }; this.armed = true; }
  up() { this.prev = null; }
  move(p: Pt) {
    this.knife.x = p.x; this.knife.y = p.y; if (!this.prev) return;
    if (this.armed && this.prev.y < CY && p.y >= CY) { this.cut(p.x); this.armed = false; } if (p.y < 150) this.armed = true; this.prev = { ...p };
  }
  update(dt: number) {
    this.bits.step(dt); const n = this.cuts.length; this.chop = Math.max(0, this.chop - dt * 3.4);
    for (let i = 0; i < this.gap.length; i++) { const l = this.marks.slice(0, i).filter((m) => this.cuts.includes(m)).length; this.gap[i] += ((l - n / 2) * (this.what === 'banana' || this.what === 'log' ? 9 : 15) - this.gap[i]) * Math.min(1, dt * 11); this.rock[i] *= Math.exp(-dt * 5); }
    if (!this.p) { const k = Math.min(1, dt * 5); this.knife.x += ((this.progress >= 1 ? 420 : 322) - this.knife.x) * k; this.knife.y += (110 - this.knife.y) * k; }
    if (this.progress < 1) return; this.wait += dt; if (this.wait < 0.35) return;
    if (!this.lay) this.h.sfx('softLand'); this.lay = Math.min(1, this.lay + dt / 0.8); if (this.lay >= 1 && this.wait > 1.65) this.end(1 - this.err / this.marks.length * 0.7);
  }
  assist() { const m = this.marks.find((k) => !this.cuts.includes(k)); if (m !== undefined) { this.cut(m + 6); this.knife.x = m; this.knife.y = 250; this.chop = 1; } }

  /** one end of a piece, as the round edge of a cut: s = -1 its near side, 1 the far one */
  private edge(g: G, x: number, c: Cut, s: 1 | -1, back: boolean) { const e = Math.min(10, c.r * 0.2), q = Math.PI / 2; if (back) g.ellipse(x, c.y, e, c.r + 1.6, c.tilt, q, -q, s > 0); else g.ellipse(x, c.y, e, c.r + 1.6, c.tilt, -q, q, s < 0); }
  private piece(g: G, i: number) {
    const n = this.marks.length, L = i > 0 && this.cuts.includes(this.marks[i - 1]) ? this.marks[i - 1] : null, R = i < n && this.cuts.includes(this.marks[i]) ? this.marks[i] : null;
    const a = i ? this.marks[i - 1] : 0, b = i < n ? this.marks[i] : 360, mx = (a + b) / 2; g.save(); g.translate(this.gap[i] + mx, CY); g.rotate(this.rock[i] * 0.05); g.translate(-mx, -MID);
    const ca = this.at(a), cb = this.at(b);
    g.save(); g.beginPath();
    // the painted food between two cuts; its far end keeps the bulge of the round
    if (L === null) { g.moveTo(a - 0.5, -20); g.lineTo(a - 0.5, PH + 20); } else { const s = Math.sin(ca.tilt), k = Math.cos(ca.tilt); g.moveTo(a + s * 200, ca.y - k * 200); g.lineTo(a - s * 200, ca.y + k * 200); }
    if (R === null) { g.lineTo(b + 0.5, PH + 20); g.lineTo(b + 0.5, -20); } else { const s = Math.sin(cb.tilt), k = Math.cos(cb.tilt); g.lineTo(b - s * 200, cb.y + k * 200); g.lineTo(b - s * cb.r, cb.y + k * cb.r); this.edge(g, b, cb, 1, true); g.lineTo(b + s * 200, cb.y - k * 200); }
    g.closePath(); g.clip(); g.drawImage(this.art, 0, 0, 360, PH); g.restore();
    if (R !== null) { g.beginPath(); this.edge(g, b, cb, 1, false); line(g, 2.8); }
    if (L !== null) {
      const e = Math.min(10, ca.r * 0.2); g.translate(a, ca.y); g.rotate(ca.tilt); ell(g, 0, 0, e, ca.r + 1.4, this.rim, INK, 2.6);
      const f = { strawberry: '#ffa9b8', lemon: '#fff1a6', banana: '#fff6d6', mushroom: '#fffaf1', peach: '#ffd694', cake: this.c2, log: lite(this.c, 0.3) }[this.what]; ell(g, 0, 0, e * 0.72, ca.r * 0.9, f, null);
      ell(g, 0, 0, e * 0.34, ca.r * 0.45, { strawberry: '#fff1ee', lemon: '#fffdf0', banana: '#f6dc95', mushroom: '#fff', peach: '#f0707c', cake: this.c, log: this.c2 }[this.what], null);
    }
    g.restore();
  }
  /** the pieces tip over and rest on the board, inside up */
  private spread(g: G) {
    const n = this.marks.length, big = Math.max(...this.marks.map((m) => this.at(m).r)), R = this.what === 'banana' ? 38 : Math.min(64, big, 250 / n);
    for (let i = n; i >= 0; i--) {
      const u = clamp(this.lay * 1.5 - (i / n) * 0.5), k = u * u * (3 - 2 * u), m = this.marks[i ? i - 1 : 0], c = this.at(m), x0 = m + this.gap[i], y0 = CY - MID + c.y;
      const r = lerp(c.r, Math.max(0.62, c.r / big) * R, k), x = lerp(x0, lerp(30 + R, 330 - R, i / n), k), y = lerp(y0, CY + (i % 2 ? 9 : -9), k) - Math.sin(k * Math.PI) * 26, turn = lerp(c.tilt, (i - n / 2) * 0.1, k);
      shadow(g, x + 4, CY + 14, r, r * 0.92, 0.26 * k); g.save(); g.translate(x, y); g.rotate(turn); const w = lerp(0.16, 1, k);
      g.save(); g.translate(3 * (1 - k), 7 * k); g.scale(w, 1); face(g, this.what, r, dark(this.c, 0.2), dark(this.c, 0.2), dark(this.rim, 0.2)); g.restore();
      g.scale(w, 1); face(g, this.what, r, this.c, this.c2, this.rim); g.restore();
    }
  }
  draw(g: G) {
    counterTop(g, '#fbe3ea'); if (this.what === 'banana') this.peel(g);
    shadow(g, CX, 262, 182, 100, 0.22); rr(g, 14, 104, 332, 206, 24, vgrad(g, 104, 310, '#f8dcb2', '#e8bb82')); g.strokeStyle = 'rgba(160,95,60,.2)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(26, 128 + i * 31); g.bezierCurveTo(120, 120 + i * 32, 240, 140 + i * 30, 334, 128 + i * 31); g.stroke(); } ell(g, 326, 124, 8, 8, '#fbe3ea');
    if (this.lay > 0) {
      const f = 1 - this.lay * 2.6; if (f > 0) { g.save(); g.globalAlpha = f; for (let i = this.marks.length; i >= 0; i--) this.piece(g, i); g.restore(); }
      this.spread(g);
    }
    else {
      const [a, b] = SPAN[this.what], low = CY - MID + Math.max(...this.bot); shadow(g, CX + 3, low - 12, (b - a) / 2 + 8 + this.cuts.length * 5, 22, 0.3); for (let i = this.marks.length; i >= 0; i--) this.piece(g, i);
      this.marks.forEach((m, i) => { if (this.cuts.includes(m)) return; const c = this.at(m), l = c.r + 20; g.save(); g.translate(m + this.gap[i], CY - MID + c.y); g.rotate(c.tilt); g.setLineDash([7, 6]); g.beginPath(); g.moveTo(0, -l); g.lineTo(0, l); line(g, 5, '#fff'); line(g, 2.5, '#ff7fa5'); g.restore(); });
    }
    const y = this.knife.y + Math.sin(this.chop * Math.PI) * 14; g.save(); g.translate(this.knife.x, y); g.rotate(this.p || this.chop ? lerp(0.42, 0.02, clamp((y - 90) / 190)) : 0.3); g.globalAlpha = 0.2; rr(g, 6, -96, 24, 120, 8, '#5a2f2a', null); g.globalAlpha = 1; g.beginPath(); g.moveTo(-3, -98); g.lineTo(22, -98); g.lineTo(22, -8); g.quadraticCurveTo(18, 20, -3, 24); g.closePath(); const s = g.createLinearGradient(-3, 0, 22, 0); s.addColorStop(0, '#ffffff'); s.addColorStop(0.35, '#dfe6f2'); s.addColorStop(1, '#b9c3d6'); g.fillStyle = s; g.fill(); line(g, 2.5); rr(g, -4, -170, 26, 76, 10, vgrad(g, -170, -94, '#ffb3c8', '#ff8fb1')); paw(g, 9, -126, 1.15); g.restore(); this.bits.draw(g);
  }
  /** the peel it came out of, left on the counter */
  private peel(g: G) { g.save(); g.translate(74, 58); shadow(g, 2, 20, 54, 14, 0.2); for (const [a, l] of [[-1.35, 58], [1.35, 58], [-0.55, 46], [0.55, 46]]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-10, -8); g.quadraticCurveTo(-17, l * 0.55, 0, l); g.quadraticCurveTo(17, l * 0.55, 10, -8); g.closePath(); g.fillStyle = vgrad(g, 0, l, '#ffd95c', '#ffe99c'); g.fill(); line(g, 2.6); g.restore(); } rr(g, -7, -28, 14, 26, 6, '#e8b93e'); rr(g, -6, -33, 12, 9, 4, '#a9794f'); g.restore(); }
}
