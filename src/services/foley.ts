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
  iceNudge: [[7.8884, 0.15], [8.0884, 0.15]],
  splat: [[8.2884, 0.15], [8.4884, 0.18], [8.7184, 0.13]],
  eggTap: [[8.8984, 0.16], [9.1084, 0.16]],
  eggOpen: [[9.3184, 0.19], [9.5584, 0.19]],
  plop: [[9.7984, 0.16], [10.0084, 0.16], [10.2184, 0.12]],
  powder: [[10.3884, 0.26], [10.6984, 0.24], [10.9884, 0.26]],
  glug: [[11.2984, 0.42], [11.7684, 0.42], [12.2384, 0.42], [12.7084, 0.42]],
  knock: [[13.1784, 0.1], [13.3284, 0.13]],
  softLand: [[13.5084, 0.16], [13.7184, 0.13], [13.8984, 0.09]],
  press: [[14.0384, 0.22], [14.3084, 0.26], [14.6184, 0.26]],
  slap: [[14.9284, 0.13], [15.1084, 0.18]],
  rollpin: [[15.3384, 0.29], [15.6784, 0.3], [16.0284, 0.28]],
  cutter: [[16.3584, 0.21], [16.6184, 0.15]],
  squeeze: [[16.8184, 0.21], [17.0784, 0.24]],
  smear: [[17.3684, 0.23], [17.6484, 0.24], [17.9384, 0.22]],
  scrape: [[18.2084, 0.21], [18.4684, 0.21]],
  brush: [[18.7284, 0.19], [18.9684, 0.19]],
  dollop: [[19.2084, 0.22], [19.4784, 0.23]],
  shaker: [[19.7584, 0.19], [19.9984, 0.19]],
  sift: [[20.2384, 0.21], [20.4984, 0.21]],
  ice: [[20.7584, 0.3], [21.1084, 0.3], [21.4584, 0.3], [21.8084, 0.3]],
  clink: [[22.1584, 0.14], [22.3484, 0.26], [22.6584, 0.26]],
  glassDown: [[22.9684, 0.19], [23.2084, 0.3]],
  dip: [[23.5584, 0.26], [23.8684, 0.26]],
  drip: [[24.1784, 0.13], [24.3584, 0.15], [24.5584, 0.13]],
  ovenOpen: [[24.7384, 0.48]],
  ovenClose: [[25.2684, 0.38]],
  tray: [[25.6984, 0.63]],
  knob: [[26.3784, 0.09], [26.5184, 0.11]],
  spatula: [[26.6784, 0.23], [26.9584, 0.22]],
  simmer: [[27.2284, 0.42], [27.6984, 0.24]],
  latch: [[27.9884, 0.21]],
  gurgle: [[28.2484, 0.24], [28.5384, 0.38]],
  cocktail: [[28.9684, 0.25], [29.2684, 0.26]],
  rice: [[29.5784, 0.19], [29.8184, 0.18]],
  nori: [[30.0484, 0.3], [30.3984, 0.28]],
  fold: [[30.7284, 0.28], [31.0584, 0.27], [31.3784, 0.32]],
  flip: [[31.7484, 0.11], [31.9084, 0.15]],
  rustle: [[32.1084, 0.33], [32.4884, 0.33]],
  water: [[32.8684, 0.62], [33.5384, 0.62]],
  soil: [[34.2084, 0.26], [34.5184, 0.26]],
  pour: [[34.8284, 0.65], [35.5284, 0.65]],
  serve: [[36.2284, 0.3], [36.5784, 0.32]],
} satisfies Record<string, number[][]>;

type FoleyName = keyof typeof TAKES;

/** brings each recording to the loudness its synthesized twin had */
const GAIN: Record<FoleyName, number> = {
  slice: 0.62, sliceSoft: 0.71, whisk: 0.34, whiskThick: 0.51, stir: 0.81, stirThin: 0.62, glassTap: 0.16, iceNudge: 0.14, splat: 0.50, eggTap: 0.70,
  eggOpen: 0.50, plop: 1.05, powder: 0.40, glug: 0.56, knock: 0.41, softLand: 0.62, press: 1.14, slap: 0.60,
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
