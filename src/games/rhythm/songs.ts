/**
 * Little Rhythm Parade: original tunes written for Yumori.
 *
 * A song is a few sections ("parts"); each bar is written "chords | melody".
 * Melody tokens split the bar evenly: a note name, "." for a rest, "-" to hold.
 * The arrangement (bass, chords, percussion) is made from the chords in arrange.ts.
 */

export type RhythmLevel = 'easy' | 'normal' | 'hard';
export type SongId = 'march' | 'lullaby' | 'parade' | 'snowfall' | 'festival' | 'cafe' | 'disco' | 'pixel';
export type Style = 'march' | 'waltz' | 'jpop' | 'lofi' | 'matsuri' | 'bossa' | 'disco' | 'chip';

export interface Section {
  part: string;
  /** how full the band plays: 1 light, 2 verse, 3 chorus */
  energy: 1 | 2 | 3;
  /** semitones up (a key change keeps the last chorus exciting) */
  lift?: number;
  /** only these bars of the part */
  from?: number;
  to?: number;
}

export interface Song {
  id: SongId;
  bpm: number;
  /** beats per bar */
  meter: 3 | 4;
  /** how late the off-beat eighths fall (beats) */
  swing: number;
  style: Style;
  art: string;
  /** collectible instrument earned by clearing it */
  instrument: string;
  color: string;
  /** different songs to clear before this one opens (0 = open from the start) */
  need: number;
  parts: Record<string, string[]>;
  form: Section[];
  /** section where the preview starts */
  hook: number;
}

export interface Bar {
  chords: string[];
  melody: string[];
  energy: 1 | 2 | 3;
  lift: number;
  section: number;
  /** last bar of its section */
  last: boolean;
}

export interface ChartNote {
  /** beat index (from the song start) */
  beat: number;
  time: number; // seconds from song start
  lane: 0 | 1 | 2;
  midi: number;
  /** beats to keep holding (0 = a tap) */
  hold: number;
  /** drum lane: which part of the drum */
  hit?: 'low' | 'high' | 'tom';
}

export interface MelodyNote {
  beat: number;
  midi: number;
  len: number; // beats
}

/** the first three songs (the Rhythm Master badge) and the first five (Grand Parade) */
export const FIRST_SONGS: SongId[] = ['march', 'lullaby', 'parade'];
export const PARADE_SONGS: SongId[] = ['march', 'lullaby', 'parade', 'snowfall', 'festival'];

