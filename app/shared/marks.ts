/** A class and what each has got in every test, and what a teacher works out of it by hand (D3). Under `desk.marks`. Pure. */
export type Test = { name: string; /** One for each of `who`; null for one who was not there. */ got: (number | null)[] };
export type MarkBook = { /** m<time> */ id: string; name: string; /** The most one can get. */ full: number; who: string[]; tests: Test[] };
export const [MARK_BOOKS_MOST, PUPILS_MOST, TESTS_MOST, PUPIL_CHARS, TEST_CHARS] = [20, 200, 40, 20, 20];
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '');
const markOk = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 10_000;
const one = (n: number) => Math.round(n * 10) / 10;
export function readMarkBook(v: unknown): Omit<MarkBook, 'id'> | null {
  const b = (v && typeof v === 'object' ? v : {}) as Partial<MarkBook>;
  const name = words(b.name, TEST_CHARS);
  const who = (Array.isArray(b.who) ? b.who : []).map((w) => words(w, PUPIL_CHARS)).slice(0, PUPILS_MOST);
  const tests = (Array.isArray(b.tests) ? b.tests : []).flatMap((t): Test[] => { const n = words(t?.name, TEST_CHARS); return n ? [{ name: n, got: who.map((_, i) => (markOk(t.got?.[i]) ? t.got[i] : null)) }] : []; }).slice(-TESTS_MOST);
  return name && who.length && who.every(Boolean) && markOk(b.full) && b.full > 0 ? { name, full: b.full, who, tests } : null;
}
export const readMarkBooks = (v: unknown): MarkBook[] => (Array.isArray(v) ? v : []).flatMap((x): MarkBook[] => { const b = readMarkBook(x); return b && /^m\d{1,18}$/.test(String(x.id)) ? [{ id: x.id, ...b }] : []; }).slice(0, MARK_BOOKS_MOST);

