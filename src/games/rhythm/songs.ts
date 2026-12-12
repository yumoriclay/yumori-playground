/**
 * Little Rhythm Parade — three original tunes written for Yumori.
 * Melodies are written as eighth-note tokens: a note name, "." for a rest, "-" to hold.
 */

export type RhythmLevel = 'easy' | 'normal' | 'hard';

export interface Song {
  id: 'march' | 'lullaby' | 'parade' | 'snowfall' | 'festival';
  bpm: number;
  art: string;
  /** collectible instrument earned by clearing it */
  instrument: string;
  color: string;
  melody: string[]; // one string per bar, 8 tokens each
  bass: number[]; // root midi per bar
  chord: number[][]; // chord tones per bar (midi)
  drums: 'march' | 'soft' | 'bouncy';
}

export interface ChartNote {
  /** beat index (from the song start) */
  beat: number;
  time: number; // seconds from song start
  lane: 0 | 1 | 2;
  midi: number;
}

export interface MelodyNote {
  beat: number;
  midi: number;
  len: number; // beats
}

const C = [48, 60, 64, 67], Am = [45, 57, 60, 64], F = [41, 57, 60, 65], G = [43, 55, 59, 62], Dm = [50, 57, 62, 65], Em = [40, 55, 59, 64], D = [50, 57, 62, 66];
const Bb = [46, 58, 62, 65], Gm = [43, 55, 58, 62], E = [40, 56, 59, 64];

/** the first three songs (the Rhythm Master badge) */
export const FIRST_SONGS = ['march', 'lullaby', 'parade'];

export const SONGS: Song[] = [
  {
    id: 'march',
    bpm: 100,
    art: 'drum',
    instrument: 'drum',
    color: '#ffd6e4',
    drums: 'march',
    melody: [
      'C5 . E5 . G5 . E5 .', 'A5 . G5 . E5 - - .', 'D5 . F5 . A5 . G5 .', 'E5 . D5 . C5 - - .',
      'C5 E5 G5 . A5 . G5 .', 'E5 . G5 . C6 - - .', 'A5 G5 E5 . D5 . E5 .', 'C5 - - . . . . .',
      'E5 . E5 G5 A5 . G5 .', 'C6 . A5 . G5 - - .', 'F5 . A5 . G5 . E5 .', 'D5 . E5 . D5 - - .',
      'C5 E5 G5 . A5 . C6 .', 'A5 . G5 . E5 - G5 .', 'A5 G5 E5 . D5 . E5 .', 'C5 - - . . . . .',
    ],
    bass: [48, 45, 41, 43, 48, 45, 50, 48, 48, 45, 41, 43, 48, 45, 50, 48],
    chord: [C, Am, F, G, C, Am, Dm, C, C, Am, F, G, C, Am, Dm, C],
  },
  {
    id: 'lullaby',
    bpm: 88,
    art: 'handbell',
    instrument: 'handbell',
    color: '#e7dcff',
    drums: 'soft',
    melody: [
      'E5 - G5 . A5 - G5 .', 'E5 - D5 . C5 - - .', 'D5 - E5 . G5 - E5 .', 'D5 - - - . . . .',
      'E5 - G5 . A5 - C6 .', 'B5 - A5 . G5 - - .', 'A5 . G5 . E5 . D5 .', 'C5 - - - . . . .',
      'G5 . A5 . C6 - A5 .', 'G5 - E5 . D5 - - .', 'E5 . G5 . A5 - G5 .', 'E5 - - - . . . .',
      'C6 . B5 . A5 - G5 .', 'E5 - G5 . A5 - - .', 'G5 . E5 . D5 . E5 .', 'C5 - - - . . . .',
    ],
    bass: [48, 45, 43, 43, 48, 40, 41, 48, 41, 45, 48, 45, 41, 48, 43, 48],
    chord: [C, Am, G, G, C, Em, F, C, F, Am, C, Am, F, C, G, C],
  },
  {
    id: 'parade',
    bpm: 120,
    art: 'xylophone',
    instrument: 'xylophone',
    color: '#fff0a8',
    drums: 'bouncy',
    melody: [
      'G5 . B5 D6 . B5 G5 .', 'A5 . F#5 . D5 - - .', 'G5 B5 D6 . E6 . D6 .', 'B5 . A5 . G5 - - .',
      'E5 G5 . E5 D5 . G5 .', 'A5 B5 A5 . F#5 . D5 .', 'G5 . A5 B5 C6 . B5 A5', 'G5 - - . D5 E5 F#5 .',
      'G5 . B5 D6 . B5 G5 .', 'A5 . F#5 . D5 - A5 .', 'B5 C6 D6 . E6 . G6 .', 'E6 . D6 . B5 - - .',
      'C6 . B5 . A5 G5 E5 .', 'D5 . G5 . B5 . A5 .', 'G5 B5 A5 F#5 G5 . D6 .', 'G5 - - . . . . .',
    ],
    bass: [43, 50, 43, 43, 40, 50, 43, 43, 43, 50, 43, 40, 48, 50, 50, 43],
    chord: [G, D, G, G, Em, D, G, G, G, D, G, Em, C, D, D, G],
  },
  {
    id: 'snowfall',
    bpm: 92,
    art: 'windChime',
    instrument: 'windChime',
    color: '#d6f0ff',
    drums: 'soft',
    melody: [
      'F5 . A5 . C6 - A5 .', 'D5 . F5 . A5 - - .', 'A#5 . A5 . G5 . F5 .', 'G5 - - - . . . .',
      'A5 . C6 . F6 - C6 .', 'D6 . C6 . A5 - - .', 'G5 . A#5 . A5 . G5 .', 'F5 - - - . . . .',
      'D6 . C6 . A#5 . A5 .', 'C6 - A5 . F5 - - .', 'G5 . A5 . A#5 . D6 .', 'C6 - - - . . . .',
      'A5 . C6 . F6 . E6 .', 'D6 - C6 . A5 . F5 .', 'G5 . A5 . G5 . E5 .', 'F5 - - - . . . .',
    ],
    bass: [41, 50, 46, 48, 41, 50, 43, 41, 46, 41, 43, 48, 41, 50, 48, 41],
    chord: [F, Dm, Bb, C, F, Dm, Gm, F, Bb, F, Gm, C, F, Dm, C, F],
  },
  {
    id: 'festival',
    bpm: 132,
    art: 'balloon',
    instrument: 'balloon',
    color: '#ffe3d6',
    drums: 'bouncy',
    melody: [
      'A5 . C6 A5 E5 . A5 .', 'F5 . A5 . C6 . A5 .', 'G5 B5 D6 . B5 . G5 .', 'E5 . G5 . C6 - - .',
      'A5 C6 E6 . D6 C6 A5 .', 'C6 . A5 . F5 . A5 .', 'B5 . D6 . G5 A5 B5 .', 'A5 - - . E5 . A5 .',
      'F5 A5 C6 . A5 . C6 .', 'E6 . D6 C6 G5 . C6 .', 'D6 . F6 . E6 D6 A5 .', 'G#5 . B5 . E6 - - .',
      'A5 C6 E6 . A6 . E6 .', 'F6 . E6 . C6 . A5 .', 'B5 . D6 . G6 . B5 .', 'A5 - - . . . . .',
    ],
    bass: [45, 41, 43, 48, 45, 41, 43, 45, 41, 48, 50, 40, 45, 41, 43, 45],
    chord: [Am, F, G, C, Am, F, G, Am, F, C, Dm, E, Am, F, G, Am],
  },
];

