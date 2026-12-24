import { audio } from '../../services/audio';
import { playBack, playInstrument, type InstrumentId } from '../../services/songVoices';
import { arrange, type SongEvent } from './arrange';
import type { Song } from './songs';

export type Band = [InstrumentId, InstrumentId, InstrumentId];

/** Feeds a song to the audio clock a quarter second ahead. Used by the game and the previews. */
export class BandPlayer {
  private events: SongEvent[];
  private i = 0;
  private spb: number;
  private band: Band;
  private leadGain: number;
  /** audio-clock time of beat 0 */
  t0 = 0;

  constructor(song: Song, band: Band, opts: { leadGain?: number; from?: number; to?: number; skip?: (e: SongEvent) => boolean } = {}) {
    const { from = 0, to = Infinity, skip } = opts;
    this.events = arrange(song).filter((e) => e.beat >= from && e.beat < to && !skip?.(e));
    this.spb = 60 / song.bpm;
    this.band = band;
    this.leadGain = opts.leadGain ?? 1;
  }

  get done() {
    return this.i >= this.events.length;
  }

  pump(ahead = 0.25) {
    const o = audio.songOut();
    const now = audio.now();
    while (this.i < this.events.length) {
      const e = this.events[this.i];
      const when = this.t0 + e.beat * this.spb;
      if (when > now + ahead) break;
      this.i++;
      if (!o || when < now - 0.05) continue; // sound off, or the phone fell behind: skip instead of bunching up
      const t = Math.max(when, now);
      if (e.voice === 'lead') playInstrument(o, this.band[e.len >= 1.5 ? 1 : 2], e.midi, t, e.len * this.spb, e.gain * this.leadGain);
      else playBack(o, e.voice, e.midi, t, e.len * this.spb, e.gain);
    }
  }
}

/** one sound from a pad, right now */
export function strike(id: InstrumentId, midi: number, gain = 1, dur = 0.3, hit: 'low' | 'high' | 'tom' = 'low') {
  const o = audio.songOut();
  if (o) playInstrument(o, id, midi, audio.now(), dur, gain, hit);
}
