/**
 * Pouring that behaves: a vessel tips towards its lip, what is inside stays
 * level, leaves over that lip and falls in an arc until it lands on something.
 */
import { INK, TAU, clamp, dark, ell, lerp, lite, vgrad, type G } from './draw';

export const LIQUID = new Set(['milk', 'cream', 'honey', 'water', 'soda', 'caramel', 'ketchup', 'vanilla', 'yuzu', 'lemon', 'tea', 'coffee', 'custard', 'condensed', 'syrup']);
export const POWDER = new Set(['flour', 'sugar', 'cocoa', 'matcha', 'mochiFlour', 'rice', 'almond', 'cinnamon', 'taro', 'brownSugar']);

const GRAVITY = 1500;
interface Drop { x: number; y: number; vx: number; vy: number; w: number; q: number; link: boolean; dead: boolean }

/** A falling ribbon of liquid. Its head has to travel down, its tail falls away. */
export class Jet {
  pts: Drop[] = [];
  private open = false;
  color = '#ffffff';
  get busy() { return this.pts.length > 0; }
  /** one frame of flow leaving the lip; q = how much leaves */
  emit(x: number, y: number, vx: number, w: number, c: string, q: number) {
    this.color = c;
    this.pts.push({ x, y, vx, vy: 26, w, q, link: this.open, dead: false });
    this.open = true;
  }
  stop() { this.open = false; }
  /** floor(x, y) = height of what lies below; land is told what arrives there */
  step(dt: number, floor: (x: number, y: number) => number, land: (x: number, q: number, y: number) => void) {
    this.pts = this.pts.filter((p) => !p.dead);
    for (const p of this.pts) {
      p.vy += GRAVITY * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const f = floor(p.x, p.y);
      if (p.y >= f) { p.y = f; p.dead = true; land(p.x, p.q, f); }
    }
    if (this.pts.length && this.pts[0].dead && this.pts.length > 1 && !this.pts[1].link) this.pts[0].dead = true;
  }
  draw(g: G) {
    const run: Drop[] = [];
    const wide = (p: Drop) => Math.max(1, p.w * Math.sqrt(90 / (90 + Math.max(0, p.vy - 26) * 0.55)));
    const flush = () => {
      if (run.length === 1) { ell(g, run[0].x, run[0].y, wide(run[0]) * 0.55, wide(run[0]) * 0.75, this.color, dark(this.color, 0.3), 1.4); }
      if (run.length > 1) {
        const n = run.map((_, i) => { const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)]; const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
        const path = () => { g.beginPath(); run.forEach((p, i) => g.lineTo(p.x + n[i][0] * wide(p) / 2, p.y + n[i][1] * wide(p) / 2)); for (let i = run.length - 1; i >= 0; i--) g.lineTo(run[i].x - n[i][0] * wide(run[i]) / 2, run[i].y - n[i][1] * wide(run[i]) / 2); g.closePath(); };
        path(); g.lineJoin = 'round'; g.strokeStyle = dark(this.color, 0.5); g.lineWidth = 3.4; g.stroke(); g.fillStyle = this.color; g.fill();
        const head = run[0]; if (!head.dead) ell(g, head.x, head.y, wide(head) * 0.62, wide(head) * 0.7, this.color, null);
        g.beginPath(); run.forEach((p) => g.lineTo(p.x - wide(p) * 0.14, p.y)); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.6; g.lineCap = 'round'; g.stroke();
      }
      run.length = 0;
    };
    for (const p of this.pts) { if (!p.link) flush(); run.push(p); }
    flush();
  }
}

/** Yumori's little round hand, holding whatever is being used */
export function paw(g: G, x: number, y: number, s = 1, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  ell(g, 0, 0, 15, 12.5, '#fff5e8', INK, 2.4); ell(g, -3, -4, 6, 3, 'rgba(255,255,255,.95)', null);
  g.strokeStyle = 'rgba(107,74,90,.55)'; g.lineWidth = 1.8; g.lineCap = 'round';
  for (const k of [-5, 1, 7]) { g.beginPath(); g.moveTo(k, 5); g.lineTo(k + 0.6, 10); g.stroke(); }
  g.restore();
}

