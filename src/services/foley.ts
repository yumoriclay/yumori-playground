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
  stirThin: [[3.3454, 0.22], [3.6154, 0.24]],
  splat: [[3.9054, 0.15], [4.1054, 0.18], [4.3354, 0.13]],
  eggTap: [[4.5154, 0.16], [4.7254, 0.16]],
  eggOpen: [[4.9354, 0.19], [5.1754, 0.19]],
  plop: [[5.4154, 0.16], [5.6254, 0.16], [5.8354, 0.12]],
  powder: [[6.0054, 0.26], [6.3154, 0.24], [6.6054, 0.26]],
  glug: [[6.9154, 0.42], [7.3854, 0.42], [7.8554, 0.42], [8.3254, 0.42]],
  knock: [[8.7954, 0.1], [8.9454, 0.13]],
  softLand: [[9.1254, 0.16], [9.3354, 0.13], [9.5154, 0.09]],
  press: [[9.6554, 0.22], [9.9254, 0.26], [10.2354, 0.26]],
  slap: [[10.5454, 0.13], [10.7254, 0.18]],
  rollpin: [[10.9554, 0.29], [11.2954, 0.3], [11.6454, 0.28]],
  cutter: [[11.9754, 0.21], [12.2354, 0.15]],
  squeeze: [[12.4354, 0.21], [12.6954, 0.24]],
  smear: [[12.9854, 0.23], [13.2654, 0.24], [13.5554, 0.22]],
  scrape: [[13.8254, 0.21], [14.0854, 0.21]],
  brush: [[14.3454, 0.19], [14.5854, 0.19]],
  dollop: [[14.8254, 0.22], [15.0954, 0.23]],
  shaker: [[15.3754, 0.19], [15.6154, 0.19]],
  sift: [[15.8554, 0.21], [16.1154, 0.21]],
  ice: [[16.3754, 0.3], [16.7254, 0.3], [17.0754, 0.3], [17.4254, 0.3]],
  clink: [[17.7754, 0.14], [17.9654, 0.26], [18.2754, 0.26]],
  glassDown: [[18.5854, 0.19], [18.8254, 0.3]],
  dip: [[19.1754, 0.26], [19.4854, 0.26]],
  drip: [[19.7954, 0.13], [19.9754, 0.15], [20.1754, 0.13]],
  ovenOpen: [[20.3554, 0.48]],
  ovenClose: [[20.8854, 0.38]],
  tray: [[21.3154, 0.63]],
  knob: [[21.9954, 0.09], [22.1354, 0.11]],
  spatula: [[22.2954, 0.23], [22.5754, 0.22]],
  simmer: [[22.8454, 0.42], [23.3154, 0.24]],
  latch: [[23.6054, 0.21]],
  gurgle: [[23.8654, 0.24], [24.1554, 0.38]],
  cocktail: [[24.5854, 0.25], [24.8854, 0.26]],
  rice: [[25.1954, 0.19], [25.4354, 0.18]],
  nori: [[25.6654, 0.3], [26.0154, 0.28]],
  fold: [[26.3454, 0.28], [26.6754, 0.27], [26.9954, 0.32]],
  flip: [[27.3654, 0.11], [27.5254, 0.15]],
  rustle: [[27.7254, 0.33], [28.1054, 0.33]],
  water: [[28.4854, 0.62], [29.1554, 0.62]],
  soil: [[29.8254, 0.26], [30.1354, 0.26]],
  pour: [[30.4454, 0.65], [31.1454, 0.65]],
  serve: [[31.8454, 0.3], [32.1954, 0.32]],
} satisfies Record<string, number[][]>;

type FoleyName = keyof typeof TAKES;

/** brings each recording to the loudness its synthesized twin had */
const GAIN: Record<FoleyName, number> = {
  slice: 0.62, sliceSoft: 0.71, whisk: 0.34, whiskThick: 0.51, stir: 0.81, stirThin: 0.46, splat: 0.50, eggTap: 0.70,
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
