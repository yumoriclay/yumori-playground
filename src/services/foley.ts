/**
 * Real recordings (all CC0, see docs/SOUND-CREDITS.md) packed into one small
 * file. Every sound has a few takes, given as [start, length] in seconds after
 * the click at the head of the file: decoders pad mp3s differently, so the
 * click is searched for instead of trusting the clock.
 */
import url from '../assets/audio/foley.mp3';

const TAKES = {
  slice: [[0.1505, 0.215], [0.4154, 0.19], [0.6554, 0.2]],
  sliceSoft: [[0.9054, 0.27], [1.2254, 0.24]],
  whisk: [[1.5154, 0.17], [1.7354, 0.17], [1.9554, 0.15]],
  whiskThick: [[2.1554, 0.15], [2.3554, 0.17]],
  stir: [[2.5754, 0.19], [2.8154, 0.21], [3.0754, 0.22]],
  stirThin: [[3.3454, 0.64], [4.0354, 0.64], [4.7254, 0.64], [5.4154, 0.64], [6.1054, 0.608], [6.7634, 0.64]],
  glassTap: [[7.4534, 0.095], [7.5984, 0.095], [7.7434, 0.095]],
  splat: [[8.2884, 0.15], [8.4884, 0.18], [8.7184, 0.13]],
  eggTap: [[8.8984, 0.16], [9.1084, 0.16]],
  eggOpen: [[9.3184, 0.19], [9.5584, 0.19]],
  plop: [[9.7984, 0.16], [10.0084, 0.16], [10.2184, 0.12]],
  powder: [[10.3884, 0.26], [10.6984, 0.24], [10.9884, 0.26]],
  glug: [[11.2984, 0.42], [11.7684, 0.42], [12.2384, 0.42], [12.7084, 0.42]],
  knock: [[13.1784, 0.1], [13.3284, 0.13]],
  softLand: [[13.5084, 0.16], [13.7184, 0.13], [13.8984, 0.09]],
  press: [[14.0384, 0.27], [14.3584, 0.28], [14.6884, 0.27], [15.0084, 0.28]],
  knead: [[15.3384, 0.36], [15.7484, 0.36], [16.1584, 0.36], [16.5684, 0.36]],
  slap: [[16.9784, 0.21], [17.2384, 0.21]],
  rollpin: [[17.4984, 0.29], [17.8384, 0.3], [18.1884, 0.28]],
  cutter: [[18.5184, 0.21], [18.7784, 0.15]],
  squeeze: [[18.9784, 0.21], [19.2384, 0.24]],
  smear: [[19.5284, 0.23], [19.8084, 0.24], [20.0984, 0.22]],
  scrape: [[20.3684, 0.21], [20.6284, 0.21]],
  brush: [[20.8884, 0.19], [21.1284, 0.19]],
  dollop: [[21.3684, 0.22], [21.6384, 0.23]],
  shaker: [[21.9184, 0.19], [22.1584, 0.19]],
  sift: [[22.3984, 0.21], [22.6584, 0.21]],
  ice: [[22.9184, 0.3], [23.2684, 0.3], [23.6184, 0.3], [23.9684, 0.3]],
  clink: [[24.3184, 0.14], [24.5084, 0.26], [24.8184, 0.26]],
  glassDown: [[25.1284, 0.19], [25.3684, 0.3]],
  dip: [[25.7184, 0.26], [26.0284, 0.26]],
  drip: [[26.3384, 0.13], [26.5184, 0.15], [26.7184, 0.13]],
  ovenOpen: [[26.8984, 0.48]],
  ovenClose: [[27.4284, 0.38]],
  tray: [[27.8584, 0.63]],
  knob: [[28.5384, 0.09], [28.6784, 0.11]],
  fry: [[28.8384, 1.3], [30.1884, 1.3], [31.5384, 1.3], [32.8884, 1.3]],
  fryOil: [[34.2384, 1.3], [35.5884, 1.3], [36.9384, 1.3], [38.2884, 1.3], [39.6384, 1.3]],
  sizzle: [[40.9884, 1.2], [42.2384, 1.2], [43.4884, 1.2]],
  slosh: [[44.7384, 0.33], [45.1184, 0.33], [45.4984, 0.33], [45.8784, 0.33]],
  spatula: [[46.2584, 0.23], [46.5384, 0.22]],
  simmer: [[46.8084, 0.42], [47.2784, 0.24]],
  latch: [[47.5684, 0.21]],
  gurgle: [[47.8284, 0.24], [48.1184, 0.38]],
  cocktail: [[48.5484, 0.25], [48.8484, 0.26]],
  rice: [[49.1584, 0.19], [49.3984, 0.18]],
  nori: [[49.6284, 0.3], [49.9784, 0.28]],
  fold: [[50.3084, 0.28], [50.6384, 0.27], [50.9584, 0.32]],
  flip: [[51.3284, 0.11], [51.4884, 0.15]],
  rustle: [[51.6884, 0.33], [52.0684, 0.33]],
  water: [[52.4484, 0.62], [53.1184, 0.62]],
  soil: [[53.7884, 0.26], [54.0984, 0.26]],
  pour: [[54.4084, 0.65], [55.1084, 0.65]],
  serve: [[55.8084, 0.3], [56.1584, 0.32]],
  pump: [[56.5284, 0.26], [56.8384, 0.26]],
  flame: [[57.1484, 0.63], [57.8284, 0.63]],
  landPan: [[58.5084, 0.45], [59.0084, 0.45]],
  torch: [[59.5084, 0.52], [60.0784, 0.52], [60.6484, 0.52], [61.2184, 0.52]],
  machine: [[61.7884, 0.52]],
  espresso: [[62.3584, 0.43], [62.8384, 0.43], [63.3184, 0.43], [63.7984, 0.43]],
  steam: [[64.2784, 0.38], [64.7084, 0.38], [65.1384, 0.38], [65.5684, 0.38]],
  ding: [[65.9984, 0.9]],
  munch: [[66.9484, 0.461], [67.459, 0.48], [67.989, 0.52]],
  crunch: [[68.559, 0.42], [69.029, 0.46], [69.539, 0.44]],
  slurp: [[70.029, 0.346], [70.4254, 0.33], [70.8053, 0.56]],
  pickup: [[71.4153, 0.09], [71.5553, 0.09], [71.6953, 0.13]],
  place: [[71.8753, 0.15], [72.0753, 0.13], [72.2553, 0.16]],
  remove: [[72.4653, 0.3], [72.8153, 0.3]],
  plant: [[73.1653, 0.22], [73.4353, 0.22]],
  slide: [[73.7053, 0.13], [73.8853, 0.13], [74.0653, 0.13]],
  snap: [[74.2453, 0.09], [74.3853, 0.09]],
  drop: [[74.5253, 0.15], [74.7253, 0.15]],
  thud: [[74.9253, 0.24], [75.2153, 0.26]],
  collapse: [[75.5253, 0.69]],
  bell: [[76.2653, 0.85]],
  clap: [[77.1653, 1.0], [78.2153, 1.0], [79.2653, 1.0]],
  clapBig: [[80.3153, 2.6]],
} satisfies Record<string, number[][]>;