export interface Bowl { x: number; y: number; r: number; tilt: number; dir: 1 | -1; left: number }
export type Inside = 'liquid' | 'powder' | 'pieces';
/** how far a bowl must lean before its contents reach the lip: nearly empty means nearly upside down */
export const leanFor = (left: number) => 0.42 + (1 - clamp(left)) * 1.2;
const turn = (b: Bowl, x: number, y: number): [number, number] => { const a = b.tilt * b.dir, c = Math.cos(a), s = Math.sin(a), Y = y - b.r * 0.4; return [b.x + x * c - Y * s, b.y + b.r * 0.4 + x * s + Y * c]; };
/** the lowest point of the rim: the only place anything may leave from */
export const lipOf = (b: Bowl) => turn(b, b.dir * b.r, 0);

/** a clear little bowl; its contents keep level while it leans */
export function tipBowl(g: G, b: Bowl, c: string, inside: Inside, o: { label?: () => void; piece?: (x: number, y: number, a: number, i: number) => void; pieces?: number } = {}) {
  const { r } = b, d = r * 0.98;
  const shape = () => { g.beginPath(); g.moveTo(-r, 0); g.bezierCurveTo(-r * 0.97, d * 0.72, -r * 0.55, d, 0, d); g.bezierCurveTo(r * 0.55, d, r * 0.97, d * 0.72, r, 0); };
  const a = b.tilt * b.dir, [lx, ly] = lipOf(b), [ox] = turn(b, -b.dir * b.r, 0);
  const into = () => { g.translate(b.x, b.y + r * 0.4); g.rotate(a); g.translate(0, -r * 0.4); };
  g.save(); into(); ell(g, 0, 0, r, r * 0.2, 'rgba(255,255,255,.75)', INK, 2.2); shape(); g.fillStyle = 'rgba(232,242,255,.72)'; g.fill(); g.restore();
  if (b.left > 0.004) {
    g.save(); g.save(); into(); shape(); g.closePath(); g.restore();
    g.clip();
    const k = clamp(b.tilt / leanFor(b.left)); const kk = k * k * (3 - 2 * k);
    const rest = b.y + d * (0.24 + (1 - b.left) * 0.7);
    if (inside === 'pieces') {
      const n = Math.ceil(b.left * (o.pieces ?? 3) - 0.001);
      for (let i = 0; i < n; i++) { const w = (i - (n - 1) / 2) * r * 0.5; const [px, py] = turn(b, lerp(w, b.dir * r * (0.62 - i * 0.34), kk), lerp(d * 0.62 - Math.abs(w) * 0.2, d * (0.24 + i * 0.12), kk)); o.piece?.(px, py, a + i * 0.6, i); }
    } else {
      const heap = inside === 'powder' ? 1 : 0, y0 = lerp(rest, ly + 1.5, kk), slope = heap * 0.42 * kk * -b.dir;
      const x0 = Math.min(lx, ox, b.x - r) - 4, x1 = Math.max(lx, ox, b.x + r) + 4;
      const top = (x: number) => y0 + (x - lx) * slope * -1 * (kk ? 1 : 0) - heap * (1 - kk) * Math.max(0, 1 - ((x - b.x) / r) ** 2) * r * 0.42 * b.left;
      g.beginPath(); g.moveTo(x0, b.y + r * 2.4); for (let i = 0; i <= 14; i++) { const x = lerp(x0, x1, i / 14); g.lineTo(x, top(x)); } g.lineTo(x1, b.y + r * 2.4); g.closePath();
      g.fillStyle = vgrad(g, y0 - r * 0.3, y0 + d, lite(c, 0.25), dark(c, 0.1)); g.fill();
      g.beginPath(); for (let i = 0; i <= 14; i++) { const x = lerp(x0, x1, i / 14); g.lineTo(x, top(x) + 1.5); } g.strokeStyle = heap ? dark(c, 0.18) : 'rgba(255,255,255,.85)'; g.lineWidth = heap ? 1.6 : 3; g.stroke();
    }
    g.restore();
  }
  g.save(); into(); shape(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
  g.beginPath(); g.moveTo(-r * 0.78, d * 0.24); g.quadraticCurveTo(-r * 0.66, d * 0.66, -r * 0.34, d * 0.84); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4; g.lineCap = 'round'; g.stroke();
  o.label?.(); g.restore();
}

/** a glass jug that turns around its spout; (0,0) is the spout, its body lies to the left */
export function tipJug(g: G, x: number, y: number, tilt: number, left: number, c: string, flowing: number) {
  const a = tilt; g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.arc(-88, 42, 21, 1.7, 4.6); g.strokeStyle = INK; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#ffc2d6'; g.lineWidth = 7; g.stroke();
  const body = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(-17, 6); g.lineTo(-80, 4); g.bezierCurveTo(-90, 40, -90, 62, -78, 84); g.lineTo(-22, 84); g.bezierCurveTo(-9, 60, -13, 34, -9, 13); g.closePath(); };
  body(); g.fillStyle = 'rgba(240,248,255,.9)'; g.fill(); g.save(); body(); g.clip(); g.rotate(-a);
  // level contents: they climb to the spout before the first drop leaves
  const bottom = Math.max(...[[-78, 84], [-22, 84], [-80, 4]].map(([p, q]) => p * Math.sin(a) + q * Math.cos(a)));
  const s = lerp(lerp(bottom, 22, clamp(left)), 1.5, flowing); g.fillStyle = vgrad(g, s, s + 80, lite(c, 0.2), dark(c, 0.08)); g.fillRect(-200, s, 300, 240); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(-200, s, 300, 3); g.restore();
  body(); g.strokeStyle = INK; g.lineWidth = 2.6; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-72, 22); g.quadraticCurveTo(-76, 44, -70, 66); g.stroke();
  paw(g, -106, 42, 0.95, -1.2); g.restore();
}

