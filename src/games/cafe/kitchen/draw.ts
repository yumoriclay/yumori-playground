/** Canvas drawing helpers for the kitchen: soft storybook outlines with real shading. */
export const W = 360;
export const H = 400;
export const INK = '#6b4a5a';
export type RGB = [number, number, number];
export type G = CanvasRenderingContext2D;

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const TAU = Math.PI * 2;
const cache = new Map<string, RGB>();
export function rgb(c: string): RGB {
  let v = cache.get(c);
  if (!v) { const n = parseInt(c.slice(1), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; cache.set(c, v); }
  return v;
}
const hex2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
export const hex = (c: RGB) => `#${hex2(c[0])}${hex2(c[1])}${hex2(c[2])}`;
export const mixc = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hex([lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)]); };
export const lite = (c: string, t = 0.35) => mixc(c, '#ffffff', t);
export const dark = (c: string, t = 0.22) => mixc(c, '#5a2f2a', t);
/** raw → golden → burnt */
export const browned = (raw: string, gold: string, d: number) => (d < 0.7 ? mixc(raw, gold, clamp(d / 0.7)) : d < 0.88 ? gold : mixc(gold, '#5b3a2c', clamp((d - 0.88) / 0.25)));

export function ell(g: G, x: number, y: number, rx: number, ry: number, fill?: string | CanvasGradient, stroke: string | null = INK, lw = 2.5) {
  g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
export function rr(g: G, x: number, y: number, w: number, h: number, r: number | number[], fill?: string | CanvasGradient, stroke: string | null = INK, lw = 2.5) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
/** a ball lit from the top left */
export function ball(g: G, x: number, y: number, rx: number, ry: number, c: string, r0 = 1) {
  const k = g.createRadialGradient(x - rx * 0.35, y - ry * 0.4, 1, x, y, Math.max(rx, ry) * 1.1 * r0);
  k.addColorStop(0, lite(c, 0.6)); k.addColorStop(0.45, c); k.addColorStop(1, dark(c, 0.24));
  return k;
}
export const vgrad = (g: G, y0: number, y1: number, ...cs: string[]) => { const k = g.createLinearGradient(0, y0, 0, y1); cs.forEach((c, i) => k.addColorStop(i / (cs.length - 1), c)); return k; };
export const hgrad = (g: G, x0: number, x1: number, ...cs: string[]) => { const k = g.createLinearGradient(x0, 0, x1, 0); cs.forEach((c, i) => k.addColorStop(i / (cs.length - 1), c)); return k; };
export function shadow(g: G, x: number, y: number, rx: number, ry: number, a = 0.2) {
  const k = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  k.addColorStop(0, `rgba(120,70,90,${a})`); k.addColorStop(0.7, `rgba(120,70,90,${a * 0.6})`); k.addColorStop(1, 'rgba(120,70,90,0)');
  g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = k; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
}
export function text(g: G, s: string, x: number, y: number, size = 15, color = INK, halo = true) {
  g.font = `600 ${size}px Fredoka, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (halo) { g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineJoin = 'round'; g.strokeText(s, x, y); }
  g.fillStyle = color; g.fillText(s, x, y);
}

/** the counter: warm wood seen from above, or a tiled wall with a worktop from the side */
export function counterTop(g: G, tone = '#f6dcb8') {
  g.fillStyle = tone; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(190,120,70,.07)'; g.fillRect(0, i * 80, W, 80);
    g.fillStyle = 'rgba(160,95,60,.16)'; g.fillRect(0, i * 80, W, 1.5);
    g.strokeStyle = 'rgba(160,95,60,.09)'; g.lineWidth = 1.4;
    for (let k = 0; k < 3; k++) { const y = i * 80 + 18 + k * 22; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(110, y + (k - 1) * 9, 230, y - 8 + i, W, y + 4); g.stroke(); }
  }
  const k = g.createRadialGradient(W / 2, H * 0.4, 60, W / 2, H / 2, 320);
  k.addColorStop(0, 'rgba(255,255,255,.3)'); k.addColorStop(1, 'rgba(190,110,90,.14)'); g.fillStyle = k; g.fillRect(0, 0, W, H);
}
export function sideView(g: G, tableY = 320, wall = '#fbe7ef') {
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3;
  for (let y = 0; y < tableY; y += 44) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (y / 44) % 2 ? 0 : 36; x < W; x += 72) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 44); g.stroke(); } }
  g.fillStyle = vgrad(g, 0, tableY, 'rgba(255,255,255,.55)', 'rgba(255,255,255,0)'); g.fillRect(0, 0, W, tableY);
  g.fillStyle = vgrad(g, tableY, H, '#f4d3a6', '#e7b983'); g.fillRect(0, tableY, W, H - tableY);
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, tableY, W, 4);
}

/** a ceramic bowl seen from above; draw its contents in between */
export function bowlBack(g: G, x: number, y: number, r: number, c = '#e6def6') {
  shadow(g, x + 6, y + 14, r * 1.24, r * 1.2, 0.26);
  const k = g.createLinearGradient(x - r, y - r, x + r, y + r);
  k.addColorStop(0, '#ffffff'); k.addColorStop(0.5, c); k.addColorStop(1, dark(c, 0.16));
  ell(g, x, y, r * 1.13, r * 1.13, k);
  const q = g.createLinearGradient(x - r, y - r, x + r, y + r);
  q.addColorStop(0, dark(c, 0.2)); q.addColorStop(1, '#ffffff');
  ell(g, x, y, r * 1.03, r * 1.03, q, null);
}
export function bowlGloss(g: G, x: number, y: number, r: number) {
  const k = g.createRadialGradient(x, y, r * 0.72, x, y, r);
  k.addColorStop(0, 'rgba(110,60,80,0)'); k.addColorStop(1, 'rgba(110,60,80,.24)');
  ell(g, x, y, r, r, k, null);
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.arc(x, y, r * 1.08, 3.5, 4.4); g.stroke();
}

/* ─── tools ─── */
export type Tool = 'whisk' | 'spatula' | 'spoon' | 'chopsticks';
/** lean of a tool whose handle stays near the hand while its tip travels */
export const wrist = (x: number, y: number, v = 0) => clamp(Math.atan2(80 - x * 0.55, 112 + y * 0.55) - 0.6 + clamp(v * 0.02, -0.14, 0.14), -0.65, 0.65);
const grip = (g: G, y: number) => { ell(g, 1, y, 15, 12, '#fff5e8', INK, 2.4); ell(g, -3, y - 4, 6, 3, 'rgba(255,255,255,.95)', null); g.strokeStyle = 'rgba(107,74,90,.55)'; g.lineWidth = 1.8; for (const k of [-4, 1, 6]) { g.beginPath(); g.moveTo(-9, y + k); g.lineTo(-4, y + k); g.stroke(); } };
export function tool(g: G, t: Tool, x: number, y: number, a = 0, dip = '') {
  g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
  g.save(); g.translate(10, 14); g.globalAlpha = 0.16; g.strokeStyle = '#5a2f2a'; g.lineWidth = 14; g.beginPath(); g.moveTo(0, 0); g.lineTo(62, -92); g.stroke(); g.restore();
  g.rotate(0.6 + a);
  const wood = hgrad(g, -7, 7, '#f0c48f', '#d99f63');
  if (t === 'whisk') {
    g.strokeStyle = INK; g.lineWidth = 4.6;
    const loops = [-22, -12, 0, 12, 22];
    const wire = () => loops.forEach((k) => { g.beginPath(); g.moveTo(0, -56); g.bezierCurveTo(k * 1.7, -38, k * 1.35, 12, 0, 13); g.stroke(); });
    wire(); g.strokeStyle = '#dfe6f2'; g.lineWidth = 2.2; wire();
    if (dip) { g.fillStyle = dip; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(0, 2, 15, 12, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
    rr(g, -7, -136, 14, 82, 7, wood); rr(g, -8, -64, 16, 11, 4, '#ff9fbd');
  } else if (t === 'spatula') {
    rr(g, -6, -140, 12, 98, 6, wood);
    g.beginPath(); g.moveTo(-17, -46); g.lineTo(17, -46); g.lineTo(19, 6); g.quadraticCurveTo(4, 20, -19, 13); g.closePath();
    g.fillStyle = hgrad(g, -18, 18, '#ffc2d6', '#ff8fb1'); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
    if (dip) { g.fillStyle = dip; g.globalAlpha = 0.9; g.beginPath(); g.ellipse(0, 7, 17, 9, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
  } else if (t === 'chopsticks') {
    for (const k of [-6, 6]) { g.save(); g.rotate(k * 0.012); rr(g, k - 3, -140, 6, 150, 3, hgrad(g, k - 3, k + 3, '#d98a74', '#a85a4c')); g.restore(); }
  } else {
    rr(g, -5, -140, 10, 120, 5, wood); ell(g, 0, 0, 19, 24, ball(g, 0, 0, 19, 24, '#e9b57c')); ell(g, 0, 2, 13, 17, dip || '#d9a066', null);
  }
  grip(g, -112); g.restore();
}

/** a rope of piped cream along points; ridged like a star nozzle */
export function rope(g: G, pts: { x: number; y: number; r: number }[], c: string) {
  const lo = dark(c, 0.16), hi = lite(c, 0.75);
  g.fillStyle = INK; for (const p of pts) { g.beginPath(); g.arc(p.x, p.y, p.r + 1.6, 0, TAU); g.fill(); }
  pts.forEach((p, i) => {
    g.fillStyle = i % 5 === 0 ? lo : c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
    if (i % 5 !== 0) { g.fillStyle = hi; g.globalAlpha = 0.5; g.beginPath(); g.arc(p.x - p.r * 0.32, p.y - p.r * 0.36, p.r * 0.4, 0, TAU); g.fill(); g.globalAlpha = 1; }
  });
}
/** one piped dollop with swirling ridges */
export function dollop(g: G, x: number, y: number, r: number, c: string) {
  if (r < 1) return;
  shadow(g, x + 2, y + r * 0.35, r * 1.2, r * 1.05, 0.22);
  ell(g, x, y, r, r * 0.94, ball(g, x, y, r, r, c), INK, 2);
  g.strokeStyle = dark(c, 0.2); g.lineWidth = Math.max(1, r * 0.09); g.lineCap = 'round'; g.globalAlpha = 0.55;
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.8); g.quadraticCurveTo(x + Math.cos(a + 0.7) * r * 0.6, y + Math.sin(a + 0.7) * r * 0.56, x + Math.cos(a + 1.5) * r * 0.14, y + Math.sin(a + 1.5) * r * 0.14); g.stroke(); }
  g.globalAlpha = 1; ell(g, x - r * 0.3, y - r * 0.36, r * 0.2, r * 0.13, 'rgba(255,255,255,.85)', null);
}
/** a stream of liquid from a spout down to a surface */
export function stream(g: G, x0: number, y0: number, x1: number, y1: number, w: number, c: string, t: number) {
  if (w < 0.4 || y1 <= y0) return;
  const side = (s: number, from: number, to: number, n = 9) => { for (let i = 0; i <= n; i++) { const k = lerp(from, to, i / n); const y = lerp(y0, y1, k); const x = lerp(x0, x1, Math.sqrt(k)) + Math.sin(k * 9 - t * 16) * 0.9 * k; g.lineTo(x + s * w * (0.62 - 0.24 * k), y); } };
  g.beginPath(); side(-1, 0, 1); side(1, 1, 0); g.closePath();
  g.strokeStyle = dark(c, 0.3); g.lineWidth = 2; g.stroke(); g.fillStyle = c; g.fill();
  g.beginPath(); g.moveTo(x0 - w * 0.2, y0); g.quadraticCurveTo(lerp(x0, x1, 0.8) - w * 0.15, lerp(y0, y1, 0.4), x1 - w * 0.12, y1); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = Math.max(1, w * 0.16); g.stroke();
}
export function steam(g: G, x: number, y: number, t: number, a = 0.5, n = 3) {
  g.lineCap = 'round'; g.lineWidth = 7;
  for (let i = 0; i < n; i++) {
    const p = (t * 0.45 + i / n) % 1; g.strokeStyle = `rgba(255,255,255,${a * Math.sin(p * Math.PI)})`;
    const X = x + (i - (n - 1) / 2) * 24, Y = y - p * 70; g.beginPath(); g.moveTo(X, Y); g.bezierCurveTo(X - 12, Y - 12, X + 12, Y - 24, X + Math.sin(t + i) * 5, Y - 36); g.stroke();
  }
}

/* ─── particles ─── */
export interface Bit { x: number; y: number; vx: number; vy: number; r: number; c: string; life: number; g?: number; max?: number; kind?: 'puff' | 'star' | 'dot' }
export class Bits {
  a: Bit[] = [];
  add(b: Bit) { if (this.a.length < 160) { b.max = b.life; this.a.push(b); } }
  puff(x: number, y: number, c = '#ffffff', n = 7) { for (let i = 0; i < n; i++) this.add({ x: x + rnd(-10, 10), y: y + rnd(-4, 4), vx: rnd(-34, 34), vy: rnd(-34, -6), r: rnd(7, 15), c, life: rnd(0.5, 0.9), kind: 'puff' }); }
  spark(x: number, y: number, n = 6, c = '#ffd76a') { for (let i = 0; i < n; i++) { const a = rnd(0, TAU); this.add({ x, y, vx: Math.cos(a) * rnd(40, 120), vy: Math.sin(a) * rnd(40, 120), r: rnd(3, 6), c, life: rnd(0.35, 0.7), kind: 'star' }); } }
  splash(x: number, y: number, c: string, n = 6, p = 90) { for (let i = 0; i < n; i++) this.add({ x, y, vx: rnd(-p * 0.7, p * 0.7), vy: rnd(-p * 1.7, -p * 0.5), r: rnd(2, 4.5), c, life: rnd(0.3, 0.6), g: 480 }); }
  step(dt: number) { this.a = this.a.filter((b) => { b.life -= dt; b.vy += (b.g ?? 0) * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.kind === 'puff') { b.vx *= 0.96; b.vy *= 0.96; b.r += dt * 14; } return b.life > 0; }); }
  draw(g: G) {
    for (const b of this.a) {
      const k = clamp(b.life / (b.max || 1)); g.globalAlpha = b.kind === 'puff' ? k * 0.55 : Math.min(1, k * 2); g.fillStyle = b.c;
      if (b.kind === 'star') { g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? b.r * 0.4 : b.r * 1.3, a = i / 8 * TAU; g.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); } g.fill(); } else { g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
  }
}

/* ─── the dish from above, for spreading, dusting and garnishing ─── */
export type TopKind = 'tart' | 'cake' | 'ramekin' | 'cup' | 'cupcake' | 'dish' | 'plate' | 'crepe' | 'soup' | 'toast' | 'omelette' | 'eclairs' | 'donuts' | 'madeleines' | 'puffs' | 'sheet' | 'dome' | 'glass';
/** radius of the usable surface per kind (x, y) */
export const topArea = (k: TopKind): [number, number] => ({ tart: [104, 104], cake: [108, 108], ramekin: [98, 98], cup: [96, 96], cupcake: [84, 84], dish: [128, 92], plate: [100, 100], crepe: [116, 116], soup: [96, 96], toast: [84, 78], omelette: [110, 64], eclairs: [112, 86], donuts: [112, 92], madeleines: [108, 92], puffs: [110, 92], sheet: [134, 104], dome: [78, 78], glass: [78, 78] } as Record<TopKind, [number, number]>)[k];
export const CX = W / 2;
export const CY = 196;
export function plate(g: G, r = 142) {
  shadow(g, CX + 4, CY + 14, r * 1.12, r * 1.08, 0.24);
  const k = g.createLinearGradient(CX - r, CY - r, CX + r, CY + r); k.addColorStop(0, '#fff'); k.addColorStop(1, '#efe6f4');
  ell(g, CX, CY, r, r, k); ell(g, CX, CY, r * 0.83, r * 0.83, '#fffdfb', 'rgba(190,160,190,.4)', 2);
  g.strokeStyle = '#ffc2d6'; g.lineWidth = 3; g.beginPath(); g.arc(CX, CY, r * 0.92, 0, TAU); g.stroke();
}
const crust = '#e9b36c';
export function dishTop(g: G, kind: TopKind, c: string, c2 = crust) {
  const [rx, ry] = topArea(kind);
  if (kind === 'tart') {
    plate(g); g.beginPath();
    for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU, r = 121 + Math.cos(a * 24) * 3.4; g.lineTo(CX + Math.cos(a) * r, CY + Math.sin(a) * r); }
    g.closePath(); const k = g.createRadialGradient(CX, CY, 98, CX, CY, 125); k.addColorStop(0, dark(c2, 0.15)); k.addColorStop(0.5, lite(c2, 0.2)); k.addColorStop(1, dark(c2, 0.1)); g.fillStyle = k; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
    ell(g, CX, CY, rx, ry, ball(g, CX, CY, rx * 1.5, ry * 1.5, c), dark(c, 0.3), 2);
  } else if (kind === 'cake' || kind === 'dome') {
    plate(g); ell(g, CX, CY + 12, rx + 4, ry + 4, dark(c2, 0.08)); ell(g, CX, CY, rx + 4, ry + 4, ball(g, CX, CY, rx * 1.6, ry * 1.6, c));
  } else if (kind === 'ramekin') {
    plate(g, 134); ell(g, CX, CY, 116, 116, ball(g, CX, CY, 170, 170, '#fff4ee')); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; g.strokeStyle = 'rgba(190,140,150,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(CX + Math.cos(a) * 110, CY + Math.sin(a) * 110); g.lineTo(CX + Math.cos(a) * 115, CY + Math.sin(a) * 115); g.stroke(); }
    ell(g, CX, CY, rx, ry, ball(g, CX, CY, rx * 1.7, ry * 1.7, c), dark(c, 0.3), 2);
  } else if (kind === 'cup' || kind === 'soup') {
    plate(g); if (kind === 'cup') { g.strokeStyle = INK; g.lineWidth = 19; g.beginPath(); g.arc(CX + 116, CY + 12, 24, -1.7, 1.7); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 14; g.stroke(); }
    ell(g, CX, CY, 112, 112, ball(g, CX, CY, 170, 170, '#fffaf6')); ell(g, CX, CY, rx + 5, ry + 5, '#e9dcea', null); ell(g, CX, CY, rx, ry, ball(g, CX, CY, rx * 1.8, ry * 1.8, c), dark(c, 0.3), 2);
  } else if (kind === 'glass') {
    shadow(g, CX + 5, CY + 14, 106, 104, 0.24); ell(g, CX, CY, 96, 96, 'rgba(225,240,250,.85)'); ell(g, CX, CY, rx + 6, ry + 6, 'rgba(255,255,255,.8)', null); ell(g, CX, CY, rx, ry, ball(g, CX, CY, rx * 1.8, ry * 1.8, c), dark(c, 0.25), 2);
  } else if (kind === 'cupcake') {
    plate(g, 134); g.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r = i % 2 ? 106 : 97; g.lineTo(CX + Math.cos(a) * r, CY + Math.sin(a) * r); } g.closePath(); g.fillStyle = ball(g, CX, CY, 150, 150, c2); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); ell(g, CX, CY, rx + 4, ry + 4, ball(g, CX, CY, 130, 130, c), dark(c, 0.3), 2);
  } else if (kind === 'dish' || kind === 'sheet') {
    shadow(g, CX + 5, CY + 14, rx * 1.36, ry * 1.42, 0.24); rr(g, CX - rx - 16, CY - ry - 16, rx * 2 + 32, ry * 2 + 32, 26, vgrad(g, CY - ry, CY + ry, '#fff', kind === 'sheet' ? '#d9dee8' : '#f1e4ec')); rr(g, CX - rx, CY - ry, rx * 2, ry * 2, 16, ball(g, CX, CY, rx * 1.8, ry * 2.2, c), dark(c, 0.3), 2);
  } else if (kind === 'crepe') {
    plate(g); ell(g, CX, CY, rx, ry, ball(g, CX, CY, rx * 1.7, ry * 1.7, c), dark(c, 0.35), 2); g.fillStyle = 'rgba(190,110,50,.16)'; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 104; g.beginPath(); g.arc(CX + Math.cos(a) * r, CY + Math.sin(a) * r, 4 + (i * 7) % 6, 0, TAU); g.fill(); }
  } else if (kind === 'toast') {
    plate(g); g.beginPath(); g.moveTo(CX - 82, CY + 82); g.lineTo(CX - 82, CY - 26); g.bezierCurveTo(CX - 122, CY - 96, CX - 40, CY - 104, CX, CY - 84); g.bezierCurveTo(CX + 40, CY - 104, CX + 122, CY - 96, CX + 82, CY - 26); g.lineTo(CX + 82, CY + 82); g.quadraticCurveTo(CX, CY + 92, CX - 82, CY + 82); g.closePath(); g.fillStyle = ball(g, CX, CY, 160, 160, c); g.fill(); g.strokeStyle = '#c98644'; g.lineWidth = 10; g.stroke(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
  } else if (kind === 'omelette') {
    plate(g); g.beginPath(); g.moveTo(CX - 118, CY); g.bezierCurveTo(CX - 70, CY - 92, CX + 70, CY - 92, CX + 118, CY); g.bezierCurveTo(CX + 70, CY + 92, CX - 70, CY + 92, CX - 118, CY); g.fillStyle = ball(g, CX, CY, 150, 110, c); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
  } else if (kind === 'plate') plate(g);
  else {
    plate(g, 146);
    const spots = kind === 'eclairs' ? [[0, -58], [0, 0], [0, 58]] : kind === 'donuts' ? [[-52, -42], [52, -42], [0, 48]] : kind === 'puffs' ? [[-54, -40], [54, -40], [0, 46]] : [[-56, -44], [56, -44], [-56, 46], [56, 46]];
    for (const [dx, dy] of spots) {
      const x = CX + dx, y = CY + dy;
      if (kind === 'eclairs') { rr(g, x - 92, y - 21, 184, 44, 22, ball(g, x, y, 130, 40, c2)); rr(g, x - 82, y - 18, 164, 27, 14, vgrad(g, y - 18, y + 9, lite(c, 0.35), c), dark(c, 0.3), 2); }
      else if (kind === 'donuts') { ell(g, x, y + 4, 47, 45, ball(g, x, y, 60, 60, c2)); ell(g, x, y, 42, 39, ball(g, x, y, 70, 70, c), dark(c, 0.3), 2); ell(g, x, y, 13, 12, '#fffdfb'); }
      else if (kind === 'puffs') { ell(g, x, y, 44, 42, ball(g, x, y, 62, 62, c2)); g.strokeStyle = 'rgba(160,95,50,.4)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + (i - 1) * 15, y - 2 + i * 5, 13, 3.6 + i * 0.5, 5.2 + i * 0.4); g.stroke(); } }
      else madeleine(g, x, y, 1, c2);
    }
  }
}
export function madeleine(g: G, x: number, y: number, s: number, c: string) {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(-9, 38); g.lineTo(9, 38);
  for (let i = 0; i <= 6; i++) { const a = 0.5 - i / 6 * (Math.PI + 1); g.quadraticCurveTo(Math.cos(a + 0.33) * 46, Math.sin(a + 0.33) * 44 - 4, Math.cos(a) * 40, Math.sin(a) * 38 - 4); } g.closePath();
  g.fillStyle = ball(g, 0, -4, 52, 52, c); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); g.strokeStyle = dark(c, 0.2); g.lineWidth = 2.5;
  for (let i = 1; i < 6; i++) { const a = 0.3 - i / 6 * (Math.PI + 0.6); g.beginPath(); g.moveTo(0, 32); g.quadraticCurveTo(Math.cos(a) * 18, Math.sin(a) * 14 + 6, Math.cos(a) * 34, Math.sin(a) * 32 - 4); g.stroke(); } g.restore();
}
