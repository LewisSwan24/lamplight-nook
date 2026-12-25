import type { TuneId } from '../../shared/bandstand';

/**
 * The band's tunes (plan-2.1.md K6), written for the shop: a line for the accordion, a chord a bar for its left hand,
 * the drums' pattern and, here and there, one long note for the horn. `A4:1.5` is a note and how many beats it lasts, `R`
 * a rest; bars are parted by `|` for reading only.
 */
export type Voice = 'piano' | 'box' | 'plucked';
export type Tune = {
  bpm: number;
  /** Beats in a bar. */
  bar: number;
  lead: string;
  /** One chord a bar, by its root, `m` for a minor one. */
  chords: string;
  /** A character a half beat: `B` the big drum, `s` a small one, `.` nothing. */
  drums: string;
  /** The harmonica comes in on the second time round, a third above, from this bar. */
  harmonicaFrom: number;
  /** Times round, two if not said. */
  rounds?: number;
  /** What plays the lead (plan-2.1.md K47): the band's accordion if not said. */
  voice?: Voice;
  /** The horn's note: which bar, what and for how many beats. */
  horn?: { bar: number; note: string; beats: number };
};

export const TUNES: Record<TuneId, Tune> = {
  // The half tune in Uncle Page's old book, and the half that came by post: a waltz that starts like water.
  river: {
    bpm: 104, bar: 3, harmonicaFrom: 8, drums: 'B.s.s.', horn: { bar: 14, note: 'G3', beats: 6 },
    lead: 'G4:1 E4:1 G4:1 | A4:2 G4:1 | E4:1 D4:1 E4:1 | C4:3 | D4:1 E4:1 G4:1 | A4:1 C5:2 | B4:1 A4:1 G4:1 | A4:3 | C5:2 D5:1 | E5:1 D5:1 C5:1 | A4:2 C5:1 | G4:3 | E4:1 G4:1 A4:1 | G4:1 E4:1 D4:1 | D4:1 E4:1 D4:1 | C4:3',
    chords: 'C F C C G F G Am F C Am G C G G C',
  },
  // The clock tower keeping time: a steady tick, and the hour at the end.
  tower: {
    bpm: 112, bar: 4, harmonicaFrom: 8, drums: 'B.s.B.s.', horn: { bar: 15, note: 'G3', beats: 4 },
    lead: 'D4:.5 G4:.5 B4:1 A4:.5 G4:.5 E4:1 | D4:1 G4:1 A4:2 | B4:.5 C5:.5 D5:1 B4:.5 A4:.5 G4:1 | A4:3 R:1 | D4:.5 G4:.5 B4:1 A4:.5 G4:.5 E4:1 | D4:1 G4:1 B4:2 | C5:.5 B4:.5 A4:1 G4:.5 F#4:.5 A4:1 | G4:4 | E5:1 D5:1 B4:1 G4:1 | A4:1 B4:1 D5:2 | E5:1 D5:1 B4:.5 A4:.5 G4:1 | A4:4 | D4:.5 G4:.5 B4:1 A4:.5 G4:.5 E4:1 | D4:1 G4:1 B4:2 | C5:.5 B4:.5 A4:1 G4:.5 F#4:.5 A4:1 | G4:4',
    chords: 'G D G D G G D G C G C D G G D G',
  },
  // Kneading in Auntie Olive's kitchen: a quick march for two hands.
  dough: {
    bpm: 120, bar: 2, harmonicaFrom: 8, rounds: 4, drums: 'Bss.',
    lead: 'F4:.5 A4:.5 C5:1 | A4:.5 G4:.5 F4:1 | G4:.5 A4:.5 Bb4:.5 G4:.5 | A4:2 | F4:.5 A4:.5 C5:1 | D5:.5 C5:.5 A4:1 | G4:.5 Bb4:.5 A4:.5 G4:.5 | F4:2 | D5:1 D5:.5 C5:.5 | A4:1 F4:1 | Bb4:.5 A4:.5 G4:.5 A4:.5 | C5:2 | D5:.5 C5:.5 A4:.5 F4:.5 | G4:1 A4:1 | Bb4:.5 G4:.5 E4:.5 G4:.5 | F4:2',
    chords: 'F F C F F Bb C F Bb F Bb C Bb C C F',
  },
  // The lamps going on along the water: slow, for the end of the day.
  lamps: {
    bpm: 80, bar: 4, harmonicaFrom: 4, drums: 'B...s...', horn: { bar: 11, note: 'C4', beats: 4 },
    lead: 'A4:1.5 G4:.5 E4:2 | D4:1 E4:1 G4:2 | A4:1.5 C5:.5 D5:1 C5:1 | A4:4 | E5:1.5 D5:.5 C5:1 A4:1 | G4:1 A4:1 C5:2 | A4:1 G4:1 E4:1 D4:1 | E4:4 | A4:1.5 G4:.5 E4:2 | D4:1 E4:1 G4:2 | C5:1 D5:1 E5:1 D5:1 | C5:4 | A4:1 C5:1 G4:1 E4:1 | D4:1 E4:1 G4:1 E4:1 | D4:1 C4:1 D4:1 E4:1 | A3:4',
    chords: 'Am G F Am C C G Am Am G C C F G G Am',
  },
};

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** A note's name as a MIDI number: A4 is 69. */
export function midi(name: string): number {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name)!;
  return 12 * (Number(m[3]) + 1) + STEPS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