type FoleyName = keyof typeof TAKES;

/** brings each recording to the loudness its synthesized twin had */
const GAIN: Record<FoleyName, number> = {
  pump: 0.45, flame: 0.45, landPan: 0.6, torch: 0.3, machine: 0.4, espresso: 0.34, steam: 0.28, ding: 0.4,
  munch: 0.5, crunch: 0.45, slurp: 0.5, pickup: 0.32, place: 0.55, remove: 0.3, plant: 0.5, slide: 0.35, snap: 0.45,
  drop: 0.65, thud: 0.8, collapse: 0.75, bell: 0.42, clap: 0.3, clapBig: 0.36,
  slosh: 0.6, fry: 0.42, fryOil: 0.46, sizzle: 0.7,
  slice: 0.62, sliceSoft: 0.71, whisk: 0.34, whiskThick: 0.51, stir: 0.81, stirThin: 0.40, glassTap: 0.16, splat: 0.50, eggTap: 0.70,
  eggOpen: 0.50, plop: 1.05, powder: 0.40, glug: 0.56, knock: 0.41, softLand: 0.62, press: 0.95, knead: 0.42, slap: 0.80,
  rollpin: 0.39, cutter: 0.34, squeeze: 0.72, smear: 0.47, scrape: 0.40, brush: 0.50, dollop: 1.05, shaker: 0.50,
  sift: 0.40, ice: 0.41, clink: 0.45, glassDown: 0.41, dip: 0.93, drip: 0.46, ovenOpen: 0.43, ovenClose: 1.07,
  tray: 0.56, knob: 0.48, spatula: 0.33, simmer: 0.55, latch: 0.36, gurgle: 0.61, cocktail: 0.51, rice: 0.74,
  nori: 0.40, fold: 0.46, flip: 0.40, rustle: 0.50, water: 0.35, soil: 0.50, pour: 0.50, serve: 0.40,

};

export class Foley {
  private buf: AudioBuffer | null = null;
  private zero = 0;
  private busy = false;
  private last = new Map<string, number>();

  /** Fetches and decodes once; a failed try is simply repeated on a later tap. */
  load(ctx: BaseAudioContext) {
    if (this.buf || this.busy) return;
    this.busy = true;
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('foley'))))
      // the callback form is the one every iPhone understands
      .then((data) => new Promise<AudioBuffer>((ok, no) => { void ctx.decodeAudioData(data, ok, no)?.catch(no); }))
      .then((b) => {
        const d = b.getChannelData(0);
        const end = Math.min(d.length, b.sampleRate * 0.3);
        let i = 0;
        while (i < end && Math.abs(d[i]) < 0.25) i++;
        if (i >= end) return;
        this.zero = i / b.sampleRate;
        this.buf = b;
      })
      .catch(() => undefined)
      .finally(() => { this.busy = false; });
  }

  /** false when there is no recording (yet): the caller then synthesizes it */
  play(ctx: BaseAudioContext, name: string, t: number, rate: number, out: AudioNode): boolean {
    const takes = (TAKES as Record<string, number[][]>)[name];
    if (!this.buf || !takes) return false;
    // never the same take twice in a row
    let k = Math.floor(Math.random() * takes.length);
    if (takes.length > 1 && k === this.last.get(name)) k = (k + 1) % takes.length;
    this.last.set(name, k);
    const s = ctx.createBufferSource();
    s.buffer = this.buf;
    s.playbackRate.value = Math.min(1.6, Math.max(0.6, rate));
    const g = ctx.createGain();
    g.gain.value = GAIN[name as FoleyName];
    s.connect(g).connect(out);
    s.onended = () => g.disconnect();
    s.start(t, this.zero + takes[k][0], takes[k][1] + 0.02);
    return true;
  }
}
