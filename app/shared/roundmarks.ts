/** What the user says of a project's rounds, and which one is final (plan-2.1.md K202). Pure. */
export type RoundMarks = { final?: number; notes: Record<string, string> };
export const ROUND_NOTE_CHARS = 120;
const PROJECTS = 500;
const ROUNDS = 200;

export function readRounds(v: unknown): Record<string, RoundMarks> {
  const out: Record<string, RoundMarks> = {};
  for (const [id, m] of Object.entries(v && typeof v === 'object' ? (v as Record<string, Partial<RoundMarks>>) : {}).slice(-PROJECTS)) {
    const notes = Object.fromEntries(Object.entries(m?.notes && typeof m.notes === 'object' ? m.notes : {}).flatMap(([n, t]) => {
      const text = typeof t === 'string' ? [...t.replace(/\s+/g, ' ').trim()].slice(0, ROUND_NOTE_CHARS).join('') : '';
      return /^\d{1,4}$/.test(n) && text ? [[n, text] as const] : [];
    }).slice(-ROUNDS));
    const final = Number.isInteger(m?.final) && m!.final! > 0 ? m!.final : undefined;
    if (final || Object.keys(notes).length) out[id] = { ...(final ? { final } : {}), notes };
  }
  return out;
}

/** A note on a round, empty to take it back, or the round made final; the same one again is final no more. */
export function markRound(all: Record<string, RoundMarks>, project: string, n: number, mark: { note?: string; final?: boolean }): Record<string, RoundMarks> {
  const had = all[project] ?? { notes: {} };
  const { [project]: _, ...rest } = all;
  return readRounds({ ...rest, [project]: {
    final: mark.final === undefined ? had.final : mark.final ? n : had.final === n ? undefined : had.final,
    notes: mark.note === undefined ? had.notes : { ...had.notes, [n]: mark.note },
  } });
}
