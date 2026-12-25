/** Sheets of sums for a child (plan-2.1.md K379), a new set every time, with the answers on a page of their own. Pure but for the dice. */
export const SUM_KINDS = ['add', 'sub', 'mul', 'div', 'rest', 'three'] as const;
export type SumKind = (typeof SUM_KINDS)[number];
export const TOPS = [10, 20, 50, 100, 1000] as const;
/** Adding past a ten or taking from one: as it comes, never, or always. */
export const CARRIES = ['any', 'none', 'all'] as const;
export type SumJob = { kinds: SumKind[]; top: number; carry: (typeof CARRIES)[number]; /** The times tables used. */ tables: [number, number]; /** Some have the gap in the middle. */ gaps: boolean; /** Written one under the other. */ upright: boolean; each: number; pages: number; answers: boolean };
export type Sum = { text: string; answer: string; /** For writing one under the other. */ parts?: [number, string, number] };
const MINUS = '\u2212';
type Dice = () => number;
const int = (dice: Dice, a: number, b: number) => a + Math.floor(dice() * (b - a + 1));
const carries = (a: number, b: number): boolean => { for (let [x, y] = [a, b]; x || y; x = Math.floor(x / 10), y = Math.floor(y / 10)) if ((x % 10) + (y % 10) > 9) return true; return false; };
const borrows = (a: number, b: number): boolean => { for (let [x, y] = [a, b]; y; x = Math.floor(x / 10), y = Math.floor(y / 10)) if (x % 10 < y % 10) return true; return false; };

function one(kind: SumKind, job: SumJob, dice: Dice): Sum | null {
  const fits = (does: boolean) => job.carry === 'any' || (job.carry === 'all') === does;
  const gap = job.gaps && !job.upright && dice() < 0.4;
  const said = (a: number, sign: string, b: number, c: number): Sum => (gap ? (dice() < 0.5 ? { text: `( \u2003 ) ${sign} ${b} = ${c}`, answer: String(a) } : { text: `${a} ${sign} ( \u2003 ) = ${c}`, answer: String(b) }) : { text: `${a} ${sign} ${b} =`, answer: String(c), parts: [a, sign, b] });
  if (kind === 'add') { const a = int(dice, 1, job.top - 1); const b = int(dice, 1, job.top - a); return fits(carries(a, b)) ? said(a, '+', b, a + b) : null; }
  if (kind === 'sub') { const a = int(dice, 2, job.top); const b = int(dice, 1, a); return fits(borrows(a, b)) ? said(a, MINUS, b, a - b) : null; }
  const [from, to] = [Math.min(...job.tables), Math.max(...job.tables)];
  if (kind === 'mul') { const [a, b] = [int(dice, from, to), int(dice, 1, 9)]; return dice() < 0.5 ? said(a, '\u00D7', b, a * b) : said(b, '\u00D7', a, a * b); }
  if (kind === 'div') { const [a, b] = [int(dice, Math.max(2, from), Math.max(2, to)), int(dice, 1, 9)]; return said(a * b, '\u00F7', a, b); }
  if (kind === 'rest') { const b = int(dice, Math.max(2, from), Math.max(2, to)); const [c, r] = [int(dice, 1, 9), int(dice, 1, b - 1)]; return { text: `${b * c + r} \u00F7 ${b} =`, answer: `${c} \u2026 ${r}` }; }
  const a = int(dice, 1, job.top - 2);
  const plus = dice() < 0.5;
  const b = plus ? int(dice, 1, job.top - a) : int(dice, 0, a);
  const mid = plus ? a + b : a - b;
  const more = dice() < 0.5 && mid < job.top;
  const c = more ? int(dice, 1, job.top - mid) : int(dice, 0, mid);
  return b && c ? { text: `${a} ${plus ? '+' : MINUS} ${b} ${more ? '+' : MINUS} ${c} =`, answer: String(more ? mid + c : mid - c) } : null;
}
/** A page's worth, none twice as long as there are enough different ones. */
export function sumsOf(job: SumJob, dice: Dice = Math.random): Sum[][] {
  const kinds = job.kinds.length ? job.kinds : (['add'] as const);
  const had = new Set<string>();
  let [n, tries] = [0, 0];
  return Array.from({ length: job.pages }, () => {
    const page: Sum[] = [];
    while (page.length < job.each && tries < 60_000) {
      tries++;
      const s = one(kinds[n % kinds.length], job, dice);
      if (!s) { if (tries % 40 === 0) n++; continue; }
      if (had.has(s.text) && tries % 25) continue;
      had.add(s.text);
      page.push(s);
      n++;
    }
    return page;
  });
}
const safe = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** One under the other, the figures in columns, with room for the answer. */
const uprightOf = ([a, sign, b]: [number, string, number], answer?: string): string => { const w = Math.max(String(a).length, String(b).length) + 1; return `<pre>${String(a).padStart(w + 1)}\n${sign}${String(b).padStart(w)}\n<u>${' '.repeat(w + 1)}</u>\n${answer ? answer.padStart(w + 1) : ' '}</pre>`; };
export type SumWords = { title: string; name: string; day: string; time: string; right: string; answers: string; page: string };
export function sumsPage(pages: readonly Sum[][], job: SumJob, w: SumWords, lang: string): string {
  const columns = job.upright ? 5 : job.each > 60 ? 4 : job.kinds.includes('three') || job.each <= 30 ? 3 : 4;
  const cell = (s: Sum, answer: boolean) => `<li>${s.parts && job.upright ? uprightOf(s.parts, answer ? s.answer : undefined) : `${safe(s.text)}${answer ? ` <b>${safe(s.answer)}</b>` : ''}`}</li>`;
  const sheet = (p: Sum[], i: number, answer: boolean) => `<section${answer ? ' class="a"' : ''}><header><h1>${safe(answer ? w.answers : w.title)}</h1><span>${answer ? '' : [w.name, w.day, w.time, w.right].map((x) => `${safe(x)} <i></i>`).join('')}</span>${pages.length > 1 ? `<small>${safe(w.page.replace('{n}', String(i + 1)))}</small>` : ''}</header><ol>${p.map((s) => cell(s, answer)).join('')}</ol></section>`;
  const rows = Math.ceil(job.each / columns);
  return `<!DOCTYPE html><html lang="${lang}"><meta charset="utf-8"><title>${safe(w.title)}</title><style>@page { size: A4; margin: 14mm; } body { margin: 0; color: #1d1813; font: 14pt/1.2 "Microsoft YaHei", "Segoe UI", sans-serif; } section { height: 267mm; display: flex; flex-direction: column; break-after: page; } section:last-child { break-after: auto; } header { display: flex; align-items: baseline; gap: 5mm; padding-bottom: 3mm; border-bottom: .3mm solid #b9ab97; } h1 { margin: 0; font-size: 15pt; } header span { flex: 1; font-size: 10pt; text-align: right; } header i { display: inline-block; width: 18mm; border-bottom: .2mm solid #6a5648; margin-right: 3mm; } small { font-size: 9pt; color: #6a5648; } ol { flex: 1; margin: 4mm 0 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(${columns}, 1fr); grid-template-rows: repeat(${rows}, minmax(0, 1fr)); font-size: ${rows > 24 ? 12 : 14}pt; font-variant-numeric: tabular-nums; } li { white-space: nowrap; } pre { margin: 0; font: 14pt/1.3 Consolas, monospace; } b { color: #8f2f22; } .a { font-size: 12pt; }</style>${pages.map((p, i) => sheet(p, i, false)).join('')}${job.answers ? pages.map((p, i) => sheet(p, i, true)).join('') : ''}</html>`;
}
