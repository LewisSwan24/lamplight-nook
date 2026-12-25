import type { Tune } from './tunes';
import type { RecordId } from '../../shared/records';

/** The records for the shop's own player (plan-2.1.md K47), written for it: quieter than the band, one instrument each. */
export const RECORD_TUNES: Record<RecordId, Tune> = {
  // The first cup of the day, while the street is still shut.
  kettle: {
    bpm: 92, bar: 4, harmonicaFrom: 99, drums: '', voice: 'piano',
    lead: 'E4:1 G4:1 C5:2 | B4:1 G4:1 A4:2 | F4:1 A4:1 C5:1 A4:1 | G4:4 | E4:1 G4:1 C5:2 | D5:1 C5:1 A4:2 | F4:1 G4:1 A4:1 B4:1 | C5:4 | E5:2 D5:1 C5:1 | A4:2 C5:2 | F4:1 A4:1 G4:1 E4:1 | D4:4 | E4:1 G4:1 C5:2 | B4:1 G4:1 A4:2 | F4:1 E4:1 D4:1 G4:1 | C4:4',
    chords: 'C Em F C C Am G C C Am F G C Em G C',
  },
  // Rain on the glass and nothing to go out for.
  rainyday: {
    bpm: 72, bar: 4, harmonicaFrom: 99, drums: '', voice: 'piano',
    lead: 'A4:.5 E4:.5 A4:.5 B4:.5 C5:2 | B4:1 G4:1 E4:2 | A4:.5 E4:.5 A4:.5 B4:.5 C5:1 D5:1 | E5:3 R:1 | F5:1 E5:1 D5:1 C5:1 | B4:1 C5:1 A4:2 | G4:.5 A4:.5 B4:1 G4:1 E4:1 | A4:4 | C5:1.5 B4:.5 A4:2 | G4:1.5 F4:.5 E4:2 | F4:1 A4:1 C5:1 A4:1 | B4:3 R:1 | A4:.5 E4:.5 A4:.5 B4:.5 C5:2 | D5:1 C5:1 B4:2 | C5:1 B4:1 G4:1 B4:1 | A4:4',
    chords: 'Am Em Am C F Am Em Am F C F G Am G Em Am',
  },
  // Chestnut across the floor, stopping whenever there is something to look at.
  chestnut: {
    bpm: 126, bar: 3, harmonicaFrom: 99, drums: '', voice: 'box',
    lead: 'G4:.5 A4:.5 B4:1 D5:1 | B4:1 R:2 | A4:.5 B4:.5 C5:1 E5:1 | C5:1 R:2 | D5:.5 C5:.5 B4:1 G4:1 | E4:1 G4:1 A4:1 | B4:1 A4:2 | R:3 | G4:.5 A4:.5 B4:1 D5:1 | G5:1 R:2 | E5:.5 D5:.5 C5:1 A4:1 | F#4:1 R:2 | G4:1 B4:1 D5:1 | C5:1 A4:1 F#4:1 | G4:3 | R:3',
    chords: 'G G Am Am G C D D G G C D G D G G',
  },
  // Snow after closing, seen from inside.
  snowfall: {
    bpm: 66, bar: 4, harmonicaFrom: 99, drums: '', voice: 'box',
    lead: 'C5:1 A4:1 F4:2 | D5:1 C5:1 A4:2 | Bb4:1 A4:1 G4:1 F4:1 | G4:4 | C5:1 A4:1 F4:2 | D5:1 F5:1 C5:2 | Bb4:1 G4:1 A4:1 E4:1 | F4:4 | F5:2 E5:1 D5:1 | C5:2 A4:2 | Bb4:1 D5:1 C5:1 A4:1 | G4:4 | C5:1 A4:1 F4:2 | D5:1 C5:1 A4:2 | Bb4:1 A4:1 G4:1 E4:1 | F4:4',
    chords: 'F Bb Gm C F Bb C F Bb F Gm C F Bb C F',
  },
  // One lamp on and a page to finish.
  latework: {
    bpm: 84, bar: 4, harmonicaFrom: 99, drums: '', voice: 'plucked',
    lead: 'D4:.5 F4:.5 A4:1 G4:.5 F4:.5 E4:1 | F4:.5 E4:.5 D4:1 A4:2 | Bb4:.5 A4:.5 G4:1 F4:.5 G4:.5 A4:1 | E4:4 | D4:.5 F4:.5 A4:1 C5:.5 A4:.5 G4:1 | F4:.5 G4:.5 A4:1 D5:2 | C5:.5 Bb4:.5 A4:1 G4:.5 F4:.5 E4:1 | D4:4 | F4:1 A4:1 C5:1 A4:1 | Bb4:1 G4:1 E4:2 | A4:1 F4:1 D4:1 F4:1 | E4:4 | D4:.5 F4:.5 A4:1 G4:.5 F4:.5 E4:1 | F4:.5 E4:.5 D4:1 A4:2 | Bb4:1 A4:1 G4:1 E4:1 | D4:4',
    chords: 'Dm Dm Gm Am Dm Dm C Dm F C Dm Am Dm Dm Gm Dm',
  },
  // Up the clock tower on a clear night, joining the dots.
  stargazing: {
    bpm: 76, bar: 3, harmonicaFrom: 99, drums: '', voice: 'box',
    lead: 'D5:1 A4:1 F#4:1 | E4:2 A4:1 | B4:1 D5:1 F#5:1 | E5:3 | G5:1 F#5:1 D5:1 | B4:2 D5:1 | A4:1 B4:1 C#5:1 | D5:3 | F#4:1 A4:1 D5:1 | C#5:2 A4:1 | B4:1 G4:1 E4:1 | A4:3 | D5:1 A4:1 F#4:1 | G4:1 B4:1 E5:1 | C#5:1 B4:1 A4:1 | D5:3',
    chords: 'D A Bm A G Bm A D D A Em A D G A D',
  },
};
