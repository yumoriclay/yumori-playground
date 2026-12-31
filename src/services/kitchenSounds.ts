/**
 * Stand-ins for Yumori's kitchen, used only until the real recordings
 * (foley.ts) have loaded. Every one is a short, soft
 * hit that belongs to one movement of the hand: nothing loops, so the kitchen
 * falls silent the moment the player stops. Noise is always band-limited and
 * brief, because long bright noise reads as radio static on a phone speaker.
 */
export const KITCHEN = [
  'slice', 'sliceSoft', 'whisk', 'whiskThick', 'stir', 'stirThin', 'glassTap', 'splat',
  'eggTap', 'eggOpen', 'plop', 'powder', 'glug', 'knock', 'softLand',
  'press', 'knead', 'slap', 'rollpin', 'cutter', 'squeeze', 'smear', 'scrape', 'brush', 'dollop',
  'shaker', 'sift', 'ice', 'clink', 'glassDown', 'pump', 'dip', 'drip',
  'ovenOpen', 'ovenClose', 'tray', 'ding', 'knob', 'flame', 'fry', 'fryOil', 'landPan', 'spatula', 'simmer', 'torch',
  'latch', 'machine', 'espresso', 'steam', 'gurgle', 'cocktail', 'slosh', 'rice', 'nori', 'fold',
] as const;
export type KitchenSound = (typeof KITCHEN)[number];

/** may be skipped when many sounds pile up: they come back a moment later anyway */
export const KITCHEN_LOW: KitchenSound[] = ['knead', 'whisk', 'whiskThick', 'stir', 'stirThin', 'powder', 'smear', 'brush', 'shaker', 'sift', 'fry', 'fryOil', 'simmer', 'torch', 'steam', 'drip'];

/** evens out the quiet, crumbly sounds so they are heard next to the music */
export const KITCHEN_GAIN: Partial<Record<KitchenSound, number>> = {
  slice: 1.15, sliceSoft: 1.3, whisk: 1.7, whiskThick: 1.4, eggOpen: 2.2, powder: 1.9, rollpin: 2.2, smear: 1.5, scrape: 3, brush: 2.6, shaker: 2.4,
  sift: 1.5, fry: 1.9, landPan: 1.6, spatula: 2.6, tray: 1.4, torch: 1.4, steam: 1.8, cocktail: 1.7, nori: 2.4, squeeze: 1.4, fold: 1.2, ding: 0.7, flame: 1.3,
};

export interface Kit {
  /** tone: Hz, delay, length, wave, gain, attack, release, slide-to Hz */
  v: (hz: number, dt: number, dur: number, type: OscillatorType, g: number, a?: number, r?: number, slide?: number) => void;
  /** noise: delay, length, Hz, gain, filter, sweep-to Hz, q, attack */
  nz: (dt: number, dur: number, hz: number, g: number, type?: BiquadFilterType, sweep?: number, q?: number, a?: number) => void;
  /** struck glass or metal: Hz, delay, gain, decay */
  ping: (hz: number, dt: number, g: number, d: number) => void;
  rnd: (a: number, b: number) => number;
}