export const SONGS: Song[] = [
  {
    // a skipping march: long-short steps, brave chorus, sneaky middle
    id: 'march', bpm: 112, meter: 4, swing: 0.12, style: 'march', art: 'mushroom', instrument: 'drum', color: '#ffd6e4', need: 0, hook: 2,
    parts: {
      intro: ['C | . . . . . . . .', 'G7 | . . . . G5 . A5 B5'],
      a: [
        'C | E5 - G5 E5 C5 . E5 .', 'F | F5 - A5 F5 C5 . F5 .', 'C | E5 - G5 C6 - B5 G5 .', 'G7 | A5 G5 F5 D5 G5 - - .',
        'Am | C6 - B5 A5 E5 . A5 .', 'F | A5 - G5 F5 C5 . F5 .', 'Dm7 G7 | D5 F5 A5 F5 G5 B5 D6 .', 'C | C6 - - - . . G5 .',
      ],
      b: [
        'F | A5 . A5 C6 - A5 F5 .', 'G | B5 . B5 D6 - B5 G5 .', 'Em | G5 . B5 E6 - D6 B5 .', 'Am | C6 - - - . E5 A5 B5',
        'F | C6 . A5 C6 - A5 F5 .', 'G | D6 . B5 D6 - B5 G5 .', 'C G | E6 - C6 . D6 - B5 .', 'C | C6 - - - . . . .',
      ],
      c: ['Am | A4 . C5 . E5 - D#5 .', 'Dm | D5 . F5 . A5 - G#5 .', 'G7 | G5 . B5 . D6 - C6 .', 'G7 | B5 A5 G5 F5 D5 - - .'],
      end: ['C G | G5 E5 G5 C6 B5 G5 B5 D6', 'C | C6 . . . C6 . . .'],
    },
    form: [{ part: 'intro', energy: 1 }, { part: 'a', energy: 2 }, { part: 'b', energy: 3 }, { part: 'c', energy: 1 }, { part: 'b', energy: 3, lift: 2 }, { part: 'end', energy: 3, lift: 2 }],
  },
  {
    // a music-box waltz in three
    id: 'lullaby', bpm: 104, meter: 3, swing: 0, style: 'waltz', art: 'moon', instrument: 'handbell', color: '#e7dcff', need: 0, hook: 2,
    parts: {
      intro: ['G | . . . . . .', 'D | . . . . D5 -'],
      a: [
        'G | G5 - - B5 D6 -', 'Em7 | B5 - A5 - G5 -', 'C | E5 - - G5 C6 -', 'D | A5 - - - . .',
        'Bm | B5 - - D6 B5 -', 'Em | G5 - B5 - G5 -', 'Am7 D7 | A5 - C6 - F#5 -', 'G | G5 - - - . .',
      ],
      b: [
        'C | E6 - - D6 C6 -', 'G | D6 - B5 - G5 -', 'Am | C6 - - B5 A5 -', 'Em | B5 - - - G5 A5',
        'C | C6 - - D6 E6 -', 'G | D6 - G5 - B5 -', 'Am7 D7 | A5 B5 C6 - F#5 -', 'G | G5 - - - . .',
      ],
      c: ['Em | E5 G5 B5 - G5 -', 'Bm | D5 F#5 B5 - F#5 -', 'C | C5 E5 G5 - E5 -', 'D7 | D5 F#5 A5 C6 - -'],
      end: ['Am7 D7 | A5 - C6 - F#5 -', 'G | G5 - B5 - D6 -', 'G | G6 - - - . .'],
    },
    form: [{ part: 'intro', energy: 1 }, { part: 'a', energy: 2 }, { part: 'b', energy: 3 }, { part: 'c', energy: 1 }, { part: 'a', energy: 2 }, { part: 'b', energy: 3, lift: 2 }, { part: 'end', energy: 1, lift: 2 }],
  },
  {
    // bright, bouncy pop with off-beat pushes
    id: 'parade', bpm: 132, meter: 4, swing: 0, style: 'jpop', art: 'candy', instrument: 'xylophone', color: '#fff0a8', need: 0, hook: 2,
    parts: {
      intro: ['Cmaj7 | . . . . . . . .', 'D | . . . . B5 . D6 .'],
      a: [
        'G | B4 . D5 . G5 . F#5 G5', 'D | A5 - F#5 . D5 . . .', 'Em | G5 . B5 . G5 . F#5 G5', 'Bm | F#5 - D5 . B4 . . .',
        'C | C5 . E5 . G5 . F#5 G5', 'G | B5 - G5 . D5 . G5 .', 'Am7 | A5 . G5 . E5 . C5 .', 'D7 | D5 F#5 A5 . C6 . A5 .',
      ],
      b: [
        'Cmaj7 | E6 . D6 B5 - . G5 A5', 'D | A5 - . F#5 - - D5 .', 'Bm7 | F#5 . A5 . D6 - B5 A5', 'Em | B5 - - - . . G5 B5',
        'Cmaj7 | E6 . D6 B5 - . D6 E6', 'D | F#6 - E6 . D6 . A5 .', 'Am7 D7 | C6 . B5 A5 - . F#5 .', 'G | G5 - - - . . . .',
      ],
      c: ['Em | E6 . B5 . G5 . B5 .', 'C | E6 . C6 . G5 . C6 .', 'Am | C6 . A5 . E5 . A5 .', 'D7 | D6 D6 . D6 . D6 - .'],
      end: ['Am7 D7 | C6 . B5 A5 - . F#5 .', 'G | G5 . B5 . D6 . G6 .'],
    },
    form: [{ part: 'intro', energy: 1 }, { part: 'a', energy: 2 }, { part: 'b', energy: 3 }, { part: 'c', energy: 1 }, { part: 'b', energy: 3, lift: 2 }, { part: 'end', energy: 3, lift: 2 }],
  },
  {
    // slow and warm, soft keys and lots of air
    id: 'snowfall', bpm: 86, meter: 4, swing: 0.1, style: 'lofi', art: 'snowflake', instrument: 'windChime', color: '#d6f0ff', need: 0, hook: 2,
    parts: {
      intro: ['Bbmaj7 | . . . . . . . .', 'C | . . . . C5 D5 E5 G5'],
      a: [
        'Fmaj7 | A5 - - C6 A5 - G5 -', 'C | G5 - - - . E5 F5 G5', 'Dm7 | A5 - F5 - D5 - - E5', 'Bbmaj7 | F5 - - - . . D5 F5',
        'Gm7 | G5 - A#5 - A5 - G5 -', 'C | E5 - G5 - C6 - - .', 'Bb C | D5 - F5 - G5 - E5 -', 'F | F5 - - - . . C6 -',
      ],
      b: [
        'Bbmaj7 | D6 - - C6 A5 - F5 -', 'C | E5 - G5 - C6 - - .', 'Am7 | C6 - - G5 E5 - G5 -', 'Dm | F5 - A5 - D6 - - .',
        'Gm7 | D6 - C6 - A#5 - G5 -', 'Am7 | C6 - A5 - G5 - E5 -', 'Bb C | D5 - F5 - G5 A5 C6 -', 'F | A5 - - - . . . .',
      ],
      c: ['Dm | D6 . A5 . F5 . A5 .', 'Am | C6 . A5 . E5 . A5 .', 'Bb | A#5 . F5 . D5 . F5 .', 'C7 | G5 - A#5 - C6 - - .'],
      end: ['Bb C | D5 - F5 - G5 - E5 -', 'F | F5 - A5 - C6 - - -'],
    },
    form: [{ part: 'intro', energy: 1 }, { part: 'a', energy: 2 }, { part: 'b', energy: 3 }, { part: 'c', energy: 1 }, { part: 'b', energy: 3, from: 4 }, { part: 'end', energy: 1 }],
  },
  {
    // summer festival: taiko, koto and a five-note scale
    id: 'festival', bpm: 126, meter: 4, swing: 0, style: 'matsuri', art: 'paperLantern', instrument: 'taiko', color: '#ffe3d6', need: 0, hook: 2,
    parts: {
      intro: ['Am | . . . . . . . .', 'Am | . . . . E5 . G5 .'],
      a: [
        'Am | A5 . A5 G5 E5 . G5 .', 'Am | A5 - C6 - A5 . . .', 'Dm | D6 . C6 A5 C6 . A5 .', 'Em | G5 - E5 - . . E5 G5',
        'Am | A5 . A5 C6 D6 . C6 .', 'F | A5 - C6 - A5 . G5 .', 'G | D5 . E5 G5 . E5 D5 .', 'Am | E5 - - - . . G5 A5',
      ],
      b: [
        'F | C6 . C6 D6 C6 . A5 .', 'G | D6 . D6 E6 D6 . B5 .', 'Am | E6 - - D6 C6 . A5 .', 'Am | C6 - - - . . A5 C6',
        'Dm | D6 . D6 E6 D6 . A5 .', 'Em | G5 . B5 D6 B5 . G5 .', 'F G | A5 . C6 . B5 . G5 .', 'Am | A5 - - - . . . .',
      ],
      c: ['Am | A5 . . . A5 A5 . .', 'Am | C6 . . . C6 C6 . .', 'G | D6 . . . D6 D6 . .', 'E | E6 - - - . . . .'],
      end: ['F G | A5 . C6 . B5 D6 E6 G6', 'Am | A6 . . . A5 . . .'],
    },
    form: [{ part: 'intro', energy: 1 }, { part: 'a', energy: 2 }, { part: 'b', energy: 3 }, { part: 'c', energy: 1 }, { part: 'b', energy: 3, lift: 2 }, { part: 'end', energy: 3, lift: 2 }],
  },
  {
    // a lazy bossa for the little café
    id: 'cafe', bpm: 126, meter: 4, swing: 0, style: 'bossa', art: 'teacup', instrument: 'piano', color: '#ffe6cf', need: 0, hook: 1,
    parts: {
      intro: ['Cmaj7 | . . . . . . . .', 'G7 | . . . . . B4 D5 .'],
      a: [
        'Cmaj7 | E5 - - G5 - B5 - G5', 'Cmaj7 | A5 - G5 - E5 - - .', 'Dm7 | F5 - - A5 - C6 - A5', 'G7 | B5 - A5 - F5 - - .',
        'Em7 | G5 - - B5 - D6 - B5', 'A7 | C#6 - - A5 G5 - E5 -', 'Dm7 G7 | F5 - A5 - D6 - B5 -', 'Cmaj7 | G5 - - - . . . .',
      ],
      b: [
        'Fmaj7 | A5 - C6 - E6 - - C6', 'Fm6 | D6 - - C6 G#5 - F5 -', 'Em7 | G5 - B5 - D6 - - B5', 'A7 | C#6 - - B5 A5 - G5 -',
        'Dm7 | F5 - A5 - C6 - - A5', 'G7 | B5 - - A5 F5 - D5 -', 'Cmaj7 A7 | E5 . G5 . A5 . C#6 .', 'Dm7 G7 | D6 - C6 - B5 - G5 -',
      ],
      end: ['Dm7 G7 | F5 - A5 - D6 - B5 -', 'Cmaj7 | C6 - B5 - G5 - E5 -', 'Cmaj7 | E6 - - - . . . .'],
    },
    form: [{ part: 'intro', energy: 1 }, { part: 'a', energy: 2 }, { part: 'b', energy: 3 }, { part: 'a', energy: 3 }, { part: 'end', energy: 1 }],
  },
  {
    // four-on-the-floor under a mirror ball
    id: 'disco', bpm: 118, meter: 4, swing: 0, style: 'disco', art: 'starRainbow', instrument: 'tambourine', color: '#e0d2ff', need: 2, hook: 2,
    parts: {
      intro: ['Em7 | . . . . . . . .', 'Em7 | . . . . . B4 E5 G5'],
      a: [
        'Am7 | E5 . G5 A5 . C6 - A5', 'D7 | F#5 - . A5 - . . .', 'Gmaj7 | D5 . F#5 G5 . B5 - G5', 'Cmaj7 | E5 - . G5 - . . .',
        'F#m7b5 | C6 . B5 A5 . F#5 - A5', 'B7 | D#5 . F#5 . A5 . B5 .', 'Em7 | G5 - E5 . B4 . E5 .', 'Em7 | . . E5 F#5 G5 . A5 B5',
      ],
      b: [
        'Am7 | C6 - C6 . C6 B5 A5 .', 'D7 | D6 - - . A5 . F#5 .', 'Gmaj7 | B5 - B5 . B5 A5 G5 .', 'Em7 | B5 - - . G5 . E5 .',
        'Am7 | A5 . C6 . E6 . C6 .', 'B7 | D#6 - B5 . F#5 . A5 .', 'Em7 | G5 . E5 . G5 . B5 .', 'Em7 | E6 - - - . . . .',
      ],
      c: ['Em7 | E5 E5 . E5 . G5 . E5', 'A7 | A5 . . E5 . G5 . A5', 'Em7 | B5 B5 . B5 . D6 . B5', 'B7 | A5 . F#5 . D#5 - - .'],
      end: ['Am7 B7 | A5 . C6 . D#6 . F#6 .', 'Em7 | E6 . B5 . E6 . . .'],
    },
    form: [{ part: 'intro', energy: 1 }, { part: 'a', energy: 2 }, { part: 'b', energy: 3 }, { part: 'c', energy: 1 }, { part: 'b', energy: 3 }, { part: 'end', energy: 3 }],
  },
  {
    // a tiny hero in an 8-bit world
    id: 'pixel', bpm: 146, meter: 4, swing: 0, style: 'chip', art: 'pixelBox', instrument: 'pixelBox', color: '#c9f2e5', need: 4, hook: 2,
    parts: {
      intro: ['C | . . . . . . . .', 'G | . . . . G5 . B5 .'],
      a: [
        'C | C5 . E5 G5 . E5 C6 .', 'Bb | A#5 . F5 D5 . F5 A#5 .', 'F | A5 . C6 A5 . F5 C5 .', 'G | G5 - - . D5 . G5 .',
        'C | C6 . B5 C6 . G5 E5 .', 'Am | A5 . E5 A5 . C6 E6 .', 'F | F6 - E6 . C6 . A5 .', 'G | D6 - - - . . . .',
      ],
      b: [
        'F | A5 - C6 - F6 - E6 C6', 'G | D6 - - B5 G5 . . .', 'Em | G5 - B5 - E6 - D6 B5', 'Am | C6 - - A5 E5 . . .',
        'F | F5 A5 C6 F6 . C6 A5 .', 'G | G5 B5 D6 G6 . D6 B5 .', 'G# Bb | D#6 . C6 . F6 . D6 .', 'C | E6 - - - . . . .',
      ],
      c: ['Am | A5 . E5 . C5 . E5 .', 'F | A5 . F5 . C5 . F5 .', 'Dm | D5 F5 A5 . D6 . A5 .', 'G7 | B5 D6 F6 . D6 . B5 .'],
      end: ['G# Bb | D#6 . C6 . F6 . D6 .', 'C | C6 E6 G6 . C6 . . .'],
    },
    form: [{ part: 'intro', energy: 1 }, { part: 'a', energy: 2 }, { part: 'b', energy: 3 }, { part: 'c', energy: 1 }, { part: 'a', energy: 2 }, { part: 'b', energy: 3, lift: 2 }, { part: 'end', energy: 3, lift: 2 }],
  },
];

