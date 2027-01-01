/** Where one has applied for work, how far each has come, and what is next (D10). Under `desk.applied`. Pure. */
export const STAGES = ['sent', 'test', 'talk', 'offer', 'no', 'quit'] as const;
export type Stage = (typeof STAGES)[number];
export type Applied = {
  /** j<time> */ id: string; where: string; post: string; /** The day it was sent. */ day: string; stage: Stage;
  /** Each step with the day it came to it, the sending left out. */ steps: { day: string; stage: Stage }[];
  /** What is next: an interview, a test. */ next?: { day: string; at?: string }; note?: string;
};
export const [APPLIED_MOST, WHERE_CHARS, POST_CHARS, APPLIED_NOTE, QUIET_DAYS] = [500, 40, 60, 300, 14];
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '');
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
const stageOk = (v: unknown): v is Stage => STAGES.includes(v as Stage);
export function readApplied(v: unknown): Omit<Applied, 'id'> | null {
  const a = (v && typeof v === 'object' ? v : {}) as Partial<Applied>;
  const [where, post, note] = [words(a.where, WHERE_CHARS), words(a.post, POST_CHARS), words(a.note, APPLIED_NOTE)];
  if (!where || !dayOk(a.day)) return null;
  const at = a.next?.at;
  return {
    where, post, day: a.day, stage: stageOk(a.stage) ? a.stage : 'sent', steps: (Array.isArray(a.steps) ? a.steps : []).filter((s) => dayOk(s?.day) && stageOk(s.stage)).map((s) => ({ day: s.day, stage: s.stage })).slice(-20),
    ...(dayOk(a.next?.day) ? { next: { day: a.next.day, ...(typeof at === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(at) ? { at } : {}) } } : {}), ...(note ? { note } : {}),
  };
}
export const readApplieds = (v: unknown): Applied[] => (Array.isArray(v) ? v : []).flatMap((x): Applied[] => { const a = readApplied(x); return a && /^j\d{1,18}$/.test(String(x.id)) ? [{ id: x.id, ...a }] : []; }).slice(-APPLIED_MOST);
export const isOver = (a: Pick<Applied, 'stage'>): boolean => a.stage === 'no' || a.stage === 'quit';
/** Changed by hand: a new step is noted with its day, and what was next is over with it when nothing new is said. */
export function changed(had: Applied, now: Omit<Applied, 'id'>, today: string): Applied {
  const moved = now.stage !== had.stage;
  const { next, ...rest } = now;
  const stale = moved && next && had.next && next.day === had.next.day && next.at === had.next.at && next.day <= today;
  return { ...rest, id: had.id, steps: moved ? [...had.steps, { day: today, stage: now.stage }].slice(-20) : had.steps, ...(next && !stale && !isOver(now) ? { next } : {}) };
}
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
/** Two weeks without a word, and nothing arranged: worth asking, or letting go. */
export const quiet = (a: Applied, today: string): number | null => { const n = days(a.steps.at(-1)?.day ?? a.day, today); return isOver(a) || a.stage === 'offer' || (a.next && a.next.day >= today) || n < QUIET_DAYS ? null : n; };
export const coming = (all: readonly Applied[], today: string): Applied[] => all.filter((a) => a.next && a.next.day >= today && !isOver(a)).sort((a, b) => a.next!.day.localeCompare(b.next!.day) || (a.next!.at ?? '99').localeCompare(b.next!.at ?? '99'));
/** With something arranged first, by its day; then the ones still open, the latest word first; those that are over last. */
export function inTurn(all: readonly Applied[], today: string): Applied[] {
  const first = coming(all, today);
  const last = (a: Applied) => a.steps.at(-1)?.day ?? a.day;
  const rest = all.filter((a) => !first.includes(a)).sort((a, b) => Number(isOver(a)) - Number(isOver(b)) || last(b).localeCompare(last(a)));
  return [...first, ...rest];
}
/** How many were sent, how many came to a test or an interview, and how many to an offer. */
export const sofar = (all: readonly Applied[]) => { const been = (a: Applied, s: readonly Stage[]) => s.includes(a.stage) || a.steps.some((x) => s.includes(x.stage)); return { sent: all.length, met: all.filter((a) => been(a, ['test', 'talk', 'offer'])).length, offers: all.filter((a) => been(a, ['offer'])).length, open: all.filter((a) => !isOver(a)).length }; };
/** As a table to keep or to hand in where proof of looking is asked for: the oldest first. What was noted for oneself is left out. */
export const appliedRows = (all: readonly Applied[], say: { head: readonly string[]; stage: (s: Stage) => string }): string[][] =>
  [[...say.head], ...[...all].sort((a, b) => a.day.localeCompare(b.day)).map((a) => [a.day, a.where, a.post, say.stage(a.stage), a.steps.at(-1)?.day ?? ''])];
