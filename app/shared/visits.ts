import { goesOn, type Pill } from './pills';

/** Visits to a doctor (D11): when, where, what was said, and when to go again. Copied down by the user; the shop gives no advice. Under `desk.visits`. Pure. */
export type Visit = {
  /** v<time> */ id: string; /** Whose, where it is not the user's own. */ who?: string; day: string; where: string; /** What for. */ why?: string;
  /** What the doctor said, a line each. */ said?: string; /** To go again, and what to take along. */ next?: { day: string; at?: string; bring?: string };
};
export const [VISITS_MOST, VISIT_WHERE, VISIT_WHY, VISIT_SAID] = [500, 40, 80, 1000];
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '');
const lines = (v: unknown, n: number) => (typeof v === 'string' ? [...v.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n')].slice(0, n).join('') : '');
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
export function readVisit(v: unknown): Omit<Visit, 'id'> | null {
  const x = (v && typeof v === 'object' ? v : {}) as Partial<Visit>;
  const [who, where, why, said, bring] = [words(x.who, 20), words(x.where, VISIT_WHERE), words(x.why, VISIT_WHY), lines(x.said, VISIT_SAID), words(x.next?.bring, 80)];
  const at = x.next?.at;
  if (!where || !dayOk(x.day)) return null;
  return {
    ...(who ? { who } : {}), day: x.day, where, ...(why ? { why } : {}), ...(said ? { said } : {}),
    ...(dayOk(x.next?.day) ? { next: { day: x.next.day, ...(typeof at === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(at) ? { at } : {}), ...(bring ? { bring } : {}) } } : {}),
  };
}
export const readVisits = (v: unknown): Visit[] => (Array.isArray(v) ? v : []).flatMap((x): Visit[] => { const one = readVisit(x); return one && /^v\d{1,18}$/.test(String(x.id)) ? [{ id: x.id, ...one }] : []; }).slice(-VISITS_MOST);
export const latestFirst = (all: readonly Visit[]): Visit[] => [...all].sort((a, b) => b.day.localeCompare(a.day));
const same = (a: Pick<Visit, 'who' | 'where'>, b: Pick<Visit, 'who' | 'where'>) => a.who === b.who && a.where === b.where;
/** To go again, the nearest first. One that was gone to since is over, and so is one whose day is past a month. */
export const toGo = (all: readonly Visit[], today: string): Visit[] => all.filter((v) => v.next && Date.parse(today) - Date.parse(v.next.day) <= 31 * 86_400_000 && !all.some((x) => x !== v && same(x, v) && x.day > v.day)).sort((a, b) => a.next!.day.localeCompare(b.next!.day) || (a.next!.at ?? '99').localeCompare(b.next!.at ?? '99'));
export const patients = (all: readonly Visit[]): string[] => [...new Set(all.map((v) => v.who ?? ''))];
/** What one takes now, for the page to take along. */
export const takenNow = (pills: readonly Pill[], who: string, today: string): Pill[] => pills.filter((p) => (p.who ?? '') === who && goesOn(p, today));