/** water-like surface of n columns that ripples where something lands */
export class Ripple {
  s: Float32Array; private v: Float32Array;
  constructor(readonly n = 29) { this.s = new Float32Array(n); this.v = new Float32Array(n); }
  hit(k: number, p: number) { const i = clamp(Math.round(k * (this.n - 1)), 1, this.n - 2); this.v[i] += p; this.v[i - 1] += p * 0.5; this.v[i + 1] += p * 0.5; }
  step(dt: number) { const { s, v, n } = this; const q = Math.min(dt, 0.02); for (let i = 0; i < n; i++) { v[i] += ((s[Math.max(0, i - 1)] + s[Math.min(n - 1, i + 1)] - 2 * s[i]) * 200 - s[i] * 30) * q; v[i] *= Math.exp(-q * 2.4); } for (let i = 0; i < n; i++) s[i] = clamp(s[i] + v[i] * q, -10, 10); }
  at(k: number) { return this.s[clamp(Math.round(k * (this.n - 1)), 0, this.n - 1)]; }
}

/** What has been tipped into a clear bowl: powders lie in layers and slide, liquid finds its level. */
export class Pile {
  readonly n = 30; readonly dx: number; private base: number[];
  layers: { c: string; h: Float32Array }[] = [];
  vol = 0; tone = '#ffffff'; level: number; wave = new Ripple(30);
  constructor(readonly cx: number, readonly w: number, readonly rim: number, readonly bottom: number) { this.dx = w * 2 / this.n; this.base = Array.from({ length: this.n }, (_, i) => { const k = Math.abs((i + 0.5) / this.n * 2 - 1); return bottom - (bottom - rim) * k ** 3.4; }); this.level = bottom; }
  private col(x: number) { return clamp(Math.floor((x - this.cx + this.w) / this.dx), 0, this.n - 1); }
  private solid(i: number) { let y = this.base[i]; for (const l of this.layers) y -= l.h[i]; return y; }
  /** height of the top at x, dry or wet */
  top(x: number) { const y = this.solid(this.col(x)); return this.vol > 0 ? Math.min(y, this.level) : y; }
  powder(x: number, c: string, area: number) {
    let l = this.layers[this.layers.length - 1]; if (!l || l.c !== c) { l = { c, h: new Float32Array(this.n) }; this.layers.push(l); }
    l.h[this.col(x)] += area / this.dx;
  }
  liquid(x: number, c: string, area: number, mix: (a: string, b: string, t: number) => string) { this.tone = this.vol ? mix(this.tone, c, clamp(area / (this.vol + area))) : c; this.vol += area; this.wave.hit((x - this.cx + this.w) / (this.w * 2), 26); }
  step(dt: number) {
    const l = this.layers[this.layers.length - 1];
    if (l) for (let q = 0; q < 6; q++) for (let k = 0; k < this.n - 1; k++) {
      const i = q % 2 ? this.n - 2 - k : k, d = this.solid(i + 1) - this.solid(i), lim = this.dx * 0.52;
      if (d > lim) { const m = Math.min(l.h[i], (d - lim) * 0.4); l.h[i] -= m; l.h[i + 1] += m; } else if (d < -lim) { const m = Math.min(l.h[i + 1], (-d - lim) * 0.4); l.h[i + 1] -= m; l.h[i] += m; }
    }
    if (this.vol > 0) { let a = this.rim, b = this.bottom; for (let q = 0; q < 14; q++) { const y = (a + b) / 2; let v = 0; for (let i = 0; i < this.n; i++) v += Math.max(0, this.solid(i) - y) * this.dx; if (v > this.vol) a = y; else b = y; } this.level += (b - this.level) * Math.min(1, dt * 14); this.wave.step(dt); }
  }
  /** call inside the bowl's clip */
  draw(g: G) {
    const under = [...this.base]; const X = (i: number) => this.cx - this.w + (i + 0.5) * this.dx;
    for (const l of this.layers) {
      const y = under.map((u, i) => u - l.h[i]);
      g.beginPath(); g.moveTo(X(0) - 9, y[0]); y.forEach((v, i) => { const p = y[Math.max(0, i - 1)], q = y[Math.min(this.n - 1, i + 1)]; g.lineTo(X(i), (p + v * 2 + q) / 4); }); g.lineTo(X(this.n - 1) + 9, y[this.n - 1]); g.lineTo(X(this.n - 1) + 9, this.bottom + 8); for (let i = this.n - 1; i >= 0; i--) g.lineTo(X(i), under[i] + 1.5); g.lineTo(X(0) - 9, this.bottom + 8); g.closePath();
      g.fillStyle = vgrad(g, Math.min(...y), this.bottom, lite(l.c, 0.2), dark(l.c, 0.12)); g.fill(); g.strokeStyle = 'rgba(107,74,90,.32)'; g.lineWidth = 1.6; g.beginPath(); let on = false; y.forEach((v, i) => { if (l.h[i] > 0.8) { const p = y[Math.max(0, i - 1)], q = y[Math.min(this.n - 1, i + 1)], yy = (p + v * 2 + q) / 4; if (on) g.lineTo(X(i), yy); else g.moveTo(X(i), yy); on = true; } else on = false; }); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < this.n; i++) if (l.h[i] > 3) { g.beginPath(); g.arc(X(i) + (i * 7) % 5 - 2, y[i] + 3 + (i * 5) % 7, 1.1, 0, TAU); g.fill(); }
      y.forEach((v, i) => { under[i] = v; });
    }
    if (this.vol > 0) {
      const at = (x: number) => this.level + this.wave.at((x - this.cx + this.w) / (this.w * 2));
      g.globalAlpha = 0.86; g.beginPath(); g.moveTo(this.cx - this.w - 8, this.bottom + 8); for (let i = 0; i <= 40; i++) { const x = this.cx - this.w - 8 + i / 40 * (this.w * 2 + 16); g.lineTo(x, at(x)); } g.lineTo(this.cx + this.w + 8, this.bottom + 8); g.closePath(); g.fillStyle = vgrad(g, this.level, this.bottom, lite(this.tone, 0.2), dark(this.tone, 0.1)); g.fill(); g.globalAlpha = 1;
      g.beginPath(); for (let i = 0; i <= 40; i++) { const x = this.cx - this.w - 8 + i / 40 * (this.w * 2 + 16); g.lineTo(x, at(x) + 1.5); } g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.stroke();
      // powder that stands proud of the liquid
      g.save(); g.beginPath(); g.rect(this.cx - this.w - 9, this.rim - 40, this.w * 2 + 18, this.level - this.rim + 40); g.clip(); under.forEach((v, i) => { if (v < this.level - 2 && this.base[i] - v > 3) { g.fillStyle = this.layers[this.layers.length - 1].c; g.fillRect(X(i) - this.dx / 2 - 0.5, v, this.dx + 1, this.level - v); } }); g.restore();
    }
  }
}

/** a wooden counter-top puddle where something missed the bowl */
export function puddle(g: G, x: number, y: number, s: number, c: string) { if (s > 0.02) { ell(g, x, y, 12 + s * 26, 3 + s * 5, c, dark(c, 0.3), 1.5); ell(g, x - 4 - s * 6, y - 1, 5 + s * 5, 1.5, 'rgba(255,255,255,.8)', null); } }
