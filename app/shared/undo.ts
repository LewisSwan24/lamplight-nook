import { emptyDesk, type Desk, type DeskChange } from './desk';
import { minesOf } from './mine';

/**
 * What was changed on the desk lately, each to be taken back (plan-2.1.md K77, all of it since K407). A step keeps the parts of the desk it
 * changed as they were; it can go back as long as nothing else changed the same part since, and something taken off a list even then.
 * Kept only while the app is open. Pure.
 */
type Key = keyof Desk;
/** The tool that shows each part, by the finder's ids. What the shop keeps by itself, games, timers and pictures on the wall are not here. */
export const TOOL_OF: Partial<Record<Key, string>> = {
  notes: 'notes', clips: 'clips', counts: 'counts', decks: 'decks', cards: 'knows', slips: 'sets', sets: 'sets', routes: 'round', closing: 'closing', habits: 'habits', lots: 'lots', drawings: 'drawings', purse: 'purse', purseMost: 'purse', reading: 'reading', zones: 'kept', later: 'later',
  people: 'people', aims: 'aims', recipes: 'recipes', clouds: 'clouds', weighs: 'kept', chores: 'chores', things: 'things', lists: 'projects', dues: 'projects', days: 'daylog', moods: 'daylog', water: 'daylog', weeks: 'week', meals: 'meals',
  buying: 'buying', bills: 'dues', bookings: 'bookings', stock: 'stock', visits: 'visits', applied: 'applied', worktime: 'worktime', receipts: 'receipts', manuscripts: 'manuscript', homework: 'homework', schoolBag: 'homework', pills: 'pills', marks: 'marks', gauges: 'gauges', ownFilms: 'ownfilm', myTunes: 'tunemaker', weekly: 'weekly', plan: 'dayPlan', claim: 'claim', split: 'split', kindRules: 'knows', wording: 'knows', voice: 'knows', nameLists: 'lots', scores: 'scores',
  views: 'shelf', given: 'shelf', goal: 'week', focus: 'focus',
};
type Thing = { id: string };
type Gone = { key: Key; project?: string; things: { at: number; thing: Thing }[] };
export type Step = { id: number; at: number; tool: string; drop: boolean; before: Partial<Desk>; after: Partial<Desk>; gone: Gone[] };
/** A step as it is told. `can`: whether it still can go back. */
export type StepSaid = { id: number; at: number; tool: string; how: 'added' | 'gone' | 'changed'; text: string; n: number; can: boolean };
export const STEPS_KEPT = 60;

const isList = (v: unknown): v is Thing[] => Array.isArray(v) && v.every((x) => typeof (x as Thing)?.id === 'string');
const goneIn = (key: Key, was: unknown, is: unknown, project?: string): Gone[] => {
  if (!isList(was) || !isList(is ?? [])) return [];
  const left = new Set(((is ?? []) as Thing[]).map((x) => x.id));
  const things = was.flatMap((thing, at) => (left.has(thing.id) ? [] : [{ at, thing }]));
  return things.length ? [{ key, ...(project ? { project } : {}), things }] : [];
};

/** The step a change made, or null when it changed nothing of the user's own. */
export function stepOf(before: Desk, after: Desk, change: DeskChange, at: number): Omit<Step, 'id'> | null {
  // Neither is something the user did to the desk.
  if (change.do === 'weekToday' || change.do === 'keepManuscript' || change.do === 'routeAt') return null;
  const keys = (Object.keys(after) as Key[]).filter((k) => before[k] !== after[k] && JSON.stringify(before[k]) !== JSON.stringify(after[k]));
  const own = keys.find((k) => TOOL_OF[k]);
  if (!own) return null;
  const part = (desk: Desk) => Object.fromEntries(keys.map((k) => [k, desk[k]])) as Partial<Desk>;
  const gone = keys.flatMap((k) => (k === 'lists' ? Object.keys(before.lists).flatMap((p) => goneIn(k, before.lists[p], after.lists[p], p)) : TOOL_OF[k] ? goneIn(k, before[k], after[k]) : []));
  return { at, tool: TOOL_OF[own]!, drop: /^(?:drop|clear)/.test(change.do), before: part(before), after: part(after), gone };
}

/** Changes of one breath are one step: nobody makes two by hand in a third of a second. */
export const joined = (a: Step, b: Omit<Step, 'id'>): Step | null => (b.at - a.at > 300 || a.drop !== b.drop ? null : { ...b, id: a.id, tool: a.tool, before: { ...b.before, ...a.before }, after: { ...a.after, ...b.after }, gone: [...a.gone, ...b.gone] });
const untouched = (desk: Desk, s: Step) => (Object.keys(s.after) as Key[]).every((k) => desk[k] === s.after[k]);
export const canGoBack = (desk: Desk, s: Step) => untouched(desk, s) || (s.drop && s.gone.length > 0);

export function takeBack(desk: Desk, s: Step): Desk | null {
  if (untouched(desk, s)) return { ...desk, ...s.before };
  if (!canGoBack(desk, s)) return null;
  return s.gone.reduce<Desk>((d, g) => {
    const now = [...((g.project ? d.lists[g.project] : d[g.key]) ?? []) as Thing[]];
    // In the order they stood, so that each finds its place with the ones before it already back.
    for (const { at, thing } of g.things) if (!now.some((x) => x.id === thing.id)) now.splice(Math.min(at, now.length), 0, thing);
    if (g.project) return { ...d, lists: { ...d.lists, [g.project]: now as Desk['lists'][string] } };
    if (g.key !== 'notes') return { ...d, [g.key]: now };
    // Back on the board, so no longer among the ones cleared away (plan-2.1.md K110).
    const did = [...d.did];
    for (const { thing } of g.things) {
      const n = thing as Desk['notes'][number];
      const i = n.done ? did.map((x) => `${x.day} ${x.text}`).lastIndexOf(`${n.done} ${n.text}`) : -1;
      if (i >= 0) did.splice(i, 1);
    }
    return { ...d, notes: now as Desk['notes'], did };
  }, desk);
}

export function saidOf(desk: Desk, s: Step): StepSaid {
  const [was, is] = [minesOf({ ...emptyDesk(), ...s.before }), minesOf({ ...emptyDesk(), ...s.after })];
  const key = (m: (typeof was)[number]) => `${m.where} ${m.id} ${m.at}`;
  const [had, has] = [new Map(was.map((m) => [key(m), m.text])), new Map(is.map((m) => [key(m), m.text]))];
  const added = is.filter((m) => !had.has(key(m)));
  const gone = was.filter((m) => !has.has(key(m)));
  const other = is.filter((m) => had.has(key(m)) && had.get(key(m)) !== m.text);
  const [how, list] = s.drop && s.gone.length ? ['gone' as const, gone] : other.length || (added.length && gone.length) ? ['changed' as const, [...other, ...added]] : added.length ? ['added' as const, added] : gone.length ? ['gone' as const, gone] : ['changed' as const, []];
  const text = [...(list[0]?.text ?? '').replace(/\s+/g, ' ').trim()];
  return { id: s.id, at: s.at, tool: s.tool, how, text: text.slice(0, 40).join('') + (text.length > 40 ? '\u2026' : ''), n: Math.max(list.length, how === 'gone' ? s.gone.reduce((n, g) => n + g.things.length, 0) : 0), can: canGoBack(desk, s) };
}
