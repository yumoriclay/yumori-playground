/**
 * Yumori "Living Soundscape" audio engine.
 *
 * Every sound — music, Yumori's little voice, game effects and the ambience
 * of each location — is synthesised live with the Web Audio API. Nothing is
 * downloaded, everything is original, and it all works offline.
 *
 * Four independent channels, each with on/off + volume:
 *   music      background music box (+ ducking during the rhythm game)
 *   character  Yumori's voice and body sounds
 *   sfx        game & interface sound effects (incl. rhythm-game songs)
 *   ambient    location soundscapes (birds, breeze, rain, clock…)
 *
 * Browsers block audio until the user interacts with the page, so the
 * AudioContext is only created on the first real gesture (pointerup /
 * touchend / click / keydown). Nothing ever plays before that.
 */

import type { AudioCategory, Settings } from './progress';

export type SfxName =
  // interface
  | 'tap' | 'pop' | 'switch' | 'open' | 'whoosh' | 'badge' | 'unlock' | 'coin' | 'start' | 'correct' | 'wrong' | 'select'
  // memory / stars
  | 'flip' | 'match' | 'miss' | 'bonus' | 'sparkle' | 'star' | 'twinkle' | 'hint' | 'win'
  // feed
  | 'pickup' | 'crunch' | 'munch' | 'slurp' | 'sour' | 'bubble'
  // garden / room
  | 'place' | 'remove' | 'water' | 'soil' | 'plant' | 'grow' | 'harvest' | 'confirm'
  // puzzle
  | 'slide' | 'snap'
  // catcher
  | 'catch' | 'combo' | 'thud' | 'gameover'
  // dress up
  | 'equip' | 'rustle' | 'tada'
  // café
  | 'bell' | 'order' | 'pour' | 'sizzle' | 'serve' | 'happy' | 'leave'
  // stack
  | 'drop' | 'perfect' | 'wobble' | 'collapse' | 'record'
  // seek
  | 'found' | 'special'
  // rhythm
  | 'good' | 'missNote'
  // Yumori body sounds kept from v1 (routed to the character channel)
  | 'giggle' | 'pet' | 'boing' | 'yawn';

export type VoiceName =
  | 'hello' | 'happy' | 'laugh' | 'curious' | 'shy' | 'surprise' | 'excited' | 'dizzy' | 'faint'
  | 'snore' | 'yawn' | 'stretch' | 'recover' | 'hum' | 'jump' | 'love' | 'yum' | 'breath';

export type AmbientId = 'village' | 'garden' | 'bakery' | 'sky' | 'cozy';

const NOTE = (n: number) => 440 * Math.pow(2, (n - 69) / 12); // midi -> Hz

// Dreamy progression: Cmaj7 – Am7 – Fmaj7 – G6sus (midi)
const CHORDS = [
  [48, 60, 64, 67, 71],
  [45, 57, 60, 64, 67],
  [41, 57, 60, 65, 69],
  [43, 55, 62, 67, 69],
];
const PENTA = [72, 74, 76, 79, 81, 84];
const BPM = 74;
const EIGHTH = 60 / BPM / 2;

/** body sounds of Yumori that live on the character channel */
const CHARACTER_SFX = new Set<SfxName>(['giggle', 'pet', 'boing', 'yawn']);
/** dropped first when many sounds pile up */
const LOW_PRIORITY = new Set<SfxName>(['tap', 'bubble', 'flip', 'twinkle', 'slide', 'pickup', 'select', 'rustle', 'switch']);
/** never randomised: musical feedback must stay in tune */
const TUNED = new Set<SfxName>(['match', 'win', 'badge', 'perfect', 'combo', 'catch', 'record', 'tada', 'happy', 'correct', 'star', 'found', 'special', 'good', 'unlock', 'harvest', 'grow', 'bell', 'order']);

/** channel volume (0..1 slider) -> bus gain */
const BUS_SCALE: Record<AudioCategory, number> = { music: 0.25, character: 1.15, sfx: 1.12, ambient: 0.6 };

/** 0.25 s of silence as a tiny WAV data URI (used for the iOS silent-switch fix). */
const SILENT_WAV = (() => {
  const rate = 8000, n = 2000;
  const buf = new Uint8Array(44 + n);
  const dv = new DataView(buf.buffer);
  const w = (o: number, t: string) => [...t].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); dv.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
  w(36, 'data'); dv.setUint32(40, n, true);
  buf.fill(128, 44);
  let bin = '';
  buf.forEach((b) => (bin += String.fromCharCode(b)));
  return 'data:audio/wav;base64,' + btoa(bin);
})();

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

type Vowel = 'a' | 'e' | 'i' | 'o' | 'u';
// child-like formants (Hz): cute and soft, never a real voice
const FORMANTS: Record<Vowel, [number, number]> = {
  a: [1050, 1650],
  e: [650, 2400],
  i: [420, 2800],
  o: [620, 1100],
  u: [460, 1000],
};

interface Channel {
  on: boolean;
  vol: number;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private bus = {} as Record<AudioCategory, GainNode>;
  private musicDuck!: GainNode;
  private echo!: DelayNode;
  private noiseBuf: AudioBuffer | null = null;

