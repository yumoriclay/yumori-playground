import { barsOf, chordOf, melodyOf, swung, type Song } from './songs';
import type { BackVoice } from '../../services/songVoices';

/** One note of the backing band. `lead` notes are the tune (skipped when the player taps them). */
export interface SongEvent {
  beat: number;
  voice: BackVoice | 'lead';
  midi: number;
  len: number;
  gain: number;
}

/** chord tones placed near the middle, so chords move gently from one to the next */
const near = (pcs: number[], centre: number) => pcs.map((pc) => { let m = centre - 6 + ((pc - (centre - 6)) % 12 + 12) % 12; if (m > centre + 6) m -= 12; return m; }).sort((a, b) => a - b);

/** Build the whole band part of a song from its chords and style. */
export function arrange(song: Song): SongEvent[] {
  const ev: SongEvent[] = [];
  const bars = barsOf(song);
  bars.forEach((bar, b) => {
    const t0 = b * song.meter;
    const E = bar.energy;
    const final = b === bars.length - 1;
    const add = (at: number, voice: BackVoice, midi: number, len: number, gain = 1) => ev.push({ beat: swung(song, t0 + at), voice, midi, len, gain });
    const chordAt = (at: number) => chordOf(bar.chords[Math.min(bar.chords.length - 1, Math.floor((at / song.meter) * bar.chords.length))]);
    const lift = bar.lift;
    const tones = (at: number, centre = 62) => near(chordAt(at).tones.map((x) => (x + lift) % 12), centre);
    const bass = (at: number, len: number, step: 'root' | 'fifth' | 'octave' = 'root', gain = 1, voice: BackVoice = 'bass') => {
      const c = chordAt(at);
      let m = 43 + ((c.root + lift - 43) % 12 + 12) % 12; // 43..54
      if (step === 'fifth') m += m + c.fifth > 57 ? c.fifth - 12 : c.fifth;
      if (step === 'octave') m += 12;
      if (m < 41) m += 12;
      add(at, voice, m, len, gain);
    };
    const chord = (at: number, len: number, voice: BackVoice, gain = 1, centre = 62) => tones(at, centre).forEach((m) => add(at, voice, m, len, gain));
    const drum = (voice: BackVoice, at: number[], gain = 1) => at.forEach((x) => add(x, voice, 0, 0.2, gain));
    const eighths = Array.from({ length: song.meter * 2 }, (_, i) => i / 2);
    const steady = E > 1;

    if (final) {
      // everybody lands together
      bass(0, song.meter, 'root', 1, song.style === 'chip' ? 'chipBass' : 'bass');
      chord(0, song.meter, song.style === 'chip' ? 'chip' : 'pad', 1.6);
      tones(0, 74).forEach((m, i) => add(i * 0.25, 'sparkle', m, 1, 0.8));
      drum('kick', [0]);
      if (song.style === 'matsuri') drum('taiko', [0, 2], 1.2);
      return;
    }

    switch (song.style) {
      case 'march':
        bass(0, 0.7);
        bass(2, 0.7, 'fifth');
        [1, 3].forEach((x) => chord(x, 0.35, 'pluck', 0.9));
        drum('kick', steady ? [0, 2] : [0]);
        if (steady) drum('snare', [1, 3], 0.7);
        if (E === 3) {
          drum('snare', [2.5, 3.5], 0.35);
          chord(0, 3.8, 'pad', 0.8);
          [0.5, 1.5, 2.5, 3.5].forEach((x, i) => add(x, 'mallet', tones(x, 74)[i % 3], 0.3, 0.7));
        } else drum('shaker', eighths, 0.6);
        break;
      case 'waltz': {
        bass(0, 2.4, 'root', 0.9);
        if (E === 1) [1, 2].forEach((x) => chord(x, 0.6, 'musicbox', 0.55, 67));
        else [0.5, 1, 1.5, 2, 2.5].forEach((x, i) => add(x, 'musicbox', tones(x, 67)[[1, 2, 0, 2, 1][i]], 0.6, 0.75));
        if (E === 3) {
          chord(0, 2.9, 'pad', 1);
          drum('kick', [0], 0.5);
        }
        if (steady) drum('shaker', [1, 2], 0.6);
        break;
      }
      case 'jpop':
        if (steady) eighths.forEach((x, i) => bass(x, 0.42, i % 4 === 3 ? 'octave' : 'root', 0.9));
        else bass(0, 3);
        (steady ? [0, 1.5, 2.5] : [0, 2]).forEach((x) => chord(x, 0.8, 'keys', 0.8));
        drum('kick', steady ? [0, 1.5, 2] : [0, 2], 0.95);
        if (steady) drum('clap', [1, 3]);
        drum('shaker', eighths, 0.7);
        if (E === 3) eighths.forEach((x, i) => add(x, 'pluck', tones(x, 74)[[0, 1, 2, 1][i % 4] % 3], 0.3, 0.8));
        break;
      case 'lofi':
        bass(0, 1.6, 'root', 0.95);
        if (steady) bass(2.5, 1.2, 'fifth', 0.8);
        chord(0, 3.6, 'keys', 0.85);
        if (steady) eighths.forEach((x, i) => i % 2 && add(x, 'keys', tones(x, 72)[((i - 1) / 2) % 3], 0.7, 0.55));
        drum('kick', steady ? [0, 2.5] : [0], 0.8);
        if (steady) drum('rim', [1, 3], 0.8);
        if (E === 3) {
          chord(0, 3.9, 'pad', 0.9);
          drum('shaker', eighths, 0.5);
        }
        break;
      case 'matsuri':
        if (steady) [0, 1.5, 2].forEach((x) => bass(x, 0.6));
        else bass(0, 1.5);
        eighths.forEach((x, i) => {
          if (E === 1 && i % 2) return;
          const c = tones(x, 64);
          add(x, 'koto', i % 4 === 0 ? c[0] : i % 4 === 2 ? c[c.length - 1] : c[1], 0.5, 0.85);
        });
        drum('taiko', E === 1 ? [0, 0.5, 1.5, 2.5, 3] : [0, 1, 2], 1);
        drum('rim', E === 1 ? [3.5] : [1.5, 3, 3.5], 0.9);
        if (E === 3) drum('kane', [0.5, 1.5, 2.5, 3.5], 0.7);
        break;
      case 'bossa': {
        bass(0, 1.3);
        bass(1.5, 0.45, 'fifth', 0.8);
        bass(2, 1.3, 'fifth');
        bass(3.5, 0.45, 'root', 0.8);
        (b % 2 ? [0.5, 1.5, 3] : [0, 1, 2.5]).forEach((x) => chord(x, 0.45, 'pluck', 0.85));
        drum('rim', b % 2 ? [1, 2] : [0, 1.5, 3], 0.75);
        if (steady) drum('shaker', eighths, 0.65);
        if (steady) drum('kick', [0, 2], 0.5);
        if (E === 3) chord(0, 3.9, 'pad', 0.75);
        break;
      }
      case 'disco':
        if (steady) eighths.forEach((x, i) => bass(x, 0.36, i % 2 ? 'octave' : 'root', i % 2 ? 0.7 : 1));
        else [0, 0.75, 1.5, 2.5, 3.5].forEach((x) => bass(x, 0.4));
        drum('kick', [0, 1, 2, 3], 0.9);
        if (steady) drum('clap', [1, 3]);
        drum('shaker', [0.5, 1.5, 2.5, 3.5], 1);
        (E === 1 ? [0.5, 2.5] : [0.5, 1.5, 2.25, 3.5]).forEach((x) => chord(x, 0.25, 'keys', 0.85));
        if (E === 3) {
          chord(0, 3.9, 'pad', 0.9);
          [0, 0.75, 1.5, 2.25, 3].forEach((x, i) => add(x, 'mallet', tones(x, 76)[i % 3], 0.3, 0.6));
        }
        break;
      case 'chip':
        eighths.forEach((x, i) => (steady || i % 2 === 0) && bass(x, 0.35, i % 4 === 2 ? 'fifth' : i % 4 === 3 ? 'octave' : 'root', 0.9, 'chipBass'));
        Array.from({ length: E === 1 ? 8 : 16 }, (_, i) => (E === 1 ? i / 2 : i / 4)).forEach((x, i) => add(x, 'chip', tones(x, E === 3 ? 72 : 66)[i % 3], 0.2, 0.75));
        drum('kick', steady ? [0, 1.5, 2] : [0, 2], 0.8);
        if (steady) drum('snare', [1, 3], 0.75);
        break;
    }

    // a little turn at the end of each section leads into the next one
    if (bar.last) {
      const end = song.meter - 1;
      if (song.style === 'matsuri') drum('taiko', [end, end + 0.5, end + 0.75], 1.1);
      else if (song.style === 'waltz' || song.style === 'lofi') tones(end, 76).forEach((m, i) => add(end + i * 0.25, 'sparkle', m, 0.8, 0.7));
      else drum('tom', [end, end + 0.25, end + 0.5, end + 0.75], 0.8);
    } else if (b > 0 && bars[b - 1].last) tones(0, 78).forEach((m, i) => add(i * 0.125, 'sparkle', m, 1, 0.7));
  });

  melodyOf(song).forEach((n) => ev.push({ beat: swung(song, n.beat), voice: 'lead', midi: n.midi, len: n.len, gain: 1 }));
  return ev.sort((a, b) => a.beat - b.beat);
}

/** chord tones sounding at a beat, close to where the tune is (for free taps) */
export function harmonyAt(song: Song, beat: number, centre = 74): number[] {
  const bars = barsOf(song);
  const bar = bars[Math.max(0, Math.min(bars.length - 1, Math.floor(beat / song.meter)))];
  const inBar = ((beat % song.meter) + song.meter) % song.meter;
  const c = chordOf(bar.chords[Math.min(bar.chords.length - 1, Math.floor((inBar / song.meter) * bar.chords.length))]);
  return near(c.tones.map((x) => (x + bar.lift) % 12), centre);
}
