/**
 * One work saved as many (plan-2.1.md K286): a certificate, an invitation or a place card where only a few words differ. Pure: how a
 * list pasted from anywhere is read, and how the words are put in.
 */
export const MANY_MOST = 200;
export const MANY_WORDS = 12;

/** A row a line, its cells by tabs (a spreadsheet copied) or, with more than one word to change, by commas. */
export const manyRows = (list: string, cells: number): string[][] =>
  list.split(/\r?\n/).map((l) => (l.includes('\t') ? l.split('\t') : cells > 1 ? l.split(/[,\uFF0C]/) : [l]).map((c) => c.trim())).filter((r) => r.some(Boolean)).slice(0, MANY_MOST);

/** How a place to fill in is marked in a file: 【姓名】, {{name}}, [name], «name». */
const MARKS = [['{{', '}}'], ['\u3010', '\u3011'], ['\u00AB', '\u00BB'], ['{', '}'], ['[', ']'], ['\uFF3B', '\uFF3D']] as const;
/** The places marked in the file, by what stands in them, each once. */
export function placesIn(lines: readonly string[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const l of lines) {
    const found: { name: string; i: number; mark: string }[] = [];
    for (const [a, b] of MARKS) for (let i = l.indexOf(a); i >= 0; i = l.indexOf(a, i + 1)) {
      const end = l.indexOf(b, i + a.length);
      const name = end < 0 ? '' : l.slice(i + a.length, end).trim();
      if (name && [...name].length <= 30 && !/[{}[\]\u3010\u3011\u00AB\u00BB]/.test(name)) found.push({ name, i, mark: l.slice(i, end + b.length) });
    }
    // In the order they stand in.
    for (const x of found.sort((x, y) => x.i - y.i)) if (!out.has(x.name)) out.set(x.name, x.mark);
  }
  return out;
}
/** A list whose first row names the places in the file (D7): which go where, and the rows under it. Null when it names none of them. */
export function headed(list: string, lines: readonly string[]): { finds: string[]; rows: string[][]; names: string[]; left: string[] } | null {
  const places = placesIn(lines);
  const [head, ...rows] = manyRows(list, 2);
  const at = (head ?? []).flatMap((c, i) => { const name = c.replace(/^[{[\u3010\u00AB\uFF3B]+|[}\]\u3011\u00BB\uFF3D]+$/g, '').trim(); return places.has(name) ? [{ name, i }] : []; }).filter((x, i, all) => all.findIndex((y) => y.name === x.name) === i).slice(0, MANY_WORDS);
  if (!at.length) return null;
  return { finds: at.map((x) => places.get(x.name)!), names: at.map((x) => x.name), rows: rows.map((r) => at.map((x) => r[x.i] ?? '')).filter((r) => r.some(Boolean)), left: [...places.keys()].filter((p) => !at.some((x) => x.name === p)) };
}

/** All of them at once, the longest first: what one puts in is never taken for another. */
export function putIn(line: string, finds: readonly string[], row: readonly string[]): string {
  const order = finds.map((f, i) => ({ f, to: row[i] ?? '' })).sort((a, b) => b.f.length - a.f.length);
  const any = new RegExp(order.map((o) => o.f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  return line.replace(any, (hit) => order.find((o) => o.f === hit)!.to);
}