  private ch: Record<AudioCategory, Channel> = {
    music: { on: true, vol: 0.8 },
    character: { on: true, vol: 0.8 },
    sfx: { on: true, vol: 0.8 },
    ambient: { on: true, vol: 0.6 },
  };
  private unlocked = false;
  private timer: number | null = null;
  private step = 0;
  private nextTime = 0;
  private melody: (number | null)[] = [];
  private listeners = new Set<() => void>();

  // playback management
  private lastPlayed = new Map<string, number>();
  private recent: number[] = [];
  private voiceOut: GainNode | null = null;

  // ambience
  private ambientWanted: AmbientId | null = null;
  private ambientCurrent: { id: AmbientId; out: GainNode; stop: () => void } | null = null;
  private ambientTimer: number | null = null;

  /** counters used by the automated tests (and handy when debugging) */
  readonly stats = {
    played: { music: 0, character: 0, sfx: 0, ambient: 0 } as Record<AudioCategory, number>,
    muted: { music: 0, character: 0, sfx: 0, ambient: 0 } as Record<AudioCategory, number>,
    throttled: 0,
    ambient: null as AmbientId | null,
  };

  init(s: Pick<Settings, AudioCategory | 'volume'>) {
    this.read(s);
    // Browsers only allow audio to start inside a real user gesture. On phones,
    // `pointerdown` from a finger does NOT count (Chrome & Safari need
    // touchend / pointerup / click), so we listen to all of them and keep
    // listening: every tap re-wakes the audio if the OS suspended it.
    const gesture = () => this.wake();
    for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) {
      window.addEventListener(ev, gesture, { capture: true, passive: true });
    }
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend().catch(() => undefined);
      else if (this.unlocked) void this.ctx.resume().catch(() => undefined);
    });
    const rand = seeded(20240611);
    this.melody = Array.from({ length: 64 }, (_, i) => (i % 2 === 1 || rand() < 0.45 ? null : PENTA[Math.floor(rand() * PENTA.length)]));
    (window as unknown as { __yumoriAudio: AudioEngine }).__yumoriAudio = this;
  }

  private read(s: Pick<Settings, AudioCategory | 'volume'>) {
    (['music', 'character', 'sfx', 'ambient'] as AudioCategory[]).forEach((c) => {
      this.ch[c] = { on: !!s[c], vol: s.volume?.[c] ?? this.ch[c].vol };
    });
  }

  /** apply persisted settings (channels on/off + volumes) */
  apply(s: Pick<Settings, AudioCategory | 'volume'>) {
    const wasMusic = this.ch.music.on;
    this.read(s);
    if (!this.ctx) return;
    this.applyGains();
    if (this.unlocked) {
      if (this.ch.music.on && !wasMusic) this.startMusic();
      if (!this.ch.music.on && wasMusic) this.stopMusic();
      this.syncAmbient();
    }
  }

  get isUnlocked() {
    return this.unlocked;
  }

  onUnlock(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** audio clock (seconds) — used by the rhythm game */
  now() {
    return this.ctx?.currentTime ?? performance.now() / 1000;
  }
  get latency() {
    const c = this.ctx as (AudioContext & { outputLatency?: number }) | null;
    return (c?.outputLatency ?? 0) + (c?.baseLatency ?? 0);
  }
  get running() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  /** Called on every user gesture: create the context once, then make sure it is running. */
  private wake() {
    if (!this.ctx) this.create();
    const ctx = this.ctx;
    if (!ctx) return;
    this.iosPlaybackMode();
    if (ctx.state === 'running') {
      this.onRunning();
      return;
    }
    try {
      const b = ctx.createBufferSource();
      b.buffer = ctx.createBuffer(1, 1, 22050);
      b.connect(ctx.destination);
      b.start(0);
    } catch {
      /* ignore */
    }
    void ctx.resume().then(() => this.onRunning()).catch(() => undefined);
  }

  private onRunning() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (this.unlocked) return;
    this.unlocked = true;
    if (this.ch.music.on) this.startMusic();
    this.syncAmbient();
    this.listeners.forEach((f) => f());
  }

  /** iPhone/iPad silence Web Audio when the ring/silent switch is on — ask for "playback". */
  private iosSessionDone = false;
  private iosPlaybackMode() {
    if (this.iosSessionDone) return;
    this.iosSessionDone = true;
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) {
      try {
        nav.audioSession.type = 'playback';
        return;
      } catch {
        /* fall through */
      }
    }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!ios) return;
    try {
      const el = new Audio(SILENT_WAV);
      el.loop = true;
      el.setAttribute('playsinline', '');
      el.setAttribute('x-webkit-airplay', 'deny');
      void el.play().catch(() => {
        this.iosSessionDone = false;
      });
    } catch {
      /* ignore */
    }
  }

  private create() {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx({ latencyHint: 'interactive' });
      const ctx = this.ctx;
      ctx.onstatechange = () => this.onRunning();
      this.master = ctx.createGain();
      this.master.gain.value = 1;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      this.master.connect(comp).connect(ctx.destination);

      (['music', 'character', 'sfx', 'ambient'] as AudioCategory[]).forEach((c) => {
        const g = ctx.createGain();
        g.gain.value = 0;
        this.bus[c] = g;
      });
      this.musicDuck = ctx.createGain();
      this.musicDuck.gain.value = 1;
      this.musicDuck.connect(this.bus.music);

      // soft dreamy echo shared by music & bells
      this.echo = ctx.createDelay(1);
      this.echo.delayTime.value = EIGHTH * 1.5;
      const fb = ctx.createGain();
      fb.gain.value = 0.32;
      const wet = ctx.createGain();
      wet.gain.value = 0.28;
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 2600;
      this.echo.connect(tone).connect(fb).connect(this.echo);
      tone.connect(wet).connect(this.master);
      this.bus.music.connect(this.master);
      this.bus.music.connect(this.echo);
      this.bus.sfx.connect(this.master);
      this.bus.character.connect(this.master);
      this.bus.ambient.connect(this.master);

      const len = ctx.sampleRate * 2;
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applyGains(true);
    } catch {
      /* audio unsupported: stay silent */
    }
  }

  private applyGains(instant = false) {
    const ctx = this.ctx;
    if (!ctx) return;
    (['character', 'sfx', 'ambient'] as AudioCategory[]).forEach((c) => {
      const target = this.ch[c].on ? this.ch[c].vol * BUS_SCALE[c] : 0;
      const g = this.bus[c].gain;
      g.cancelScheduledValues(ctx.currentTime);
      if (instant) g.value = target;
      else {
        g.setValueAtTime(g.value, ctx.currentTime);
        g.linearRampToValueAtTime(target, ctx.currentTime + 0.15);
      }
    });
    if (this.timer !== null) this.rampMusic(this.ch.music.vol * BUS_SCALE.music, 0.3);
  }

  // ---------------- compatibility with the v1 API ----------------
  setMusic(on: boolean) {
    this.apply({ ...this.snapshot(), music: on });
  }
  setSfx(on: boolean) {
    this.apply({ ...this.snapshot(), sfx: on });
  }
  private snapshot() {
    return {
      music: this.ch.music.on,
      character: this.ch.character.on,
      sfx: this.ch.sfx.on,
      ambient: this.ch.ambient.on,
      volume: { music: this.ch.music.vol, character: this.ch.character.vol, sfx: this.ch.sfx.vol, ambient: this.ch.ambient.vol },
    };
  }

  // ---------------- music ----------------
  private rampMusic(to: number, secs: number) {
    const ctx = this.ctx!;
    const g = this.bus.music.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.linearRampToValueAtTime(to, ctx.currentTime + secs);
  }

  private startMusic() {
    if (!this.ctx || this.timer !== null) return;
    this.rampMusic(this.ch.music.vol * BUS_SCALE.music, 2.5);
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 90);
  }

  private stopMusic() {
    if (!this.ctx) return;
    this.rampMusic(0, 0.6);
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  /** fade the background music away (rhythm game) and back */
  duckMusic(on: boolean) {
    if (!this.ctx) return;
    const g = this.musicDuck.gain;
    const t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(on ? 0 : 1, t + (on ? 0.4 : 1.5));
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    if (this.nextTime < ctx.currentTime - 1) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.35) {
      this.playStep(this.step, this.nextTime);
      this.step = (this.step + 1) % 128;
      this.nextTime += EIGHTH;
    }
  }

  private playStep(step: number, t: number) {
    const bar = Math.floor(step / 8) % 4;
    const pos = step % 8;
    const chord = CHORDS[bar];
    const out = this.musicDuck;
    if (pos === 0) {
      this.osc(NOTE(chord[0]), t, EIGHTH * 8, 'sine', 0.22, out, 0.08, 0.9);
      for (const n of chord.slice(1, 4)) this.osc(NOTE(n), t, EIGHTH * 8, 'triangle', 0.035, out, 1.2, 1.4);
    }
    const pattern = [1, 3, 2, 4, 3, 2, 4, 3];
    if (!(pos === 7 && bar % 2 === 1)) this.bell(NOTE(chord[pattern[pos]] + 12), t, 0.05, out, 1.1);
    const m = this.melody[step % 64];
    if (m && step >= 32) this.bell(NOTE(m + 12), t, 0.06, out, 1.6);
    this.stats.played.music++;
  }

  // ---------------- building blocks ----------------
  private osc(freq: number, t: number, dur: number, type: OscillatorType, gain: number, out: AudioNode, attack = 0.005, release = 0.2, slideTo?: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setValueAtTime(gain, t + Math.max(attack, dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + release + 0.05);
    return o;
  }

  private bell(freq: number, t: number, gain: number, out: AudioNode, decay = 0.8) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    g.connect(out);
    [1, 2.01, 3.98].forEach((mul, i) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq * mul;
      og.gain.value = [1, 0.25, 0.08][i];
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + decay + 0.05);
    });
  }

  private noise(t: number, dur: number, freq: number, gain: number, type: BiquadFilterType = 'bandpass', sweepTo?: number, out?: AudioNode, q = 1.2, attack = 0) {
    const ctx = this.ctx!;
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    if (attack > 0) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + attack);
    } else g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(out ?? this.bus.sfx);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.02);
  }

  /**
   * Tiny formant "voice": a buzzy tone through two vowel filters with a
   * pitch contour and vibrato — cute and expressive, never a real voice.
   */
  private vox(t: number, contour: number[], dur: number, vowel: Vowel | [Vowel, Vowel], gain: number, out: AudioNode, vib = 0.015, vibRate = 6) {
    const ctx = this.ctx!;
    const src = ctx.createOscillator();
    src.type = 'sawtooth';
    const n = contour.length;
    src.frequency.setValueAtTime(contour[0], t);
    for (let i = 1; i < n; i++) src.frequency.linearRampToValueAtTime(contour[i], t + (dur * i) / (n - 1));
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = vibRate;
    lfoG.gain.value = contour[0] * vib;
    lfo.connect(lfoG).connect(src.frequency);

    const [v1, v2] = Array.isArray(vowel) ? vowel : [vowel, vowel];
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + Math.min(0.03, dur * 0.3));
    env.gain.setValueAtTime(gain, t + dur * 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);
    [0, 1].forEach((k) => {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 6;
      f.frequency.setValueAtTime(FORMANTS[v1][k], t);
      f.frequency.linearRampToValueAtTime(FORMANTS[v2][k], t + dur);
      const fg = ctx.createGain();
      fg.gain.value = k === 0 ? 1 : 0.55;
      src.connect(f).connect(fg).connect(env);
    });
    // a soft sine body underneath keeps it round and warm
    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(contour[0], t);
    for (let i = 1; i < n; i++) body.frequency.linearRampToValueAtTime(contour[i], t + (dur * i) / (n - 1));
    const bg = ctx.createGain();
    bg.gain.value = 0.18;
    body.connect(bg).connect(env);
    env.connect(out);
    [src, lfo, body].forEach((o) => {
      o.start(t);
      o.stop(t + dur + 0.1);
    });
  }

  /** shared gate: channel on? context running? not spamming? */
  private gate(cat: AudioCategory, key: string, cooldown: number, low = false) {
    if (!this.ch[cat].on || this.ch[cat].vol <= 0) {
      this.stats.muted[cat]++;
      return false;
    }
    if (!this.ctx) return false;
    if (this.ctx.state !== 'running') {
      void this.ctx.resume().catch(() => undefined);
      return false;
    }
    const nowMs = performance.now();
    const last = this.lastPlayed.get(key) ?? 0;
    if (nowMs - last < cooldown) {
      this.stats.throttled++;
      return false;
    }
    this.recent = this.recent.filter((x) => nowMs - x < 300);
    if (low && this.recent.length > 8) {
      this.stats.throttled++;
      return false;
    }
    this.lastPlayed.set(key, nowMs);
    this.recent.push(nowMs);
    this.stats.played[cat]++;
    return true;
  }

  // ---------------- Yumori's voice ----------------
  voice(name: VoiceName) {
    if (!this.gate('character', 'voice:' + name, name === 'breath' ? 2500 : 110)) return;
    const ctx = this.ctx!;
    // one voice at a time: softly cut the previous phrase
    if (this.voiceOut) {
      const old = this.voiceOut;
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      window.setTimeout(() => old.disconnect(), 300);
    }
    const out = ctx.createGain();
    out.gain.value = rnd(0.9, 1.05);
    out.connect(this.bus.character);
    this.voiceOut = out;
    const t = ctx.currentTime + 0.01;
    const p = rnd(0.96, 1.05); // tiny pitch variation so it never sounds identical
    const f = (hz: number) => hz * p;
    const b = (n: number, dt: number, g = 0.12, d = 0.6) => this.bell(NOTE(n), t + dt, g, out, d);
    switch (name) {
      case 'hello':
        this.vox(t, [f(640), f(760)], 0.11, ['a', 'e'], 0.2, out);
        this.vox(t + 0.13, [f(900), f(1080), f(1000)], 0.16, 'i', 0.18, out);
        break;
      case 'happy':
        this.vox(t, [f(760), f(1150)], 0.2, ['a', 'i'], 0.2, out, 0.02);
        b(91, 0.12, 0.06);
        break;
      case 'laugh':
        [0, 1, 2, 3].forEach((i) => this.vox(t + i * 0.095, [f(i % 2 ? 860 : 980), f(i % 2 ? 820 : 920)], 0.07, 'e', 0.17, out, 0.01));
        break;
      case 'curious':
        this.vox(t, [f(600), f(620), f(980)], 0.34, ['u', 'i'], 0.17, out, 0.012);
        break;
      case 'shy':
        this.vox(t, [f(760), f(620)], 0.16, 'e', 0.12, out);
        this.vox(t + 0.2, [f(700), f(600)], 0.14, ['e', 'u'], 0.09, out);
        break;
      case 'surprise':
        this.vox(t, [f(680), f(1250)], 0.14, ['o', 'a'], 0.2, out);
        break;
      case 'excited':
        [800, 950, 1100].forEach((hz, i) => this.vox(t + i * 0.085, [f(hz), f(hz * 1.08)], 0.07, 'a', 0.17, out));
        this.vox(t + 0.27, [f(1200), f(1400)], 0.14, 'i', 0.17, out, 0.02, 9);
        b(96, 0.3, 0.05);
        break;
      case 'love':
        this.vox(t, [f(980), f(760)], 0.38, ['a', 'u'], 0.16, out, 0.02);
        break;
      case 'yum':
        this.vox(t, [f(700), f(820), f(700)], 0.3, ['u', 'a'], 0.15, out, 0.02, 8);
        break;
      case 'dizzy': {
        this.vox(t, [f(760), f(520), f(640), f(460)], 0.75, ['u', 'o'], 0.15, out, 0.07, 9);
        this.noise(t, 0.7, 500, 0.05, 'bandpass', 2400, out, 2, 0.2);
        break;
      }
      case 'faint':
        this.noise(t, 0.45, 900, 0.22, 'lowpass', 180, out, 0.7);
        this.vox(t + 0.05, [f(620), f(300)], 0.55, ['o', 'u'], 0.12, out, 0.03);
        break;
      case 'snore':
        this.noise(t, 1.4, 380, 0.06, 'lowpass', 280, out, 0.6, 0.7);
        this.osc(f(880), t + 0.9, 0.35, 'sine', 0.025, out, 0.1, 0.2, f(1180));
        break;
      case 'yawn':
        this.vox(t, [f(520), f(720), f(430)], 0.95, ['a', 'o'], 0.14, out, 0.02, 4);
        break;
      case 'stretch':
        this.vox(t, [f(560), f(900)], 0.5, ['u', 'i'], 0.12, out, 0.03, 7);
        break;
      case 'recover':
        [88, 91, 96].forEach((n, i) => b(n, i * 0.07, 0.08, 0.7));
        this.vox(t + 0.2, [f(800), f(1000)], 0.14, 'a', 0.13, out);
        break;
      case 'hum':
        [0, 1, 2].forEach((i) => this.vox(t + i * 0.2, [f([700, 790, 740][i])], 0.17, 'u', 0.07, out, 0.01));
        break;
      case 'jump':
        this.osc(f(190), t, 0.18, 'sine', 0.28, out, 0.005, 0.1, f(640));
        break;
      case 'breath':
        this.noise(t, 1.1, 500, 0.025, 'lowpass', 350, out, 0.5, 0.5);
        break;
    }
  }

  // ---------------- sound effects ----------------
  play(name: SfxName, opts: { pitch?: number } = {}) {
    const cat: AudioCategory = CHARACTER_SFX.has(name) ? 'character' : 'sfx';
    if (!this.gate(cat, name, name === 'catch' || name === 'tap' ? 30 : 45, LOW_PRIORITY.has(name))) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + 0.01;
    // gentle natural variation (musical cues stay perfectly in tune)
    const tuned = TUNED.has(name);
    const out = ctx.createGain();
    out.gain.value = tuned ? 1 : rnd(0.85, 1.05);
    out.connect(this.bus[cat]);
    const P = (opts.pitch ?? 1) * (tuned ? 1 : rnd(0.97, 1.03));
    const v = (fr: number, dt: number, dur: number, type: OscillatorType, g: number, a = 0.005, r = 0.1, slide?: number) => this.osc(fr * P, t + dt, dur, type, g, out, a, r, slide ? slide * P : undefined);
    const b = (n: number, dt: number, g = 0.22, d = 0.7) => this.bell(NOTE(n) * P, t + dt, g, out, d);
    const nz = (dt: number, dur: number, fr: number, g: number, type: BiquadFilterType = 'bandpass', sweep?: number, q = 1.2, a = 0) => this.noise(t + dt, dur, fr, g, type, sweep, out, q, a);
    switch (name) {
      // ---- interface ----
      case 'tap': v(880, 0, 0.05, 'sine', 0.18, 0.003, 0.05, 1200); break;
      case 'select': v(700, 0, 0.05, 'sine', 0.16, 0.003, 0.05, 980); b(93, 0.03, 0.05, 0.3); break;
      case 'switch': v(660, 0, 0.04, 'triangle', 0.15, 0.003, 0.04); v(990, 0.05, 0.05, 'triangle', 0.15, 0.003, 0.05); break;
      case 'pop': v(420, 0, 0.07, 'sine', 0.3, 0.003, 0.05, 980); break;
      case 'bubble': v(500 + Math.random() * 300, 0, 0.06, 'sine', 0.26, 0.002, 0.04, 1500); break;
      case 'open': nz(0, 0.25, 800, 0.15, 'bandpass', 3000); b(88, 0.15, 0.14); b(96, 0.25, 0.12, 1); break;
      case 'whoosh': nz(0, 0.3, 400, 0.18, 'bandpass', 2400); break;
      case 'start': [72, 79, 84].forEach((n, i) => b(n, i * 0.09, 0.16, 0.6)); v(NOTE(60), 0.18, 0.3, 'sine', 0.15, 0.01, 0.3); break;
      case 'correct': b(84, 0, 0.18); b(91, 0.08, 0.18, 0.9); break;
      case 'wrong': v(330, 0, 0.1, 'triangle', 0.14, 0.01, 0.08, 300); v(294, 0.12, 0.14, 'triangle', 0.14, 0.01, 0.1, 270); break;
      case 'unlock': [76, 81, 84, 88, 93].forEach((n, i) => b(n, i * 0.06, 0.14, 0.9)); nz(0.25, 0.5, 7000, 0.04, 'highpass'); break;
      case 'coin': b(88, 0, 0.16, 0.35); b(95, 0.07, 0.18, 0.8); break;
      case 'badge': [79, 84, 88, 91, 96].forEach((n, i) => b(n, i * 0.07, 0.16, 1.1)); nz(0.35, 0.6, 6000, 0.05, 'highpass'); break;
      // ---- memory & stars ----
      case 'flip': nz(0, 0.08, 2400, 0.25); v(620, 0, 0.05, 'triangle', 0.1, 0.003, 0.04, 760); break;
      case 'match': b(84, 0, 0.2); b(88, 0.08, 0.2); b(91, 0.16, 0.22, 1); break;
      case 'miss': v(392, 0, 0.12, 'triangle', 0.16, 0.01, 0.08, 370); v(330, 0.15, 0.16, 'triangle', 0.16, 0.01, 0.1, 300); break;
      case 'bonus': [84, 88, 91, 96, 100].forEach((n, i) => b(n, i * 0.05, 0.14, 0.6)); break;
      case 'star': b(88, 0, 0.22); b(95, 0.06, 0.18, 1.1); break;
      case 'twinkle': b(pick([96, 98, 100, 103]), 0, 0.06, 0.6); break;
      case 'sparkle': [91, 96, 93, 100, 98].forEach((n, i) => b(n, i * 0.045, 0.1, 0.5)); break;
      case 'hint': b(84, 0, 0.14); b(91, 0.12, 0.12); b(88, 0.24, 0.12, 1); break;
      case 'win':
        [72, 76, 79, 84, 88].forEach((n, i) => b(n, i * 0.1, 0.2, 0.9));
        [84, 88, 91].forEach((n) => b(n, 0.55, 0.12, 1.6));
        v(NOTE(48), 0.55, 1, 'sine', 0.2, 0.02, 0.8);
        break;
      // ---- feed ----
      case 'pickup': v(520, 0, 0.06, 'sine', 0.18, 0.004, 0.05, 820); nz(0, 0.05, 3000, 0.06); break;
      case 'crunch': [0, 0.09, 0.2].forEach((dt) => nz(dt, 0.06, 1800 + Math.random() * 1500, 0.4)); break;
      case 'munch': v(300, 0, 0.08, 'triangle', 0.22, 0.005, 0.05, 220); v(320, 0.16, 0.08, 'triangle', 0.22, 0.005, 0.05, 230); break;
      case 'slurp': v(300, 0, 0.35, 'sine', 0.2, 0.02, 0.1, 900); break;
      case 'sour': v(700, 0, 0.4, 'square', 0.04, 0.01, 0.1, 500); v(705, 0, 0.4, 'triangle', 0.12, 0.01, 0.1, 480); break;
      // ---- garden & room ----
      case 'place': v(380, 0, 0.1, 'sine', 0.3, 0.003, 0.06, 180); b(91, 0.05, 0.06, 0.4); break;
      case 'remove': nz(0, 0.25, 600, 0.25, 'bandpass', 3000); break;
      case 'water':
        for (let i = 0; i < 7; i++) v(rnd(900, 1700), i * 0.06 + rnd(0, 0.03), 0.05, 'sine', 0.09, 0.003, 0.04, rnd(1800, 2600));
        nz(0, 0.5, 1400, 0.06, 'bandpass', 900, 1, 0.08);
        break;
      case 'soil': nz(0, 0.12, 300, 0.35, 'lowpass', 150, 0.8); nz(0.1, 0.1, 500, 0.2, 'lowpass', 200, 0.8); break;
      case 'plant': v(300, 0, 0.08, 'sine', 0.22, 0.003, 0.05, 520); b(91, 0.08, 0.08, 0.4); break;
      case 'grow': [79, 83, 86, 91].forEach((n, i) => b(n, i * 0.07, 0.08, 0.6)); v(400, 0, 0.35, 'sine', 0.06, 0.05, 0.1, 900); break;
      case 'harvest': [84, 88, 91, 96].forEach((n, i) => b(n, i * 0.08, 0.15, 0.8)); nz(0.1, 0.3, 5000, 0.04, 'highpass'); break;
      case 'confirm': b(84, 0, 0.14, 0.5); b(91, 0.07, 0.14, 0.8); break;
      // ---- puzzle ----
      case 'slide': nz(0, 0.07, 1800, 0.08, 'bandpass', 1200, 2); break;
      case 'snap': v(260, 0, 0.05, 'triangle', 0.25, 0.002, 0.05, 160); b(91, 0.03, 0.1, 0.5); break;
      // ---- catcher ----
      case 'catch': b(84, 0, 0.16, 0.45); break;
      case 'combo': [84, 88, 91, 96].forEach((n, i) => b(n, i * 0.04, 0.1, 0.5)); break;
      case 'thud': v(160, 0, 0.18, 'sine', 0.3, 0.004, 0.12, 70); nz(0, 0.15, 400, 0.12, 'lowpass'); break;
      case 'gameover': [79, 76, 72, 67].forEach((n, i) => b(n, i * 0.14, 0.14, 0.8)); break;
      // ---- dress up ----
      case 'equip': v(500, 0, 0.07, 'sine', 0.2, 0.003, 0.05, 900); b(96, 0.06, 0.07, 0.5); break;
      case 'rustle': nz(0, 0.22, 3500, 0.1, 'bandpass', 2200, 0.9, 0.06); nz(0.12, 0.15, 4200, 0.07, 'bandpass', 2800, 0.9); break;
      case 'tada': [72, 76, 79, 84].forEach((n, i) => b(n, i * 0.06, 0.16, 0.6)); [84, 88, 91, 96].forEach((n) => b(n, 0.3, 0.1, 1.2)); break;
      // ---- café ----
      case 'bell': b(96, 0, 0.2, 1.2); b(100, 0.02, 0.1, 1); break;
      case 'order': b(88, 0, 0.12, 0.4); b(91, 0.09, 0.12, 0.6); break;
      case 'pour': nz(0, 0.55, 900, 0.12, 'bandpass', 2400, 2, 0.06); v(500, 0, 0.5, 'sine', 0.03, 0.05, 0.1, 900); break;
      case 'sizzle': nz(0, 0.7, 6000, 0.1, 'highpass', undefined, 0.7, 0.05); for (let i = 0; i < 6; i++) nz(rnd(0, 0.5), 0.03, 5000, 0.12, 'highpass'); break;
      case 'serve': v(600, 0, 0.06, 'triangle', 0.14, 0.003, 0.05); b(91, 0.04, 0.12, 0.7); break;
      case 'happy': [79, 84, 88].forEach((n, i) => b(n, i * 0.08, 0.14, 0.8)); break;
      case 'leave': v(500, 0, 0.3, 'sine', 0.1, 0.05, 0.15, 380); break;
      // ---- stack ----
      case 'drop': v(220, 0, 0.08, 'sine', 0.3, 0.003, 0.08, 140); nz(0, 0.06, 900, 0.08, 'lowpass'); break;
      case 'perfect': b(84, 0, 0.18, 0.6); b(91, 0.05, 0.14, 0.8); break;
      case 'wobble': v(300, 0, 0.45, 'sine', 0.1, 0.02, 0.1, 260); this.lfoWobble(out, t); break;
      case 'collapse':
        for (let i = 0; i < 5; i++) v(rnd(140, 260), i * 0.09, 0.12, 'sine', 0.2, 0.003, 0.1, 90);
        nz(0, 0.6, 600, 0.2, 'lowpass', 150, 0.8);
        break;
      case 'record': [72, 76, 79, 84, 88, 91].forEach((n, i) => b(n, i * 0.08, 0.16, 0.9)); break;
      // ---- seek ----
      case 'found': b(86, 0, 0.18, 0.5); b(93, 0.06, 0.16, 0.8); break;
      case 'special': [84, 91, 88, 96, 100].forEach((n, i) => b(n, i * 0.06, 0.14, 0.9)); this.osc(220, t, 0.25, 'sine', 0.08, out, 0.01, 0.1, 440); break;
      // ---- rhythm ----
      case 'good': b(86, 0, 0.12, 0.35); break;
      case 'missNote': nz(0, 0.08, 700, 0.12, 'lowpass'); break;
      // ---- Yumori body sounds (character channel) ----
      case 'giggle': [900, 1150, 960, 1220, 1020].forEach((fr, i) => v(fr, i * 0.07, 0.05, 'triangle', 0.14, 0.004, 0.03, fr * 0.85)); break;
      case 'pet': v(520, 0, 0.25, 'sine', 0.16, 0.04, 0.15, 680); break;
      case 'boing': v(180, 0, 0.18, 'sine', 0.3, 0.005, 0.1, 620); break;
      case 'yawn': v(520, 0, 0.7, 'triangle', 0.12, 0.1, 0.3, 260); break;
    }
  }

  private lfoWobble(out: AudioNode, t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(300, t);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 7;
    const lg = ctx.createGain();
    lg.gain.value = 40;
    lfo.connect(lg).connect(o.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.07, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g).connect(out);
    [o, lfo].forEach((n) => {
      n.start(t);
      n.stop(t + 0.65);
    });
  }

  // ---------------- rhythm-game song voices ----------------
  /** schedule one musical note of a rhythm song at an exact audio-clock time (sfx channel) */
  songNote(kind: 'lead' | 'bass' | 'kick' | 'hat' | 'clap' | 'chord', midi: number, when: number, dur = 0.2, gain = 1) {
    if (!this.ctx || !this.ch.sfx.on || this.ctx.state !== 'running') return;
    const out = this.bus.sfx;
    switch (kind) {
      case 'lead': this.bell(NOTE(midi), when, 0.1 * gain, out, Math.max(0.35, dur * 2)); break;
      case 'bass': this.osc(NOTE(midi), when, dur, 'triangle', 0.13 * gain, out, 0.01, 0.1); break;
      case 'chord': this.osc(NOTE(midi), when, dur, 'sine', 0.035 * gain, out, 0.05, 0.3); break;
      case 'kick': this.osc(120, when, 0.12, 'sine', 0.22 * gain, out, 0.002, 0.08, 50); break;
      case 'hat': this.noise(when, 0.04, 8000, 0.05 * gain, 'highpass', undefined, out); break;
      case 'clap': this.noise(when, 0.1, 1500, 0.1 * gain, 'bandpass', undefined, out, 0.8); break;
    }
  }

  // ---------------- ambience ----------------
  /** choose the soundscape for the current place (null = none) */
  setAmbient(id: AmbientId | null) {
    this.ambientWanted = id;
    this.syncAmbient();
  }

  private syncAmbient() {
    const want = this.ch.ambient.on && this.ch.ambient.vol > 0 ? this.ambientWanted : null;
    this.stats.ambient = want;
    if (!this.ctx || !this.unlocked) return;
    if (this.ambientCurrent?.id === want) return;
    // crossfade: fade the old place out, the new one in
    if (this.ambientCurrent) {
      const old = this.ambientCurrent;
      const t = this.ctx.currentTime;
      old.out.gain.cancelScheduledValues(t);
      old.out.gain.setValueAtTime(old.out.gain.value, t);
      old.out.gain.linearRampToValueAtTime(0, t + 1.2);
      window.setTimeout(() => old.stop(), 1400);
      this.ambientCurrent = null;
    }
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (!want) return;
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.bus.ambient);
    out.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);
    const beds = this.buildBed(want, out);
    this.ambientCurrent = {
      id: want,
      out,
      stop: () => {
        beds.forEach((n) => {
          try {
            n.stop();
          } catch {
            /* already stopped */
          }
        });
        out.disconnect();
      },
    };
    // sparse little events (birds, chimes, ticks…) scheduled on the audio clock
    let tick = 0;
    this.ambientTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this.ambientCurrent) return;
      tick++;
      this.ambientEvents(want, out, tick);
    }, 250);
  }

  /** continuous background layers for a place; returns sources to stop later */
  private buildBed(id: AmbientId, out: GainNode): AudioScheduledSourceNode[] {
    const ctx = this.ctx!;
    const nodes: AudioScheduledSourceNode[] = [];
    const bed = (freq: number, type: BiquadFilterType, gain: number, q = 0.7, lfoRate = 0.07, lfoDepth = 0.5) => {
      if (!this.noiseBuf) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = gain;
      // slow "breathing" of the wind / water
      const lfo = ctx.createOscillator();
      lfo.frequency.value = lfoRate;
      const lg = ctx.createGain();
      lg.gain.value = gain * lfoDepth;
      lfo.connect(lg).connect(g.gain);
      src.connect(f).connect(g).connect(out);
      src.start(ctx.currentTime, Math.random() * 1.5);
      lfo.start();
      nodes.push(src, lfo);
    };
    const tone = (freq: number, gain: number) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gain;
      o.connect(g).connect(out);
      o.start();
      nodes.push(o);
    };
    switch (id) {
      case 'village': bed(650, 'bandpass', 0.05, 0.5, 0.08); bed(3200, 'highpass', 0.008, 0.7, 0.21, 0.9); break;
      case 'garden': bed(1500, 'bandpass', 0.035, 1.4, 2.3, 0.35); bed(500, 'bandpass', 0.03, 0.6, 0.06); break;
      case 'bakery': bed(260, 'lowpass', 0.07, 0.5, 0.05, 0.2); tone(110, 0.012); break;
      case 'sky': bed(380, 'lowpass', 0.05, 0.6, 0.05, 0.7); tone(NOTE(48), 0.008); break;
      case 'cozy': bed(2600, 'highpass', 0.03, 0.5, 0.11, 0.2); bed(200, 'lowpass', 0.04, 0.5, 0.04, 0.3); break;
    }
    return nodes;
  }

  private ambientEvents(id: AmbientId, out: GainNode, tick: number) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + Math.random() * 0.25;
    const chance = (perSec: number) => Math.random() < perSec / 4;
    const chirp = (base: number) => {
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) this.osc(base * rnd(0.95, 1.1), t + i * rnd(0.08, 0.12), 0.06, 'sine', 0.03, out, 0.005, 0.03, base * rnd(1.3, 1.6));
    };
    const twinkle = (g = 0.02) => this.bell(NOTE(pick([91, 93, 96, 98, 100, 103])), t, g, out, 1.4);
    const amb = this.stats;
    switch (id) {
      case 'village':
        if (chance(0.3)) chirp(rnd(2600, 3400));
        if (chance(0.12)) this.noise(t, 0.5, 4200, 0.02, 'bandpass', 2600, out, 0.8, 0.2); // leaves
        if (chance(0.1)) twinkle(0.015);
        break;
      case 'garden':
        if (chance(0.35)) chirp(rnd(2900, 3800));
        if (chance(0.18)) {
          // cricket
          for (let i = 0; i < 4; i++) this.osc(4600, t + i * 0.05, 0.025, 'sine', 0.008, out, 0.003, 0.01);
        }
        if (chance(0.15)) this.osc(rnd(1300, 2000), t, 0.05, 'sine', 0.02, out, 0.003, 0.04, rnd(2200, 2800)); // water plip
        break;
      case 'bakery':
        if (chance(0.12)) this.bell(rnd(2100, 2900), t, 0.012, out, 0.25); // spoon & cup
        if (chance(0.05)) this.noise(t, 1.2, 6000, 0.008, 'highpass', undefined, out, 0.7, 0.2); // gentle sizzle
        if (tick % 80 === 0) { this.bell(NOTE(96), t, 0.02, out, 1.4); this.bell(NOTE(91), t + 0.18, 0.018, out, 1.6); } // oven ding
        break;
      case 'sky':
        if (chance(0.25)) twinkle(0.025);
        if (chance(0.06)) [84, 88, 91].forEach((n, i) => this.bell(NOTE(n + pick([0, 2, 5])), t + i * 0.22, 0.016, out, 2.2)); // celestial chime
        break;
      case 'cozy':
        if (tick % 4 === 0) this.osc(tick % 8 === 0 ? 2300 : 2000, ctx.currentTime + 0.05, 0.012, 'triangle', 0.012, out, 0.001, 0.01); // clock tick-tock
        if (chance(0.8)) this.osc(rnd(1800, 3200), t, 0.02, 'sine', 0.006, out, 0.002, 0.02, rnd(900, 1400)); // raindrops
        if (chance(0.03)) this.noise(t, 0.2, 1200, 0.015, 'bandpass', 600, out, 1); // fire crackle
        break;
    }
    amb.played.ambient++;
  }
}

export const audio = new AudioEngine();