export function playKitchen(name: KitchenSound, { v, nz, ping, rnd }: Kit) {
  /** a wooden or ceramic knock */
  const tok = (hz: number, dt: number, g: number) => { v(hz, dt, 0.03, 'triangle', g, 0.001, 0.035, hz * 0.62); nz(dt, 0.025, hz * 4, g * 0.7, 'bandpass', undefined, 1.4); };
  /** a rising bubble */
  const blip = (hz: number, dt: number, g: number, up = 1.7) => v(hz, dt, 0.05, 'sine', g, 0.004, 0.035, hz * up);
  /** dry crumbs: tiny separate clicks */
  const crumbs = (n: number, span: number, lo: number, hi: number, g: number) => { for (let i = 0; i < n; i++) nz((i / n) * span + rnd(0, span / n), rnd(0.012, 0.024), rnd(lo, hi), g * rnd(0.55, 1), 'bandpass', undefined, 2.4); };
  switch (name) {
    // ---- knife: the blade slides through, then meets the board ----
    case 'slice': nz(0, 0.1, 5200, 0.34, 'bandpass', 2300, 1.6, 0.025); nz(0.05, 0.05, 1500, 0.2, 'bandpass', 900, 1.2); tok(430, 0.1, 0.34); break;
    case 'sliceSoft': nz(0, 0.15, 2600, 0.24, 'bandpass', 1100, 1.4, 0.05); v(300, 0.03, 0.09, 'sine', 0.1, 0.02, 0.05, 210); tok(340, 0.15, 0.24); break;
    // ---- bowl ----
    case 'whisk': [0, 0.055].forEach((d, i) => { nz(d, 0.05, 3000 + i * 500, 0.17, 'bandpass', 2300, 2.4, 0.012); ping(rnd(2300, 2700), d, 0.022, 0.09); }); blip(rnd(420, 560), 0.02, 0.06, 1.3); break;
    case 'whiskThick': nz(0, 0.1, 1500, 0.2, 'bandpass', 1000, 1.8, 0.03); ping(2100, 0.03, 0.014, 0.08); v(250, 0, 0.08, 'sine', 0.08, 0.02, 0.05, 210); break;
    case 'stir': v(rnd(270, 320), 0, 0.11, 'sine', 0.15, 0.03, 0.06, 215); nz(0, 0.14, 900, 0.16, 'bandpass', 560, 1.3, 0.04); break;
    case 'glassTap': v(820, 0, 0.03, 'sine', 0.05, 0.002, 0.03, 700); break;
    case 'stirThin': blip(rnd(380, 520), 0, 0.12, 1.45); nz(0, 0.13, 1300, 0.09, 'bandpass', 900, 1.6, 0.05); break;
    case 'splat': v(420, 0, 0.05, 'sine', 0.16, 0.003, 0.04, 220); nz(0, 0.07, 1400, 0.18, 'bandpass', 700, 1.2); break;
    case 'eggTap': tok(760, 0, 0.36); nz(0.004, 0.03, 3400, 0.24, 'bandpass', undefined, 1.6); break;
    case 'eggOpen': crumbs(5, 0.11, 2200, 4200, 0.36); break;
    case 'plop': v(420, 0, 0.07, 'sine', 0.28, 0.003, 0.05, 190); blip(520, 0.075, 0.13, 1.9); break;
    case 'powder': nz(0, 0.24, 1700, 0.13, 'bandpass', 900, 0.9, 0.09); crumbs(3, 0.2, 1500, 2600, 0.05); break;
    case 'glug': [0, 0.1, 0.21].forEach((d) => blip(rnd(300, 390), d + rnd(0, 0.03), 0.17, 1.55)); nz(0, 0.3, 1100, 0.05, 'bandpass', 1500, 1.6, 0.08); break;
    case 'knock': tok(520, 0, 0.26); break;
    case 'softLand': v(300, 0, 0.05, 'sine', 0.24, 0.003, 0.05, 185); nz(0, 0.05, 800, 0.15, 'lowpass'); break;
    // ---- dough ----
    case 'knead': case 'press': v(260, 0, 0.13, 'sine', 0.2, 0.03, 0.07, 180); nz(0, 0.16, 620, 0.22, 'bandpass', 400, 1, 0.05); break;
    case 'slap': nz(0, 0.05, 1100, 0.36, 'lowpass', 500, 0.8); v(270, 0, 0.06, 'sine', 0.26, 0.002, 0.06, 170); break;
    case 'rollpin': [0, 0.07, 0.14].forEach((d) => v(rnd(330, 380), d, 0.025, 'triangle', 0.09, 0.004, 0.03, 290)); nz(0, 0.2, 520, 0.17, 'bandpass', 420, 1, 0.06); break;
    case 'cutter': nz(0, 0.06, 1200, 0.22, 'bandpass', 800, 1.3, 0.015); tok(470, 0.05, 0.28); ping(2700, 0.05, 0.03, 0.14); break;
    // ---- cream, sauce, brushes ----
    case 'squeeze': nz(0, 0.17, 800, 0.17, 'bandpass', 1250, 2.2, 0.06); v(270, 0, 0.13, 'sine', 0.09, 0.04, 0.05, 360); break;
    case 'smear': nz(0, 0.2, 1250, 0.15, 'bandpass', 760, 1.3, 0.07); v(290, 0, 0.14, 'sine', 0.05, 0.05, 0.06, 240); break;
    case 'scrape': nz(0, 0.2, 2100, 0.12, 'bandpass', 1700, 3.5, 0.06); ping(1750, 0.02, 0.012, 0.18); break;
    case 'brush': [0, 0.09].forEach((d) => nz(d, 0.08, 1900, 0.12, 'bandpass', 1400, 1.5, 0.03)); break;
    case 'dollop': v(380, 0, 0.09, 'sine', 0.28, 0.004, 0.07, 170); nz(0, 0.1, 700, 0.2, 'lowpass', 350, 0.9); break;
    // ---- shakers & sieve ----
    case 'shaker': crumbs(6, 0.1, 2600, 4600, 0.26); break;
    case 'sift': tok(620, 0, 0.12); crumbs(4, 0.13, 1500, 2800, 0.12); break;
    // ---- glass & ice ----
    case 'ice': ping(rnd(2100, 2500), 0, 0.15, 0.16); ping(rnd(3000, 3500), 0.03, 0.09, 0.12); nz(0, 0.02, 3200, 0.2, 'bandpass', undefined, 2); break;
    case 'clink': ping(rnd(2350, 2700), 0, 0.1, 0.3); break;
    case 'glassDown': tok(560, 0, 0.2); ping(1850, 0.004, 0.08, 0.32); break;
    case 'pump': tok(880, 0, 0.12); nz(0.02, 0.1, 900, 0.16, 'bandpass', 1500, 2.2, 0.03); blip(330, 0.09, 0.2, 1.8); break;
    case 'dip': v(440, 0, 0.08, 'sine', 0.24, 0.004, 0.06, 210); nz(0, 0.13, 1200, 0.16, 'bandpass', 700, 1.1, 0.02); blip(480, 0.11, 0.1); blip(640, 0.17, 0.07); break;
    case 'drip': blip(rnd(620, 860), 0, 0.13, 1.6); break;
    // ---- oven & stove ----
    case 'ovenOpen': tok(420, 0, 0.22); v(330, 0.05, 0.2, 'triangle', 0.05, 0.05, 0.08, 430); nz(0.05, 0.2, 700, 0.12, 'lowpass', 400, 0.8, 0.06); break;
    case 'ovenClose': v(250, 0, 0.09, 'sine', 0.34, 0.003, 0.09, 165); nz(0, 0.07, 700, 0.26, 'lowpass'); ping(1150, 0.01, 0.05, 0.25); break;
    case 'tray': nz(0, 0.2, 1900, 0.13, 'bandpass', 1500, 4, 0.05); [1320, 1980].forEach((f, i) => ping(f, 0.17 + i * 0.012, 0.07, 0.3)); break;
    case 'ding': ping(2093, 0, 0.3, 1.5); ping(3140, 0, 0.07, 0.8); break;
    case 'knob': tok(1150, 0, 0.15); break;
    case 'flame': tok(1400, 0, 0.14); tok(1400, 0.08, 0.14); nz(0.14, 0.22, 420, 0.3, 'lowpass', 800, 0.8, 0.05); break;
    case 'fry': case 'fryOil': crumbs(9, 0.42, 1900, 4200, 0.24); nz(0, 0.32, 2300, 0.045, 'bandpass', 1900, 1, 0.1); blip(rnd(500, 700), rnd(0.05, 0.3), 0.05, 1.4); break;
    case 'landPan': nz(0, 0.05, 1000, 0.32, 'lowpass', 500, 0.8); ping(980, 0.004, 0.06, 0.22); crumbs(6, 0.28, 2000, 4000, 0.24); break;
    case 'spatula': nz(0, 0.11, 2300, 0.18, 'bandpass', 3100, 3, 0.03); ping(1650, 0.09, 0.05, 0.16); break;
    case 'simmer': [0, 0.13, 0.24].forEach((d) => blip(rnd(230, 380), d + rnd(0, 0.05), 0.14, 1.6)); break;
    case 'torch': nz(0, 0.3, 560, 0.24, 'lowpass', 680, 0.8, 0.08); crumbs(3, 0.26, 2200, 3600, 0.14); break;
    // ---- coffee & shaker ----
    case 'latch': tok(330, 0, 0.32); ping(1400, 0.01, 0.07, 0.2); tok(520, 0.09, 0.2); break;
    case 'machine': tok(900, 0, 0.16); v(230, 0.06, 0.42, 'triangle', 0.1, 0.08, 0.12, 262); break;
    case 'espresso': v(236, 0, 0.32, 'triangle', 0.05, 0.08, 0.08); [0.04, 0.17, 0.27].forEach((d) => blip(rnd(560, 760), d, 0.09, 1.4)); break;
    case 'steam': nz(0, 0.26, 1500, 0.13, 'bandpass', 1900, 1.8, 0.08); v(520, 0, 0.2, 'sine', 0.03, 0.06, 0.06, 640); break;
    case 'gurgle': [0, 0.07, 0.15, 0.22].forEach((d) => blip(rnd(210, 330), d, 0.16, 1.9)); break;
    case 'slosh': blip(rnd(300, 380), 0, 0.12, 1.3); nz(0, 0.16, 1100, 0.1, 'bandpass', 600, 1.4, 0.04); break;
    case 'cocktail': nz(0, 0.1, 1900, 0.18, 'bandpass', 1300, 1.4, 0.02); [0.03, 0.06, 0.1].forEach((d) => ping(rnd(1500, 2600), d, 0.08, 0.11)); break;
    // ---- rice, nori, paper-thin dough ----
    case 'rice': nz(0, 0.12, 950, 0.24, 'bandpass', 600, 1.1, 0.025); v(280, 0, 0.08, 'sine', 0.17, 0.01, 0.06, 200); break;
    case 'nori': crumbs(8, 0.16, 2400, 4400, 0.3); break;
    case 'fold': nz(0, 0.14, 1300, 0.17, 'bandpass', 800, 1.1, 0.05); v(290, 0.1, 0.04, 'sine', 0.18, 0.004, 0.05, 200); break;
  }
}