const NAMES: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
export function midiOf(tok: string) {
  const m = /^([A-G]#?)(\d)$/.exec(tok);
  return m ? 12 * (Number(m[2]) + 1) + NAMES[m[1]] : null;
}

const QUALITY: Record<string, number[]> = {
  '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m6: [0, 3, 7, 9], m7b5: [0, 3, 6, 10],
};
/** root pitch class and chord tones of "Am7", "F#m7b5"… */
export function chordOf(name: string) {
  const m = /^(Bb|[A-G]#?)(.*)$/.exec(name)!;
  const root = NAMES[m[1]];
  return { root, tones: QUALITY[m[2]].map((i) => (root + i) % 12), fifth: QUALITY[m[2]][2] };
}

export function barsOf(song: Song): Bar[] {
  return song.form.flatMap((sec, section) => {
    const bars = song.parts[sec.part].slice(sec.from ?? 0, sec.to);
    return bars.map((raw, i) => {
      const [chords, melody] = raw.split('|').map((x) => x.trim().split(/\s+/));
      return { chords, melody, energy: sec.energy, lift: sec.lift ?? 0, section, last: i === bars.length - 1 };
    });
  });
}

/** first beat of a section */
export function sectionBeat(song: Song, section: number) {
  return Math.max(0, barsOf(song).findIndex((b) => b.section === section)) * song.meter;
}

/** swing: off-beat eighths arrive a little late */
export const swung = (song: Song, beat: number) => (song.swing && Math.abs((beat % 1) - 0.5) < 0.01 ? beat + song.swing : beat);

export function melodyOf(song: Song): MelodyNote[] {
  const notes: MelodyNote[] = [];
  barsOf(song).forEach((bar, b) => {
    const step = song.meter / bar.melody.length;
    let open = false;
    bar.melody.forEach((tok, i) => {
      if (tok === '-') {
        if (open) notes[notes.length - 1].len += step;
        return;
      }
      const midi = midiOf(tok);
      open = midi !== null;
      if (midi !== null) notes.push({ beat: b * song.meter + i * step, midi: midi + bar.lift, len: step });
    });
  });
  return notes;
}

export const leadIn = (song: Song) => song.meter;
export const songBeats = (song: Song) => barsOf(song).length * song.meter;
export const songSeconds = (song: Song) => (songBeats(song) * 60) / song.bpm;

/**
 * Chart for a difficulty. The player is the band: drum taps are drum hits, long
 * and high melody notes ring on the bell, the running tune is the third pad.
 */
export function chartOf(song: Song, level: RhythmLevel): ChartNote[] {
  const mel = melodyOf(song);
  const bars = barsOf(song);
  const sorted = mel.map((n) => n.midi).sort((a, b) => a - b);
  const high = sorted[Math.floor(sorted.length * 0.72)];
  const out: ChartNote[] = [];
  const gap = level === 'easy' ? 1 : 0.5;
  let last = -9;
  mel.forEach((n) => {
    const off = n.beat % 1 !== 0;
    if (level === 'easy' && off) return;
    if (n.beat - last < gap) return;
    // normal: no more than three quick notes in a row
    const run = out.slice(-2);
    if (level === 'normal' && off && run.length === 2 && n.beat - run[0].beat <= 1) return;
    const long = n.len >= 1.5;
    // quick notes alternate between the two hands instead of hammering one pad
    const prev = out[out.length - 1];
    const quick = prev && n.beat - prev.beat <= 0.5 && !prev.hold;
    out.push({ beat: n.beat, time: 0, lane: long ? 1 : quick ? (prev.lane === 1 ? 2 : 1) : n.midi >= high ? 1 : 2, midi: n.midi, hold: long ? n.len - 0.25 : 0 });
    last = n.beat;
  });

  const drums: ChartNote[] = [];
  const drumAt = (beat: number, bar: Bar, pos: number) => drums.push({ beat, time: 0, lane: 0, midi: 0, hold: 0, hit: bar.last ? 'tom' : pos === 0 || pos === 2 ? 'low' : 'high' });
  const order = song.meter === 3 ? [2, 1, 0] : [3, 1, 2, 0];
  const want = level === 'hard' ? 2 : 1;
  const room = level === 'easy' ? 1 : 0.5;
  bars.forEach((bar, b) => {
    if (b < 1) return;
    let placed = 0;
    for (const pos of order) {
      if (placed >= want) break;
      const beat = b * song.meter + pos;
      const free = [...out, ...drums].every((n) => Math.abs(n.beat - beat) >= room);
      if (free) {
        drumAt(beat, bar, pos);
        placed++;
      }
    }
    if (placed) return;
    // a busy bar: every other time the first beat belongs to the drum (the tune plays itself)
    const i = out.findIndex((n) => n.beat === b * song.meter);
    if (level === 'hard') {
      if (i >= 0) drumAt(b * song.meter, bar, 0); // both hands together
    } else if (b % 2 === 0 && i >= 0 && !out[i].hold) {
      out.splice(i, 1);
      drumAt(b * song.meter, bar, 0);
    }
  });

  const spb = 60 / song.bpm;
  return [...out, ...drums].sort((a, b) => a.beat - b.beat || a.lane - b.lane).map((n) => ({ ...n, time: (swung(song, n.beat) + leadIn(song)) * spb }));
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

export const songUnlocked = (cleared: string[], song: Song) => cleared.includes(song.id) || cleared.length >= song.need;
