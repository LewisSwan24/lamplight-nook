/** Picture postcards from the neighbours who go away once the ferry runs (plan-2.1.md K301): one a week at most, in their order. Pure. */
export type FarCard = { id: number; day: string };
export const FAR_CARDS = 16;
const WAIT_DAYS = 6;
const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export const readFarCards = (v: unknown): FarCard[] => (Array.isArray(v) ? v : []).flatMap((x) => (Number.isInteger(x?.id) && x.id >= 0 && x.id < FAR_CARDS && /^\d{4}-\d{2}-\d{2}$/.test(String(x.day)) ? [{ id: x.id as number, day: x.day as string }] : []))
  .filter((c, i, all) => all.findIndex((o) => o.id === c.id) === i);
/** The one that is here to be read, or null. */
export function cardHere(got: readonly FarCard[], today: string): number | null {
  const next = Array.from({ length: FAR_CARDS }, (_, i) => i).find((i) => !got.some((c) => c.id === i));
  const last = got.map((c) => c.day).sort().at(-1);
  return next === undefined || (last && between(last, today) < WAIT_DAYS) ? null : next;
}