const NAMES: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export function midiOf(tok: string) {
  const m = /^([A-G]#?)(\d)$/.exec(tok);
  if (!m) return null;
  return 12 * (Number(m[2]) + 1) + NAMES[m[1]];
}

export function melodyOf(song: Song): MelodyNote[] {
  const notes: MelodyNote[] = [];
  song.melody.forEach((bar, b) => {
    bar.split(/\s+/).forEach((tok, i) => {
      const beat = b * 4 + i / 2;
      if (tok === '-') {
        if (notes.length) notes[notes.length - 1].len += 0.5;
        return;
      }
      const midi = midiOf(tok);
      if (midi !== null) notes.push({ beat, midi, len: 0.5 });
    });
  });
  return notes;
}

export const LEAD_IN_BEATS = 4;
export const songBeats = (song: Song) => song.melody.length * 4;
export const songSeconds = (song: Song) => ((songBeats(song) + LEAD_IN_BEATS) * 60) / song.bpm;

/** chart for a difficulty, built from the melody so taps always land on music */
export function chartOf(song: Song, level: RhythmLevel): ChartNote[] {
  const mel = melodyOf(song);
  const pitches = [...new Set(mel.map((n) => n.midi))].sort((a, b) => a - b);
  const laneOf = (midi: number) => Math.min(2, Math.floor((pitches.indexOf(midi) * 3) / pitches.length)) as 0 | 1 | 2;
  const minGap = level === 'easy' ? 1 : level === 'normal' ? 0.5 : 0.5;
  const out: ChartNote[] = [];
  let last = -9;
  for (const n of mel) {
    if (level === 'easy' && n.beat % 1 !== 0) continue;
    if (n.beat - last < minGap) continue;
    // normal skips quick runs of eighths after a long sequence to stay readable
    if (level === 'normal' && n.beat % 1 !== 0 && n.beat - last < 1 && out.length && out[out.length - 1].beat % 1 !== 0) continue;
    out.push({ beat: n.beat, time: 0, lane: laneOf(n.midi), midi: n.midi });
    last = n.beat;
  }
  if (level === 'hard') {
    // add a beat tap in the middle lane where the melody rests on a strong beat
    const taken = new Set(out.map((n) => n.beat));
    for (let b = 0; b < songBeats(song); b += 2) if (!taken.has(b) && !taken.has(b - 0.5) && !taken.has(b + 0.5)) out.push({ beat: b, time: 0, lane: 1, midi: 0 });
    out.sort((a, b) => a.beat - b.beat);
  }
  const spb = 60 / song.bpm;
  return out.map((n) => ({ ...n, time: (n.beat + LEAD_IN_BEATS) * spb }));
}

/** timing windows (seconds) */
export const WINDOW = { perfect: 0.07, good: 0.14, miss: 0.2 };

export function rankOf(acc: number, misses: number) {
  if (acc >= 0.97 && misses === 0) return 'S';
  if (acc >= 0.9) return 'A';
  if (acc >= 0.75) return 'B';
  if (acc >= 0.55) return 'C';
  return 'D';
}
export const starsOf = (rank: string) => (rank === 'S' || rank === 'A' ? 3 : rank === 'B' ? 2 : rank === 'C' ? 1 : 0);
export const CLEAR_RANKS = ['S', 'A', 'B', 'C'];

export function songUnlocked(cleared: string[], i: number) {
  return i === 0 || cleared.includes(SONGS[i - 1].id);
}