export const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

export type Played = { by: 'lead' | 'harmonica' | 'bass' | 'chord' | 'horn' | 'big' | 'small'; note: number; at: number; long: number };

/** A tune played through as single notes, twice or as often as it says, with when each starts and how long it lasts, in seconds. */
export function score(tune: Tune): { notes: Played[]; seconds: number } {
  const beat = 60 / tune.bpm;
  const notes: Played[] = [];
  const lead = tune.lead.replaceAll('|', ' ').split(/\s+/).filter(Boolean).map((n) => { const [name, beats] = n.split(':'); return { name, beats: Number(beats) }; });
  const chords = tune.chords.split(' ');
  const round = chords.length * tune.bar;
  // The scale the harmonica's third is taken in: the tune's own notes, so it never leaves them.
  const scale = [...new Set(lead.filter((n) => n.name !== 'R').map((n) => midi(n.name) % 12))].sort((a, b) => a - b);
  const above = (note: number) => { let up = note + 3; while (!scale.includes(up % 12)) up++; return up; };
  const rounds = tune.rounds ?? 2;
  for (let turn = 0; turn < rounds; turn++) {
    let at = turn * round;
    for (const { name, beats } of lead) {
      if (name !== 'R') {
        notes.push({ by: 'lead', note: midi(name), at: at * beat, long: beats * beat });
        if (turn % 2 === 1 && at - turn * round >= tune.harmonicaFrom * tune.bar) notes.push({ by: 'harmonica', note: above(midi(name)), at: at * beat, long: beats * beat });
      }
      at += beats;
    }
    chords.forEach((c, i) => {
      const root = midi(`${c.replace('m', '')}2`);
      const start = (turn * round + i * tune.bar) * beat;
      notes.push({ by: 'bass', note: root + 12 > 50 ? root : root + 12, at: start, long: beat });
      for (let b = 1; b < tune.bar; b++) for (const third of [c.endsWith('m') ? 3 : 4, 7]) notes.push({ by: 'chord', note: root + 24 + third, at: start + b * beat, long: beat * 0.5 });
      [...tune.drums].forEach((d, h) => { if (d !== '.') notes.push({ by: d === 'B' ? 'big' : 'small', note: 0, at: start + (h * beat) / 2, long: 0.2 }); });
    });
    if (tune.horn && turn === rounds - 1) notes.push({ by: 'horn', note: midi(tune.horn.note), at: (turn * round + tune.horn.bar * tune.bar) * beat, long: tune.horn.beats * beat });
  }
  return { notes: notes.sort((a, b) => a.at - b.at), seconds: rounds * round * beat };
}
