/** Who has which work (plan-2.1.md K268), under `desk.given`: written down by the user, sent by nobody. Pure. */
export type Given = { work: string; title: string; person: string; day: string };
export const GIVEN_MAX = 1000;
export const readGiven = (v: unknown): Given[] => (Array.isArray(v) ? v : []).flatMap((x: Partial<Given> | null): Given[] => (x && /^c\d{1,16}$/.test(String(x.work)) && /^p\d{1,16}$/.test(String(x.person)) && /^\d{4}-\d{2}-\d{2}$/.test(String(x.day)) && typeof x.title === 'string'
  ? [{ work: x.work!, title: [...x.title].slice(0, 200).join(''), person: x.person!, day: x.day! }] : [])).slice(-GIVEN_MAX);
