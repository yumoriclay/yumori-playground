/**
 * Yumori audio engine.
 *
 * All music and sound effects are synthesised live with the Web Audio API:
 * they are 100% original, weigh 0 KB of downloads and work offline.
 *
 * Browsers block audio until the user interacts with the page, so the
 * AudioContext is only created on the first pointer/key interaction.
 * Nothing ever plays before that.
 */

export type SfxName =
  | 'tap' | 'pop' | 'flip' | 'match' | 'miss' | 'sparkle' | 'star' | 'win' | 'badge'
  | 'crunch' | 'munch' | 'slurp' | 'sour' | 'giggle' | 'pet' | 'place' | 'remove'
  | 'boing' | 'yawn' | 'hint' | 'bubble' | 'open' | 'whoosh' | 'switch';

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

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private echo!: DelayNode;
  private noiseBuf: AudioBuffer | null = null;

  private musicOn = true;
  private sfxOn = true;
  private unlocked = false;
  private timer: number | null = null;
  private step = 0;
  private nextTime = 0;
  private melody: (number | null)[] = [];
  private listeners = new Set<() => void>();

  init(music: boolean, sfx: boolean) {
    this.musicOn = music;
    this.sfxOn = sfx;
    // Browsers only allow audio to start inside a real user gesture. On phones,
    // `pointerdown` from a finger does NOT count (Chrome & Safari need
    // touchend / pointerup / click), so we listen to all of them and keep
    // listening: every tap re-wakes the audio if the OS suspended it
    // (iOS "interrupted" state after a call, lock screen, etc.).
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
    // 32 half-beat slots of melody, with gentle rests
    this.melody = Array.from({ length: 64 }, (_, i) => (i % 2 === 1 || rand() < 0.45 ? null : PENTA[Math.floor(rand() * PENTA.length)]));
  }

  get isUnlocked() {
    return this.unlocked;
  }

  onUnlock(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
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
    // Some WebKit versions only unlock when a sound is started inside the gesture.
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
    if (this.musicOn) this.startMusic();
    this.listeners.forEach((f) => f());
  }

  /**
   * iPhone/iPad silence Web Audio when the ring/silent switch is on.
   * Ask for the "playback" audio session (Safari 16.4+), and on older iOS
   * play a looping silent <audio> element, which has the same effect.
   */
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
        this.iosSessionDone = false; // try again on the next tap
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
      this.master.connect(comp).connect(ctx.destination);

      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0;
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.9;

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
      this.musicBus.connect(this.master);
      this.musicBus.connect(this.echo);
      this.sfxBus.connect(this.master);

      const len = ctx.sampleRate * 0.5;
      this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    } catch {
      /* audio unsupported: stay silent */
    }
  }

  setMusic(on: boolean) {
    this.musicOn = on;
    if (!this.ctx || !this.unlocked) return;
    if (on) this.startMusic();
    else this.stopMusic();
  }

  setSfx(on: boolean) {
    this.sfxOn = on;
  }

  // ---------------- music ----------------
  private startMusic() {
    if (!this.ctx || this.timer !== null) return;
    const ctx = this.ctx;
    this.musicBus.gain.cancelScheduledValues(ctx.currentTime);
    this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, ctx.currentTime);
    this.musicBus.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 2.5);
    this.nextTime = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 90);
  }

  private stopMusic() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    this.musicBus.gain.cancelScheduledValues(ctx.currentTime);
    this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, ctx.currentTime);
    this.musicBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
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
    if (pos === 0) {
      this.voice(NOTE(chord[0]), t, EIGHTH * 8, 'sine', 0.22, this.musicBus, 0.08, 0.9);
      // pad
      for (const n of chord.slice(1, 4)) this.voice(NOTE(n), t, EIGHTH * 8, 'triangle', 0.035, this.musicBus, 1.2, 1.4);
    }
    // music-box arpeggio
    const pattern = [1, 3, 2, 4, 3, 2, 4, 3];
    if (!(pos === 7 && bar % 2 === 1)) {
      this.bell(NOTE(chord[pattern[pos]] + 12), t, 0.05, this.musicBus, 1.1);
    }
    // sparse melody in the second half of each 16-bar loop
    const m = this.melody[step % 64];
    if (m && step >= 32) this.bell(NOTE(m + 12), t, 0.06, this.musicBus, 1.6);
  }

  // ---------------- building blocks ----------------
  private voice(freq: number, t: number, dur: number, type: OscillatorType, gain: number, out: AudioNode, attack = 0.005, release = 0.2, slideTo?: number) {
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

  private noise(t: number, dur: number, freq: number, gain: number, type: BiquadFilterType = 'bandpass', sweepTo?: number) {
    const ctx = this.ctx!;
    if (!this.noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.sfxBus);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // ---------------- sound effects ----------------
  play(name: SfxName) {
    if (!this.sfxOn || !this.ctx) return;
    if (this.ctx.state !== 'running') {
      void this.ctx.resume().catch(() => undefined);
      return;
    }
    const t = this.ctx.currentTime + 0.01;
    const out = this.sfxBus;
    const v = this.voice.bind(this);
    const b = (n: number, dt: number, g = 0.22, d = 0.7) => this.bell(NOTE(n), t + dt, g, out, d);
    switch (name) {
      case 'tap':
        v(880, t, 0.05, 'sine', 0.18, out, 0.003, 0.05, 1200);
        break;
      case 'switch':
        v(660, t, 0.04, 'triangle', 0.15, out, 0.003, 0.04);
        v(990, t + 0.05, 0.05, 'triangle', 0.15, out, 0.003, 0.05);
        break;
      case 'pop':
        v(420, t, 0.07, 'sine', 0.3, out, 0.003, 0.05, 980);
        break;
      case 'bubble':
        v(500 + Math.random() * 300, t, 0.06, 'sine', 0.26, out, 0.002, 0.04, 1500);
        break;
      case 'flip':
        this.noise(t, 0.08, 2400, 0.25);
        v(620, t, 0.05, 'triangle', 0.1, out, 0.003, 0.04, 760);
        break;
      case 'match':
        b(84, 0, 0.2); b(88, 0.08, 0.2); b(91, 0.16, 0.22, 1);
        break;
      case 'miss':
        v(392, t, 0.12, 'triangle', 0.16, out, 0.01, 0.08, 370);
        v(330, t + 0.15, 0.16, 'triangle', 0.16, out, 0.01, 0.1, 300);
        break;
      case 'star':
        b(88, 0, 0.22); b(95, 0.06, 0.18, 1.1);
        break;
      case 'sparkle':
        [91, 96, 93, 100, 98].forEach((n, i) => b(n, i * 0.045, 0.1, 0.5));
        break;
      case 'hint':
        b(84, 0, 0.14); b(91, 0.12, 0.12); b(88, 0.24, 0.12, 1);
        break;
      case 'win':
        [72, 76, 79, 84, 88].forEach((n, i) => b(n, i * 0.1, 0.2, 0.9));
        [84, 88, 91].forEach((n) => b(n, 0.55, 0.12, 1.6));
        v(NOTE(48), t + 0.55, 1, 'sine', 0.2, out, 0.02, 0.8);
        break;
      case 'badge':
        [79, 84, 88, 91, 96].forEach((n, i) => b(n, i * 0.07, 0.16, 1.1));
        this.noise(t + 0.35, 0.6, 6000, 0.05, 'highpass');
        break;
      case 'crunch':
        [0, 0.09, 0.2].forEach((dt) => this.noise(t + dt, 0.06, 1800 + Math.random() * 1500, 0.4));
        break;
      case 'munch':
        v(300, t, 0.08, 'triangle', 0.22, out, 0.005, 0.05, 220);
        v(320, t + 0.16, 0.08, 'triangle', 0.22, out, 0.005, 0.05, 230);
        break;
      case 'slurp':
        v(300, t, 0.35, 'sine', 0.2, out, 0.02, 0.1, 900);
        break;
      case 'sour':
        v(700, t, 0.4, 'square', 0.04, out, 0.01, 0.1, 500);
        v(705, t, 0.4, 'triangle', 0.12, out, 0.01, 0.1, 480);
        break;
      case 'giggle':
        [900, 1150, 960, 1220, 1020].forEach((f, i) => v(f, t + i * 0.07, 0.05, 'triangle', 0.14, out, 0.004, 0.03, f * 0.85));
        break;
      case 'pet':
        v(520, t, 0.25, 'sine', 0.16, out, 0.04, 0.15, 680);
        break;
      case 'place':
        v(380, t, 0.1, 'sine', 0.3, out, 0.003, 0.06, 180);
        b(91, 0.05, 0.06, 0.4);
        break;
      case 'remove':
        this.noise(t, 0.25, 600, 0.25, 'bandpass', 3000);
        break;
      case 'whoosh':
        this.noise(t, 0.3, 400, 0.18, 'bandpass', 2400);
        break;
      case 'open':
        this.noise(t, 0.25, 800, 0.15, 'bandpass', 3000);
        b(88, 0.15, 0.14); b(96, 0.25, 0.12, 1);
        break;
      case 'boing':
        v(180, t, 0.18, 'sine', 0.3, out, 0.005, 0.1, 620);
        break;
      case 'yawn':
        v(520, t, 0.7, 'triangle', 0.12, out, 0.1, 0.3, 260);
        break;
    }
  }
}

export const audio = new AudioEngine();
