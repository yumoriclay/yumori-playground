/**
 * Instruments of the rhythm game. Every sound is synthesised here, with short soft
 * attacks and no long noise, so nothing hisses on a phone speaker.
 */
export type BackVoice = 'bass' | 'pad' | 'keys' | 'pluck' | 'koto' | 'mallet' | 'musicbox' | 'sparkle' | 'chip' | 'chipBass'
  | 'kick' | 'snare' | 'clap' | 'shaker' | 'rim' | 'tom' | 'taiko' | 'kane' | 'tick';
export type InstrumentId = 'drum' | 'taiko' | 'tambourine' | 'handbell' | 'windChime' | 'triangle' | 'xylophone' | 'piano' | 'ukulele' | 'flute' | 'pixelBox';

export interface SongOut {
  ctx: BaseAudioContext;
  out: AudioNode;
  noise: AudioBuffer;
}

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** sum of partials with their own decay: bells, bars and strings */
function struck(o: SongOut, f: number, t: number, gain: number, partials: [mul: number, amp: number, decay: number][], type: OscillatorType = 'sine', attack = 0.003) {
  for (const [mul, amp, decay] of partials) {
    if (f * mul > 11000) continue;
    const osc = o.ctx.createOscillator();
    const g = o.ctx.createGain();
    osc.type = type;
    osc.frequency.value = f * mul;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain * amp, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    osc.connect(g).connect(o.out);
    osc.start(t);
    osc.stop(t + attack + decay + 0.03);
  }
}

/** a held tone with soft edges */
function tone(o: SongOut, f: number, t: number, dur: number, gain: number, type: OscillatorType, attack: number, release: number, vibrato = 0) {
  const osc = o.ctx.createOscillator();
  const g = o.ctx.createGain();
  osc.type = type;
  osc.frequency.value = f;
  if (vibrato) {
    const l = o.ctx.createOscillator();
    const lg = o.ctx.createGain();
    l.frequency.value = 5.2;
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(f * vibrato, t + 0.25);
    l.connect(lg).connect(osc.frequency);
    l.start(t);
    l.stop(t + dur + release);
  }
  const hold = Math.max(attack, dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.setValueAtTime(gain, t + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + hold + release);
  osc.connect(g).connect(o.out);
  osc.start(t);
  osc.stop(t + hold + release + 0.03);
}

/** drum skin: a pitch that drops */
function skin(o: SongOut, t: number, from: number, to: number, decay: number, gain: number, type: OscillatorType = 'sine') {
  const osc = o.ctx.createOscillator();
  const g = o.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + decay * 0.6);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  osc.connect(g).connect(o.out);
  osc.start(t);
  osc.stop(t + decay + 0.02);
}

/** very short filtered burst: brushes, claps, shakers */
function brush(o: SongOut, t: number, freq: number, q: number, decay: number, gain: number) {
  const src = o.ctx.createBufferSource();
  const f = o.ctx.createBiquadFilter();
  const g = o.ctx.createGain();
  src.buffer = o.noise;
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  src.connect(f).connect(g).connect(o.out);
  src.start(t, Math.random() * 1.5);
  src.stop(t + decay + 0.02);
}

/** the band behind the player */
export function playBack(o: SongOut, v: BackVoice, midi: number, t: number, dur: number, gain: number) {
  const f = hz(midi);
  switch (v) {
    case 'bass':
      tone(o, f, t, dur, 0.1 * gain, 'triangle', 0.012, 0.08);
      tone(o, f * 2, t, dur * 0.7, 0.035 * gain, 'sine', 0.012, 0.08);
      break;
    case 'pad': tone(o, f, t, dur, 0.016 * gain, 'triangle', 0.18, 0.35); break;
    case 'keys': struck(o, f, t, 0.045 * gain, [[1, 1, Math.max(0.35, dur)], [2, 0.3, 0.3], [4, 0.06, 0.12]], 'sine', 0.006); break;
    case 'pluck': struck(o, f, t, 0.04 * gain, [[1, 1, 0.32], [2, 0.45, 0.2], [3, 0.2, 0.12]], 'triangle'); break;
    case 'koto': struck(o, f, t, 0.055 * gain, [[1, 1, 0.55], [2, 0.6, 0.35], [3, 0.35, 0.2], [5, 0.12, 0.1]], 'triangle', 0.002); break;
    case 'mallet': struck(o, f, t, 0.035 * gain, [[1, 1, 0.3], [4, 0.2, 0.08]]); break;
    case 'musicbox': struck(o, f, t, 0.05 * gain, [[1, 1, 0.9], [2, 0.3, 0.5], [5.4, 0.08, 0.15]]); break;
    case 'sparkle': struck(o, f * 2, t, 0.022 * gain, [[1, 1, 0.7], [2.76, 0.25, 0.25]]); break;
    case 'chip': tone(o, f, t, Math.max(0.04, dur * 0.45), 0.012 * gain, 'square', 0.003, 0.04); break;
    case 'chipBass': tone(o, f, t, dur, 0.085 * gain, 'triangle', 0.004, 0.04); break;
    case 'kick': skin(o, t, 170, 72, 0.16, 0.24 * gain); break;
    case 'snare': skin(o, t, 240, 170, 0.09, 0.08 * gain); brush(o, t, 2400, 0.8, 0.09, 0.1 * gain); break;
    case 'clap': brush(o, t, 1500, 1.4, 0.09, 0.17 * gain); break;
    case 'shaker': brush(o, t, 6200, 1.6, 0.032, 0.05 * gain); break;
    case 'rim': struck(o, 1050, t, 0.07 * gain, [[1, 1, 0.045], [1.6, 0.6, 0.03]], 'triangle', 0.001); break;
    case 'tom': skin(o, t, 250, 140, 0.2, 0.15 * gain); break;
    case 'taiko': skin(o, t, 165, 88, 0.3, 0.19 * gain); skin(o, t, 330, 180, 0.08, 0.06 * gain, 'triangle'); break;
    case 'kane': struck(o, 1870, t, 0.02 * gain, [[1, 1, 0.12], [1.5, 0.6, 0.08]]); break;
    case 'tick': struck(o, 1320, t, 0.09 * gain, [[1, 1, 0.07], [2.7, 0.3, 0.03]], 'sine', 0.001); break;
  }
}

