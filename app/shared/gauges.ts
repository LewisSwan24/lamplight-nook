export type Part = 'am' | 'pm';
/** A number written down day by day (plan-2.1.md K375): weight, blood pressure, hours of sleep, pages read. Under `desk.gauges`. Pure. */
export type Mark = { day: string; v: number; /** The second number, where there are two, as with blood pressure. */ w?: number; /** Taken in the morning or in the evening, where two numbers are kept (D44). Absent where nobody said, as in all that was written before: it is never guessed. */ part?: Part; note?: string };
export type Gauge = { /** g<time> */ id: string; name: string; unit: string; two?: true; list: Mark[] };
export const [GAUGES_MOST, MARKS_MOST, GAUGE_CHARS] = [20, 5000, 20];
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '');
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e9;
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
export const readMark = (m: Partial<Mark> | null | undefined, two: boolean): Mark | null => (m && dayOk(m.day) && num(m.v) && (!two || num(m.w)) ? { day: m.day, v: m.v, ...(two ? { w: m.w } : {}), ...(two && (m.part === 'am' || m.part === 'pm') ? { part: m.part } : {}), ...(words(m.note, 60) ? { note: words(m.note, 60) } : {}) } : null);
/** A day has room for one that says nothing, a morning's and an evening's, in that order. */
const slot = (m: Mark) => `${m.day}${m.part === 'pm' ? 'c' : m.part ? 'b' : 'a'}`;
const inTurn = (a: Mark, b: Mark) => slot(a).localeCompare(slot(b));
/** Written down now, with nothing said: from two in the afternoon on it is the evening's. */
export const partNow = (g: Pick<Gauge, 'two'>, now: Date): Part | undefined => (g.two ? (now.getHours() >= 14 ? 'pm' : 'am') : undefined);
export const markAt = (g: Gauge, day: string, part?: Part): Mark | undefined => g.list.find((m) => m.day === day && m.part === part);
/** The rows a day has on a sheet: the morning's and the evening's where two numbers are kept, and one that said nothing if there is such a one. */
export const partsOn = (g: Gauge, day: string): (Part | undefined)[] => (g.two ? [...(markAt(g, day) ? [undefined] : []), 'am', 'pm'] : [undefined]);
export const readGauges = (v: unknown): Gauge[] => (Array.isArray(v) ? v : []).flatMap((g): Gauge[] => {
  const name = words(g?.name, GAUGE_CHARS);
  if (!name || !/^g\d{1,18}$/.test(String(g.id))) return [];
  const two = g.two === true;
  const by = new Map<string, Mark>((Array.isArray(g.list) ? g.list : []).flatMap((m: Partial<Mark>) => { const k = readMark(m, two); return k ? [[slot(k), k] as const] : []; }));
  return [{ id: g.id, name, unit: words(g.unit, 12), ...(two ? { two: true as const } : {}), list: [...by.values()].sort(inTurn).slice(-MARKS_MOST) }];
}).slice(0, GAUGES_MOST);
/** One day has one, or a morning's and an evening's; written again it takes the place of the first. */
export const withMark = (g: Gauge, m: Mark): Gauge => ({ ...g, list: [...g.list.filter((x) => slot(x) !== slot(m)), m].sort(inTurn).slice(-MARKS_MOST) });
const DAY = 86_400_000;
const back = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) - n * DAY).toISOString().slice(0, 10);
export const since = (g: Gauge, today: string, days: number): Mark[] => (days ? g.list.filter((m) => m.day > back(today, days) && m.day <= today) : g.list);
const mean = (l: readonly number[]) => (l.length ? Math.round((l.reduce((a, b) => a + b, 0) / l.length) * 10) / 10 : null);
export const spread = (l: readonly number[]) => (l.length ? { mean: mean(l)!, least: Math.min(...l), most: Math.max(...l) } : null);
/** The mornings and the evenings each on their own; null until there are some of both. */
export function morningAndEvening(marks: readonly Mark[]): [Mark, Mark] | null {
  const of = (part: Part) => { const l = marks.filter((m) => m.part === part); return l.length ? { day: l[0].day, v: mean(l.map((m) => m.v))!, w: mean(l.flatMap((m) => m.w ?? []))! } : null; };
  const [a, b] = [of('am'), of('pm')];
  return a && b ? [a, b] : null;
}
/** The mean of the last seven days beside that of the seven before; null without some in both. */
export function weekOnWeek(g: Gauge, today: string): { now: number; before: number } | null {
  const now = mean(since(g, today, 7).map((m) => m.v));
  const before = mean(g.list.filter((m) => m.day > back(today, 14) && m.day <= back(today, 7)).map((m) => m.v));
  return now === null || before === null ? null : { now, before };
}
/** A line through the days, spaced as the days are, so that a gap shows as a gap. */
export function gaugeSvg(g: Gauge, marks: readonly Mark[], inks: readonly [string, string] = ['#2f6f9a', '#b5532f']): string {
  const [W, H, L, R, T, B] = [720, 260, 54, 16, 16, 34];
  if (!marks.length) return '';
  const all = marks.flatMap((m) => (g.two ? [m.v, m.w!] : [m.v]));
  let [lo, hi] = [Math.min(...all), Math.max(...all)];
  const pad = (hi - lo || Math.abs(hi) * 0.1 || 1) * 0.12;
  [lo, hi] = [lo - pad, hi + pad];
  const step = [1, 2, 2.5, 5, 10].map((k) => k * 10 ** Math.floor(Math.log10((hi - lo) / 4))).find((s) => (hi - lo) / s <= 5)!;
  // The evening's stands half a day after the morning's.
  const when = (m: Mark) => Date.parse(m.day) + (m.part === 'pm' ? DAY / 2 : 0);
  const [d0, d1] = [when(marks[0]), when(marks.at(-1)!)];
  const x = (t: number) => (d1 === d0 ? (L + W - R) / 2 : L + ((t - d0) / (d1 - d0)) * (W - L - R));
  const y = (n: number) => T + (1 - (n - lo) / (hi - lo)) * (H - T - B);
  const r = (n: number) => Math.round(n * 10) / 10;
  let out = '';
  for (let n = Math.ceil(lo / step) * step; n <= hi; n += step) out += `<path d="M${L} ${r(y(n))}H${W - R}" stroke="#e4d9c4"/><text x="${L - 8}" y="${r(y(n) + 4)}" text-anchor="end">${Math.round(n * 1000) / 1000}</text>`;
  const [first, last] = [Date.parse(marks[0].day), Date.parse(marks.at(-1)!.day)];
  const at = [...new Set([0, 0.25, 0.5, 0.75, 1].map((k) => new Date(first + Math.round(((last - first) * k) / DAY) * DAY).toISOString().slice(0, 10)))];
  for (const [i, d] of at.entries()) out += `<text x="${r(x(Math.max(d0, Date.parse(d))))}" y="${H - 12}" text-anchor="${at.length === 1 ? 'middle' : i === 0 ? 'start' : i === at.length - 1 ? 'end' : 'middle'}">${Number(d.slice(5, 7))}/${Number(d.slice(8))}</text>`;
  (g.two ? ['v', 'w'] as const : ['v'] as const).forEach((k, i) => {
    out += `<path d="${marks.map((m, j) => `${j ? 'L' : 'M'}${r(x(when(m)))} ${r(y(m[k]!))}`).join('')}" fill="none" stroke="${inks[i]}" stroke-width="2"${i ? ' stroke-dasharray="6 3"' : ''}/>`;
    if (marks.length <= 62) out += marks.map((m) => `<circle cx="${r(x(when(m)))}" cy="${r(y(m[k]!))}" r="3" fill="${inks[i]}"/>`).join('');
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="'Microsoft YaHei','Segoe UI',sans-serif" font-size="12" fill="#5b4a3a">${out}</svg>`;
}
export const gaugeCsv = (g: Gauge, heads: readonly string[], parts?: Record<Part, string>): string => [heads, ...g.list.map((m) => [m.day, ...(parts ? [m.part ? parts[m.part] : ''] : []), m.v, ...(g.two ? [m.w] : []), m.note ?? ''])].map((r) => r.map((c) => `"${(/^[=+@]/.test(String(c)) ? `'${c}` : String(c)).replaceAll('"', '""')}"`).join(',')).join('\r\n');
