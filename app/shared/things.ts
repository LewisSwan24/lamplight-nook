/** Where things are, and who has the ones lent out (plan-2.1.md K157), under `desk.things`. Pure. */
export type Thing = { /** h<time> */ id: string; name: string; place: string; /** Lent to someone, and since when. */ to?: string; since?: string; /** When it was last written or moved. */ day: string };
export const THINGS_MAX = 1000;
export const THING_CHARS = 40;
export const PLACE_CHARS = 60;
/** After so long the day's card asks after it. */
export const LENT_LONG = 30;
const text = (v: unknown, max: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, max).join('') : '');
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
export function readThing(v: unknown): Thing | null {
  const t = (v && typeof v === 'object' ? v : {}) as Partial<Thing>;
  const [name, place, to] = [text(t.name, THING_CHARS), text(t.place, PLACE_CHARS), text(t.to, THING_CHARS)];
  return name && (place || to) && /^h\d{1,16}$/.test(String(t.id)) && dayOk(t.day) ? { id: t.id!, name, place, day: t.day, ...(to ? { to, since: dayOk(t.since) ? t.since : t.day } : {}) } : null;
}
export const readThings = (v: unknown): Thing[] => (Array.isArray(v) ? v : []).flatMap((x) => readThing(x) ?? []).slice(0, THINGS_MAX);
/** With every word typed in its name, its place or who has it; the ones lent out first, then the latest. */
export function thingsFound(all: readonly Thing[], typed: string): Thing[] {
  const parts = typed.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
  return all.filter((t) => { const of = `${t.name} ${t.place} ${t.to ?? ''}`.normalize('NFKC').toLowerCase(); return parts.every((p) => of.includes(p)); }).sort((a, b) => Number(!!b.to) - Number(!!a.to) || b.day.localeCompare(a.day));
}
export const lentFor = (t: Thing, today: string) => (t.to ? Math.round((Date.parse(today) - Date.parse(t.since!)) / 86_400_000) : -1);