/** the three pads: each instrument has its own body, so they never sound alike */
export function playInstrument(o: SongOut, id: InstrumentId, midi: number, t: number, dur: number, gain: number, hit: 'low' | 'high' | 'tom' = 'low') {
  const f = hz(midi);
  switch (id) {
    case 'drum':
      if (hit === 'high') {
        skin(o, t, 330, 210, 0.13, 0.26 * gain, 'triangle');
        brush(o, t, 2600, 0.9, 0.11, 0.24 * gain);
      } else {
        skin(o, t, hit === 'tom' ? 320 : 230, hit === 'tom' ? 170 : 105, 0.24, 0.4 * gain);
        brush(o, t, 900, 1, 0.03, 0.12 * gain);
      }
      break;
    case 'taiko':
      if (hit === 'high') struck(o, 620, t, 0.3 * gain, [[1, 1, 0.09], [1.62, 0.7, 0.06], [2.9, 0.3, 0.03]], 'triangle', 0.001);
      else {
        skin(o, t, hit === 'tom' ? 260 : 190, hit === 'tom' ? 125 : 92, 0.42, 0.42 * gain);
        skin(o, t, 420, 210, 0.09, 0.14 * gain, 'triangle');
      }
      break;
    case 'tambourine':
      struck(o, hit === 'high' ? 5200 : 4300, t, 0.07 * gain, [[1, 1, 0.16], [1.23, 0.8, 0.13], [1.51, 0.7, 0.1], [1.87, 0.5, 0.08]], 'sine', 0.001);
      struck(o, hit === 'high' ? 5200 : 4300, t + 0.045, 0.04 * gain, [[1.1, 1, 0.1], [1.4, 0.7, 0.08]], 'sine', 0.001);
      skin(o, t, hit === 'high' ? 420 : 300, 200, 0.08, 0.22 * gain, 'triangle');
      break;
    case 'handbell': struck(o, f, t, 0.17 * gain, [[1, 1, 1.5], [2, 0.42, 1], [3, 0.3, 0.6], [4.2, 0.16, 0.35], [6.3, 0.06, 0.15]]); break;
    case 'windChime':
      [0, 7, 12].forEach((st, i) => struck(o, hz(midi + st + (midi > 80 ? 0 : 12)), t + i * 0.055, (0.12 - i * 0.025) * gain, [[1, 1, 1.1], [2.76, 0.35, 0.4], [5.4, 0.1, 0.15]]));
      break;
    case 'triangle': struck(o, hz(midi + 12), t, 0.1 * gain, [[1, 1, 1.7], [2.41, 0.6, 1.1], [3.86, 0.35, 0.7]]); break;
    case 'xylophone':
      struck(o, f, t, 0.24 * gain, [[1, 1, 0.34], [3.93, 0.32, 0.1], [9.2, 0.1, 0.03]], 'sine', 0.001);
      struck(o, 1250, t, 0.07 * gain, [[1, 1, 0.02]], 'triangle', 0.001);
      break;
    case 'piano': struck(o, f, t, 0.17 * gain, [[1, 1, 1], [2, 0.5, 0.7], [3, 0.24, 0.45], [4, 0.14, 0.3], [5, 0.06, 0.2]], 'sine', 0.004); break;
    case 'ukulele': struck(o, f, t, 0.15 * gain, [[1, 1, 0.5], [2, 0.6, 0.3], [3, 0.3, 0.16], [4, 0.14, 0.08]], 'triangle', 0.002); break;
    case 'flute':
      tone(o, f, t, Math.max(0.16, dur * 0.85), 0.15 * gain, 'sine', 0.03, 0.12, 0.006);
      tone(o, f * 2, t, Math.max(0.12, dur * 0.8), 0.03 * gain, 'sine', 0.04, 0.1, 0.006);
      break;
    case 'pixelBox':
      tone(o, f, t, Math.max(0.09, dur * 0.6), 0.05 * gain, 'square', 0.002, 0.06);
      struck(o, f * 2, t, 0.05 * gain, [[1, 1, 0.05]], 'square', 0.001);
      break;
  }
}
