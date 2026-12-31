/**
 * Wrapping mochi the way it is done by hand: one soft, stretchy sheet is pulled
 * up over the filling, pinched shut, turned over and rolled smooth.
 */
import { paw } from './pour';
import { Scene, type Host, type Pt } from './scene';
import { CX, INK, TAU, ball, clamp, counterTop, dark, ell, lerp, lite, rnd, shadow, type G } from './draw';

const N = 72, CY = 200, R = 126, TOP = 9, DOME = 88, FLAT = 0.95;
/** how far the neighbouring dough comes along with a pull (radians) */
const SPREAD = 0.96;
const PLEATS = Array.from({ length: 17 }, (_, i) => ({ a: (i + 0.34 * Math.sin(i * 7.1)) / 17 * TAU, l: 0.5 + 0.3 * Math.abs(Math.sin(i * 3.7)), w: 3.4 + 2.4 * Math.abs(Math.sin(i * 5.3)) }));
const near = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export class Wrap extends Scene {
  private c: string; private fill: string[]; private phase: 'pull' | 'pinch' | 'flip' | 'roll' | 'show' = 'pull';
  /** every point of the edge: 0 lies flat, 1 is gathered on top; `held` is what already sticks */
  private m = new Float32Array(N); private v = new Float32Array(N); private held = new Float32Array(N);
  private grab: { a: number; t: number; d0: number } | null = null; private hand = { x: CX, y: CY };
  private pinch = 0; private on = false; private k = 0; private smooth = 0; private wait = 0;
  private dents = Array.from({ length: 11 }, (_, i) => { const z = 1 - 2 * (i + 0.5) / 11, q = Math.sqrt(1 - z * z); return [Math.cos(i * 2.4) * q, Math.sin(i * 2.4) * q, z]; });
  private lean = { x: 0, y: 0, vx: 0, vy: 0, sq: 0 };
  constructor(h: Host, o: { color: string; fill: string[] }) { super(h); this.c = o.color; this.fill = o.fill; this.tip = 'pullEdge'; }

  private angle(i: number) { return i / N * TAU; }
  private rim(m: number) { return lerp(R, TOP, m); }
  private side(m: number) { return m <= 0 ? this.rim(m) : lerp(R, DOME, m * m * (3 - 2 * m)); }
  private loosest() { let b = 0; for (let i = 1; i < N; i++) if (this.held[i] < this.held[b] - 0.001) b = i; return this.angle(b); }

  guide(t: number) {
    if (this.phase === 'pull') { const a = this.loosest(), r = lerp(R, 12, clamp((t % 1.7) / 1.1)); return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r * FLAT }; }
    if (this.phase === 'pinch') return { x: CX, y: CY };
    return this.phase === 'roll' ? { x: CX + Math.cos(t * 5) * 44, y: CY + Math.sin(t * 5) * 40 } : null;
  }
  down(p: Pt) {
    this.on = true; this.hand = { x: p.x, y: p.y };
    if (this.phase === 'pinch') { this.pinch += 0.16; this.h.sfx('press', { pitch: 1.2 }); return; }
    if (this.phase !== 'pull') return;
    const dx = p.x - CX, dy = (p.y - CY) / FLAT, d = Math.hypot(dx, dy); let a = Math.atan2(dy, dx);
    if (d < 30 || d > R + 66) return;
    // fingers are never exact: take the nearest dough that is still loose
    let best = -1, far = 1.3; for (let i = 0; i < N; i++) { const q = Math.abs(near(this.angle(i), a)) + this.held[i] * 0.7; if (this.held[i] < 0.86 && q < far) { far = q; best = i; } }
    if (best < 0) return; if (Math.abs(near(this.angle(best), a)) > 0.3) a = this.angle(best);
    this.grab = { a, t: 0, d0: Math.max(d, 56) }; this.move(p); this.h.sfx('press', { pitch: rnd(1.1, 1.25) });
  }
  move(p: Pt) {
    const ox = this.hand.x, oy = this.hand.y; this.hand = { x: p.x, y: p.y };
    if (this.grab) {
      const g = this.grab, d = (p.x - CX) * Math.cos(g.a) + (p.y - CY) / FLAT * Math.sin(g.a); g.t = clamp((g.d0 - d) / (g.d0 - 14), -0.15, 1);
      if (Math.hypot(p.vx, p.vy) > 60) this.snd('press', 0.26, 1 + g.t * 0.3);
      if (g.t > 0.93) this.stick();
    } else if (this.on && this.phase === 'roll') this.rub(p.x - ox, p.y - oy);
  }
  up() { this.on = false; if (this.grab) { if (this.grab.t > 0.45) this.stick(); this.grab = null; } }

  private pullOf(i: number, a: number) { const d = near(this.angle(i), a) / SPREAD; return Math.min(1, 1.08 * Math.exp(-d * d)); }
  private stick() {
    const a = this.grab?.a ?? this.loosest(); this.grab = null;
    for (let i = 0; i < N; i++) this.held[i] = 1 - (1 - this.held[i]) * (1 - this.pullOf(i, a));
    const got = this.held.reduce((s, q) => s + q, 0) / N; this.h.sfx('fold', { pitch: 0.9 + got * 0.35 }); this.bits.puff(CX, CY, '#fffaf5', 3); this.tip = 'nice';
    if (Math.min(...this.held) > 0.8 || got > 0.93) { this.held.fill(1); this.phase = 'pinch'; this.tip = 'pinchTop'; }
  }
  private rub(dx: number, dy: number) {
    const d = Math.min(40, Math.hypot(dx, dy)); if (d < 0.4) return;
    // the ball turns under the hand, so its dents travel over the surface
    const ax = dy / 70, ay = -dx / 70; for (const q of this.dents) { const [x, y, z] = q; const y1 = y * Math.cos(ax) + z * Math.sin(ax), z1 = z * Math.cos(ax) - y * Math.sin(ax); q[1] = y1; q[0] = x * Math.cos(ay) - z1 * Math.sin(ay); q[2] = z1 * Math.cos(ay) + x * Math.sin(ay); }
    this.lean.vx += dx * 5; this.lean.vy += dy * 5; this.smooth = Math.min(1, this.smooth + d * 0.00075); this.snd('press', 0.24, rnd(1.15, 1.35));
    if (Math.random() < 0.05) this.bits.puff(CX + rnd(-60, 60), CY + 66, '#fffaf5', 1);
  }
  update(dt: number) {
    this.bits.step(dt); const g = this.grab, D = Math.min(dt, 0.02);
    for (let i = 0; i < N; i++) {
      const want = g ? (g.t < 0 ? Math.min(this.held[i], this.held[i] + g.t * this.pullOf(i, g.a)) : 1 - (1 - this.held[i]) * (1 - g.t * this.pullOf(i, g.a))) : this.held[i];
      this.v[i] = (this.v[i] + (want - this.m[i]) * 420 * D) * Math.exp(-D * 19); this.m[i] = clamp(this.m[i] + this.v[i] * D * 1.6, -0.16, 1);
    }
    const l = this.lean; l.vx = (l.vx - l.x * 160 * D) * Math.exp(-D * 9); l.vy = (l.vy - l.y * 160 * D) * Math.exp(-D * 9); l.x = clamp(l.x + l.vx * D, -16, 16); l.y = clamp(l.y + l.vy * D, -16, 16); l.sq *= Math.exp(-dt * 7);
    if (this.phase === 'pull') { const got = this.held.reduce((s, q) => s + q, 0) / N; this.progress = got * 0.6; if (!g && this.t % 4 > 2.5) this.tip = 'pullEdge'; }
    else if (this.phase === 'pinch') { if (this.on) this.pinch += dt / 0.85; this.progress = 0.6 + clamp(this.pinch) * 0.14; if (this.pinch >= 1) { this.phase = 'flip'; this.k = 0; this.h.sfx('fold'); } }
    else if (this.phase === 'flip') { const was = this.k; this.k = Math.min(1, this.k + dt / 0.75); if (was < 1 && this.k >= 1) { this.phase = 'roll'; this.tip = 'rollBall'; this.lean.sq = 1; this.h.sfx('slap', { pitch: 0.95 }); this.bits.puff(CX - 50, CY + 66, '#fffaf5', 5); this.bits.puff(CX + 50, CY + 66, '#fffaf5', 5); } }
    else if (this.phase === 'roll') { this.progress = 0.74 + this.smooth * 0.255; if (this.smooth >= 1) { this.phase = 'show'; this.tip = 'nice'; this.lean.sq = 0.7; this.h.sfx('softLand'); this.bits.spark(CX, CY - 50, 12); } }
    else if ((this.wait += dt) > 0.9) this.end(1);
  }
  assist() {
    if (this.phase === 'pull') this.stick(); else if (this.phase === 'pinch') this.pinch += 0.5;
    else if (this.phase === 'roll') { for (let i = 0; i < 8; i++) this.rub(Math.cos(i + this.t) * 26, Math.sin(i + this.t) * 26); this.smooth = Math.min(1, this.smooth + 0.1); }
  }

  /* ── drawing ── */
  private pt(i: number, r: number) { const a = this.angle(i); return [CX + Math.cos(a) * r, CY + Math.sin(a) * r * FLAT] as const; }
  private loop(g: G, r: (i: number) => number, back = false) {
    const P = Array.from({ length: N }, (_, i) => this.pt(back ? N - 1 - i : i, r(back ? N - 1 - i : i)));
    for (let i = 0; i <= N; i++) { const a = P[i % N], b = P[(i + 1) % N], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (!i) g.moveTo(x, y); else g.quadraticCurveTo(a[0], a[1], x, y); } g.closePath();
  }
  private filling(g: G) {
    const paste = this.fill.includes('redBean');
    if (paste) { shadow(g, CX + 3, CY + 12, 58, 50, 0.3); ell(g, CX, CY, 50, 46, ball(g, CX, CY - 4, 62, 56, '#9b5a60')); g.fillStyle = 'rgba(80,35,45,.28)'; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 42; g.beginPath(); g.ellipse(CX + Math.cos(a) * r, CY + Math.sin(a) * r * 0.92, 3.6, 2.6, a, 0, TAU); g.fill(); } }
    this.fill.filter((id) => id !== 'redBean').forEach((id, i) => this.sprite(g, 'ing:' + id, CX + i * 14, CY - 6 - i * 6, paste ? 70 : 78));
  }
  /** the filling glows faintly through the thin skin */
  private blush(g: G, r: number, a: number) { const k = g.createRadialGradient(CX, CY - 4, 4, CX, CY - 4, r); k.addColorStop(0, `rgba(255,110,140,${a})`); k.addColorStop(0.6, `rgba(255,130,155,${a * 0.55})`); k.addColorStop(1, 'rgba(255,150,170,0)'); g.fillStyle = k; g.beginPath(); g.arc(CX, CY - 4, r, 0, TAU); g.fill(); }
  private gloss(g: G, x: number, y: number, a: number) { g.save(); g.translate(x, y); g.rotate(-0.55); const k = g.createRadialGradient(0, 0, 1, 0, 0, 26); k.addColorStop(0, `rgba(255,255,255,${a})`); k.addColorStop(1, 'rgba(255,255,255,0)'); g.scale(1, 0.55); g.fillStyle = k; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.fill(); g.restore(); }

  private sheet(g: G) {
    const M = this.m, out = (i: number) => this.side(M[i]), rim = (i: number) => Math.min(this.rim(M[i]), out(i)), avg = M.reduce((s, q) => s + q, 0) / N;
    shadow(g, CX + 4, CY + 14, lerp(142, 112, avg), lerp(134, 104, avg), 0.26);
    // underneath: the part that still lies on the board, with its thickness showing
    g.save(); g.translate(0, 5); g.beginPath(); this.loop(g, out); g.fillStyle = dark(this.c, 0.16); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); g.restore();
    g.beginPath(); this.loop(g, out); g.fillStyle = ball(g, CX, CY - 6, 180, 170, this.c); g.fill();
    // fine starch on the sheet
    g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 60; i++) { const a = i * 2.4, r = Math.sqrt(i / 60) * 118; g.beginPath(); g.arc(CX + Math.cos(a) * r, CY + Math.sin(a) * r * FLAT, 1 + (i % 3) * 0.7, 0, TAU); g.fill(); }
    this.filling(g);
    // the lip of the dough throws a soft shadow into the opening
    if (avg > 0.02) { g.beginPath(); this.loop(g, rim); g.clip(); for (const [w, a] of [[34, 0.06], [22, 0.08], [11, 0.12]]) { g.beginPath(); this.loop(g, rim); g.strokeStyle = `rgba(90,40,55,${a * clamp(avg * 6)})`; g.lineWidth = w; g.stroke(); } }
    g.restore();
    if (avg > 0.004 || this.grab) {
      // on top: the same sheet, drawn up over the filling in one piece
      const cover = () => { g.beginPath(); this.loop(g, out); this.loop(g, rim, true); };
      cover(); g.fillStyle = ball(g, CX - 4, CY - 14, 138, 132, lite(this.c, 0.28)); g.fill('evenodd');
      g.save(); cover(); g.clip('evenodd'); this.blush(g, 74, 0.26);
      // it rounds off towards the board
      g.beginPath(); this.loop(g, out); g.strokeStyle = 'rgba(190,120,140,.13)'; for (const w of [34, 22, 11]) { g.lineWidth = w; g.stroke(); }
      for (const q of PLEATS) {
        const i = Math.round(q.a / TAU * N) % N, m = M[i]; if (m < 0.22) continue; const s = clamp((m - 0.22) / 0.6), r0 = rim(i) - 1, r1 = lerp(r0, out(i), q.l * (0.55 + s * 0.4)), tw = 0.16;
        const P = (r: number, da: number) => [CX + Math.cos(q.a + da) * r, CY + Math.sin(q.a + da) * r * FLAT] as const; const e = P(r1, tw), c1 = P((r0 + r1) / 2, tw * 0.25), w = q.w / Math.max(10, r0 + 6);
        const A = P(r0, -w), B = P(r0, w); g.beginPath(); g.moveTo(...A); g.quadraticCurveTo(c1[0], c1[1], ...e); g.quadraticCurveTo(c1[0] + 3, c1[1] + 2, ...B); g.closePath(); g.fillStyle = `rgba(165,95,120,${0.3 * s})`; g.fill();
        g.beginPath(); g.moveTo(B[0] + 1.5, B[1] + 1.5); g.quadraticCurveTo(c1[0] + 5, c1[1] + 4, ...e); g.strokeStyle = `rgba(255,255,255,${0.6 * s})`; g.lineWidth = 2.4; g.lineCap = 'round'; g.stroke();
      }
      g.restore();
      // the rounded edge of the pulled dough, only where it has left the board
      g.lineCap = 'round'; for (const [w, col, off] of [[6, lite(this.c, 0.45), 2.5], [2.2, 'rgba(107,74,90,.8)', 0]] as const) for (let i = 0; i < N; i++) { const m = Math.min(M[i], M[(i + 1) % N]); if (m < 0.03) continue; const a = this.pt(i, rim(i) + off), b = this.pt(i + 1, rim((i + 1) % N) + off); g.globalAlpha = clamp(m * 6); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.strokeStyle = col; g.lineWidth = w * (off ? clamp(m * 3) : 1); g.stroke(); } g.globalAlpha = 1;
      this.gloss(g, CX - 40, CY - 48, 0.75 * clamp(avg * 1.4));
    }
    g.beginPath(); this.loop(g, out); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
    // a soft glow marks the edge that is still loose
    if (this.phase === 'pull' && !this.grab) { const p = 0.35 + 0.3 * Math.sin(this.t * 4); g.lineCap = 'round'; g.lineWidth = 7; for (let i = 0; i < N; i++) { const h = Math.max(this.held[i], this.held[(i + 1) % N]); if (h > 0.55) continue; g.strokeStyle = `rgba(255,127,165,${p * (1 - h / 0.55)})`; g.beginPath(); g.moveTo(...this.pt(i, out(i) - 5)); g.lineTo(...this.pt(i + 1, out((i + 1) % N) - 5)); g.stroke(); } }
  }
  private knot(g: G) {
    const k = clamp(this.pinch), r = lerp(19, 11, k); shadow(g, CX + 1, CY + 7, r * 1.5, r * 1.3, 0.22); ell(g, CX, CY - 2, r, r * 0.94, ball(g, CX - 2, CY - 6, r * 1.3, r * 1.3, lite(this.c, 0.2)), 'rgba(107,74,90,.75)', 2);
    g.strokeStyle = 'rgba(150,85,110,.55)'; g.lineWidth = 1.8; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + k * 2.6; g.beginPath(); g.moveTo(CX + Math.cos(a) * 2, CY - 2 + Math.sin(a) * 2); g.quadraticCurveTo(CX + Math.cos(a + 0.5 + k) * r * 0.6, CY - 2 + Math.sin(a + 0.5 + k) * r * 0.6, CX + Math.cos(a + 0.8 + k) * r * 0.92, CY - 2 + Math.sin(a + 0.8 + k) * r * 0.88); g.stroke(); }
  }
  /** the closed ball; rough 1 = fresh from the hand, 0 = perfectly round */
  private body(g: G, rough: number, lift: number, sx: number) {
    const l = this.lean, sq = l.sq * 0.12 + Math.hypot(l.x, l.y) * 0.004, r = 86, y0 = CY - lift; shadow(g, CX + 4, CY + 58, 92 * (1 - lift / 300), 34 * (1 - lift / 300), 0.3 - lift * 0.0012);
    g.save(); g.translate(CX + l.x, y0 + l.y * 0.7 + sq * 40); g.transform(1, 0, -l.x * 0.008, 1, 0, 0); g.scale(sx * (1 + sq), 1 - sq);
    const path = () => { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, q = r * (1 + rough * (0.034 * Math.cos(a * 3 + 0.6) + 0.02 * Math.cos(a * 5 + 2))); g.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.9); } g.closePath(); };
    path(); g.fillStyle = ball(g, -6, -12, r * 1.35, r * 1.3, lite(this.c, 0.2)); g.fill(); g.save(); g.clip(); g.translate(-CX, -CY); this.blush(g, 66, 0.2); g.translate(CX, CY);
    for (const [x, y, z] of this.dents) { if (z < 0.08) continue; const a = rough * 0.42 * clamp(z * 1.6), X = x * r * 0.92, Y = y * r * 0.83, w = 17 * (0.45 + z * 0.55); const k = g.createRadialGradient(X, Y, 1, X, Y, w); k.addColorStop(0, `rgba(180,105,130,${a})`); k.addColorStop(1, 'rgba(180,105,130,0)'); g.fillStyle = k; g.beginPath(); g.arc(X, Y, w, 0, TAU); g.fill(); }
    const k = g.createLinearGradient(0, r * 0.2, 0, r); k.addColorStop(0, 'rgba(190,120,140,0)'); k.addColorStop(1, 'rgba(190,120,140,.3)'); g.fillStyle = k; g.fillRect(-r * 1.2, 0, r * 2.4, r * 1.2); g.restore();
    path(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); this.gloss(g, -30, -38, 0.55 + 0.4 * (1 - rough)); g.restore();
  }
  draw(g: G) {
    counterTop(g, '#fbe3ea'); g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 44; i++) { const a = i * 2.4, r = 118 + (i * 37) % 52; g.beginPath(); g.arc(CX + Math.cos(a) * r, CY + Math.sin(a) * r * 0.95, 1.5 + (i % 4) * 0.8, 0, TAU); g.fill(); }
    if (this.phase === 'pull') {
      this.sheet(g); if (this.grab) { const { a } = this.grab, i = Math.round((a + TAU) / TAU * N) % N, [x, y] = this.pt(i, this.rim(this.m[i]) + 4); paw(g, x + Math.cos(a) * 13, y + Math.sin(a) * 13, 1.25, a - 1.57); }
    } else if (this.phase === 'pinch') {
      this.sheet(g); this.knot(g); const s = this.on ? 0 : 7 + Math.sin(this.t * 4) * 3; paw(g, CX - 25 - s, CY + 2, 1.2, 0.5); paw(g, CX + 25 + s, CY + 2, 1.2, -0.5);
    } else if (this.phase === 'flip') {
      // it is already round, so turning it over never makes it thin: the seam simply rolls out of sight
      const k = this.k, lift = Math.sin(k * Math.PI) * 74, w = 1 - Math.sin(k * Math.PI) * 0.1, under = clamp((k - 0.3) / 0.35);
      if (under < 1) { g.save(); g.translate(CX, CY - lift - under * 4); g.scale(w, 1 - under * 0.05); g.translate(-CX, -CY); this.sheet(g); this.knot(g); g.restore(); }
      if (under > 0) { g.globalAlpha = under; this.body(g, clamp((k - 0.65) / 0.35), lift, w); g.globalAlpha = 1; }
    } else {
      this.body(g, 1 - this.smooth, 0, 1); if (this.phase === 'roll' && this.on) { const x = clamp(this.hand.x, CX - 70, CX + 70), y = clamp(this.hand.y, CY - 64, CY + 56); paw(g, x - 17, y, 1.35, -0.25); paw(g, x + 17, y, 1.35, 0.25); }
    }
    this.bits.draw(g);
  }
}
