/**
 * Tunes the user writes (plan-2.1.md K328): eight bars of eighths on five notes that go together whatever is picked, one note at a
 * time. The chords under them are found by the shop. Pure.
 */
export const BARS = 8;
export const EIGHTHS = 8;
export const COLUMNS = BARS * EIGHTHS;
/** Low to high. */
export const PITCHES = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5'] as const;
export const TUNE_PLAYERS = ['piano', 'box', 'plucked', 'band'] as const;
export type TunePlayer = (typeof TUNE_PLAYERS)[number];
export const TEMPOS = [76, 100, 126] as const;
/** `notes`: a character an eighth: a digit for a pitch that starts, `-` for one that goes on, `.` for a rest. */
export type MyTune = { id: string; name: string; notes: string; bpm: number; by: TunePlayer };
export type MyTunes = { list: MyTune[]; /** The one the band plays on Saturdays besides its own. */ band?: string };
export const TUNES_MOST = 12;
export const TUNE_NAME = 20;

export function readTune(v: unknown): MyTune | null {
  const t = (v ?? {}) as Partial<MyTune>;
  if (typeof t.id !== 'string' || !/^[\w-]{1,24}$/.test(t.id) || typeof t.name !== 'string' || typeof t.notes !== 'string' || !new RegExp(`^[\\d.-]{${COLUMNS}}$`).test(t.notes)) return null;
  return { id: t.id, name: [...t.name.trim()].slice(0, TUNE_NAME).join(''), notes: t.notes, bpm: TEMPOS.find((b) => b === t.bpm) ?? 100, by: TUNE_PLAYERS.find((p) => p === t.by) ?? 'piano' };
}
export function readMyTunes(v: unknown): MyTunes {
  const t = (v ?? {}) as Partial<MyTunes>;
  const list = (Array.isArray(t.list) ? t.list : []).flatMap((x) => readTune(x) ?? []).slice(0, TUNES_MOST);
  return { list, ...(list.some((x) => x.id === t.band) ? { band: t.band } : {}) };
}
export const empty = (notes: string) => !/\d/.test(notes);

/** Where the note heard at a column began, or -1 for none. */
export function startOf(notes: string, col: number): number {
  let i = col;
  while (i >= 0 && notes[i] === '-') i--;
  return i >= 0 && notes[i] !== '.' ? i : -1;
}
/** A hold with nothing before it to hold is a rest. */
const tidy = (n: string[]): string => { for (let i = 0; i < n.length; i++) if (n[i] === '-' && (i === 0 || n[i - 1] === '.')) n[i] = '.'; return n.join(''); };
/** A place touched: a note put there, taken away again, or cut short. */
export function touch(notes: string, row: number, col: number): string {
  const n = [...notes];
  const from = startOf(notes, col);
  const same = from >= 0 && Number(n[from]) === row;
  n[col] = same ? '.' : String(row);
  for (let i = col + 1; i < n.length && n[i] === '-'; i++) n[i] = '.';
  return tidy(n);
}
/** The note at `from` held up to and with `to`. */
export function hold(notes: string, from: number, to: number): string {
  const n = [...notes];
  if (!/\d/.test(n[from])) return notes;
  for (let i = from + 1; i < n.length && (i <= to || n[i] === '-'); i++) n[i] = i <= to ? '-' : '.';
  return tidy(n);
}

const CHORDS: Record<string, number[]> = { C: [0, 4, 7], F: [5, 9, 0], G: [7, 11, 2], Am: [9, 0, 4] };
const STEP: Record<string, number> = { C: 0, D: 2, E: 4, G: 7, A: 9 };
const USUAL = ['C', 'G', 'Am', 'F', 'C', 'F', 'G', 'C'];
/** A chord for each bar: the one most of it lies in, and the usual one where several do as well. */
export function chordsFor(notes: string): string[] {
  return USUAL.map((usual, b) => {
    const heard = Array.from({ length: EIGHTHS }, (_, i) => { const at = b * EIGHTHS + i; const from = startOf(notes, at); return from < 0 ? null : { step: STEP[PITCHES[Number(notes[from])][0]], weight: i % 4 === 0 ? 2 : 1 }; });
    const worth = (c: string) => heard.reduce((n, h) => n + (h && CHORDS[c].includes(h.step) ? h.weight : 0), 0) + (c === usual ? 0.5 : 0);
    return Object.keys(CHORDS).reduce((best, c) => (worth(c) > worth(best) ? c : best), usual);
  });
}
/** As the shop's players read it (audio/tunes.ts). */
export function asTune(t: Pick<MyTune, 'notes' | 'bpm' | 'by'>) {
  const lead: string[] = [];
  for (let i = 0; i < t.notes.length;) {
    let to = i + 1;
    if (t.notes[i] !== '.') while (t.notes[to] === '-') to++;
    lead.push(`${t.notes[i] === '.' ? 'R' : PITCHES[Number(t.notes[i])]}:${(to - i) / 2}`);
    i = to;
  }
  return { bpm: t.bpm, bar: 4, harmonicaFrom: 0, drums: t.by === 'band' ? 'B.s.B.s.' : '........', lead: lead.join(' '), chords: chordsFor(t.notes).join(' '), ...(t.by === 'band' ? {} : { voice: t.by }) };
}
/** Something to begin with: a walk up and down that says its first two bars twice and comes home. */
export function someTune(random: () => number): string {
  const LONGS = [[2, 2, 2, 2], [2, 2, 4], [4, 2, 2], [3, 1, 4], [2, 1, 1, 4], [4, 4]];
  let at = 3 + Math.floor(random() * 3);
  const bar = (last?: number) => {
    const longs = last === undefined ? LONGS[Math.floor(random() * LONGS.length)] : [4, 4];
    return longs.map((l, i) => {
      if (last !== undefined && i === longs.length - 1) at = last;
      else at = Math.max(1, Math.min(8, at + [-2, -1, -1, 1, 1, 2][Math.floor(random() * 6)]));
      return String(at) + '-'.repeat(l - 1);
    }).join('');
  };
  const [a, b] = [bar(), bar()];
  return a + b + bar() + bar(3) + a + b + bar() + bar(0);
}
/** Sound as a WAV file, as loud as it can be without breaking up. */
export function wavOf(sound: Float32Array, rate: number): Uint8Array {
  const peak = sound.reduce((m, x) => Math.max(m, Math.abs(x)), 0) || 1;
  const out = new DataView(new ArrayBuffer(44 + sound.length * 2));
  const word = (at: number, s: string) => { for (let i = 0; i < s.length; i++) out.setUint8(at + i, s.charCodeAt(i)); };
  word(0, 'RIFF'); out.setUint32(4, 36 + sound.length * 2, true); word(8, 'WAVEfmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
  word(36, 'data'); out.setUint32(40, sound.length * 2, true);
  sound.forEach((x, i) => out.setInt16(44 + i * 2, Math.round((x / peak) * 0.9 * 32_767), true));
  return new Uint8Array(out.buffer);
}