const NAME = /^(?:姓名|名字|学生|学号|座号|name|student|pupil)s?$/i;
const NUMBER = /^(?:学号|座号|序号|编号|no\.?|number|id|#)$/i;
const SUMMED = /^(?:总分|合计|平均分?|均分|排名|名次|total|sum|average|avg|mean|rank)$/i;
const AWAY = /^(?:缺考?|请假|未考|没考|免考|-|—|\/|absent|abs|n\/a)?$/i;
/** A line for each, to have comments written by: a number and never a name, so that nobody can be told by it. */
export const markLines = (b: MarkBook, test: number, say: { no: string; test: string; away: string; mean: string; and: string }): string[] => b.who.map((_, i) => {
  const mean = meanOf(b.tests.map((t) => t.got[i]));
  return `${say.no.replace('{n}', String(i + 1))}${[...b.tests.slice(Math.max(0, test - 1), test + 1).map((t) => (t.got[i] === null ? say.away : say.test).replace('{test}', t.name).replace('{got}', String(t.got[i]))), ...(mean === null ? [] : [say.mean.replace('{mean}', String(mean))])].join(say.and)}`;
});
/** A table out of a spreadsheet, or "小明 92" a line: the names, and a test for each column of marks. What a sheet has already worked out is left. */
export function marksIn(pasted: string, called: string): { who: string[]; tests: Test[] } | null {
  const rows = pasted.normalize('NFKC').split(/\r?\n/).filter((l) => l.trim()).map((l) => (l.includes('\t') ? l.split('\t') : l.split(/\s*[,;|]\s*|\s+(?=(?:\d|缺|请假|absent|-))/i)).map((c) => c.trim()));
  if (!rows.length) return null;
  const figure = (c: string | undefined) => (c && /^\d+(?:\.\d+)?$/.test(c) ? Number(c) : null);
  const headed = rows[0].some((c) => NAME.test(c) || NUMBER.test(c)) || rows[0].every((c) => figure(c) === null) && rows.length > 1 && rows[1].some((c) => figure(c) !== null);
  const head = headed ? rows[0] : [];
  const body = headed ? rows.slice(1) : rows;
  const wide = Math.max(...body.map((r) => r.length), 0);
  const cols = Array.from({ length: wide }, (_, i) => i);
  // The names: the column that says so, or else the first with words and no numbers in it.
  const names = head.findIndex((h) => /名|^(?:name|student|pupil)s?$/i.test(h) && !SUMMED.test(h));
  const at = names >= 0 ? names : cols.find((i) => body.every((r) => figure(r[i]) === null && !!r[i]));
  if (at === undefined) return null;
  const kept = body.filter((r) => r[at] && !SUMMED.test(r[at]));
  const tests = cols.filter((i) => i !== at && !NUMBER.test(head[i] ?? '') && !SUMMED.test(head[i] ?? '') && kept.some((r) => figure(r[i]) !== null) && kept.every((r) => figure(r[i]) !== null || AWAY.test(r[i] ?? '')));
  if (!kept.length || !tests.length) return null;
  return { who: kept.map((r) => words(r[at], PUPIL_CHARS)), tests: tests.map((i, k) => ({ name: words(head[i], TEST_CHARS) || (tests.length > 1 ? `${called} ${k + 1}` : called), got: kept.map((r) => figure(r[i])) })) };
}
/** New marks for a class that is there already: each to the one of that name, whoever is new at the end; a test of the same name is written over. */
export function withMarks(b: MarkBook, more: { who: string[]; tests: Test[] }): MarkBook {
  const who = [...b.who, ...more.who.filter((w) => !b.who.includes(w))].slice(0, PUPILS_MOST);
  const tests = b.tests.map((t) => ({ ...t, got: who.map((_, i) => t.got[i] ?? null) }));
  for (const t of more.tests) {
    const had = tests.find((x) => x.name === t.name);
    const got = who.map((w, i) => { const k = more.who.indexOf(w); return k >= 0 ? t.got[k] : had?.got[i] ?? null; });
    if (had) had.got = got; else tests.push({ name: t.name, got });
  }
  return { ...b, who, tests: tests.slice(-TESTS_MOST) };
}

export const meanOf = (got: readonly (number | null)[]): number | null => { const l = got.filter((g) => g !== null); return l.length ? one(l.reduce((a, b) => a + b, 0) / l.length) : null; };
export type Summed = { there: number; mean: number; middle: number; most: number; least: number; bands: { from: number; to: number; n: number }[]; away: string[] };
/** One test at a glance. The bands are tenths of the full mark down to six, and all below together. */
export function summed(b: Pick<MarkBook, 'who' | 'full'>, t: Test): Summed | null {
  const l = t.got.filter((g) => g !== null).sort((x, y) => x - y);
  if (!l.length) return null;
  const mid = l.length / 2;
  const edges = [0.9, 0.8, 0.7, 0.6, 0].map((k) => one(b.full * k));
  const bands = edges.map((from, i) => { const to = i ? edges[i - 1] : Infinity; return { from, to: i ? edges[i - 1] : b.full, n: l.filter((g) => g >= from && g < to).length }; });
  return { there: l.length, mean: meanOf(l)!, middle: one(l.length % 2 ? l[Math.floor(mid)] : (l[mid - 1] + l[mid]) / 2), most: l.at(-1)!, least: l[0], bands, away: b.who.filter((_, i) => t.got[i] === null) };
}
/** Who has gone up or down by a tenth of the full mark or more since the last test they were there for, the most first. */
export function changed(b: MarkBook, at: number): { who: string; by: number }[] {
  return b.who.flatMap((who, i) => {
    const now = b.tests[at]?.got[i] ?? null;
    const was = b.tests.slice(0, at).map((t) => t.got[i]).filter((g) => g !== null).at(-1);
    return now === null || was === undefined || Math.abs(now - was) < b.full / 10 ? [] : [{ who, by: one(now - was) }];
  }).sort((x, y) => Math.abs(y.by) - Math.abs(x.by));
}
const cell = (c: string | number | null) => (c === null ? '' : String(c));
/** All of it as a table: the names, every test, and each one's mean; the class's mean at the foot. */
export const markRows = (b: MarkBook, heads: { name: string; mean: string }): string[][] => [
  [heads.name, ...b.tests.map((t) => t.name), heads.mean],
  ...b.who.map((w, i) => [w, ...b.tests.map((t) => cell(t.got[i])), cell(meanOf(b.tests.map((t) => t.got[i])))]),
  [heads.mean, ...b.tests.map((t) => cell(meanOf(t.got))), cell(meanOf(b.tests.map((t) => meanOf(t.got))))],
];
/** As a table file. Anything but a plain number that a spreadsheet would take for a formula is only words. */
export const markCsv = (rows: readonly (readonly string[])[]): string => rows.map((r) => r.map((c) => `"${(/^[\s=+@-]/.test(c) && !/^-?\d+(?:\.\d+)?$/.test(c) ? `'${c}` : c).replaceAll('"', '""')}"`).join(',')).join('\r\n');
/** Groups of about this many, dealt out there and back from the highest mean to the lowest, so that each has strong and weak in it. The names
 * stand as in the class, in every group and the groups too, so that nobody can tell from them who is best. */
export function mixed(b: MarkBook, size: number): string[][] {
  const mean = b.who.map((_, i) => meanOf(b.tests.map((t) => t.got[i])) ?? -1);
  const inTurn = b.who.map((_, i) => i).sort((x, y) => mean[y] - mean[x]);
  const n = Math.max(1, Math.round(b.who.length / Math.max(2, size)));
  const all: number[][] = Array.from({ length: n }, () => []);
  inTurn.forEach((i, k) => { const [round, at] = [Math.floor(k / n), k % n]; all[round % 2 ? n - 1 - at : at].push(i); });
  return all.map((g) => g.sort((x, y) => x - y)).sort((x, y) => x[0] - y[0]).map((g) => g.map((i) => b.who[i]));
}
