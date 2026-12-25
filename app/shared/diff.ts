/**
 * What changed between two versions of a text (plan-2.1.md K12): line by line, and inside a line that was only reworded,
 * the words themselves. Pure; main reads the files (compare.ts), ui/compare.ts lays the two side by side.
 */
export type Part = { text: string; changed: boolean };
export type DiffRow =
  | { kind: 'same'; text: string }
  | { kind: 'del' | 'add'; text: string }
  | { kind: 'edit'; before: Part[]; after: Part[] };

/** Past this many steps apart the middle is shown as taken out and put in whole, rather than kept waiting for. */
const MAX_STEPS = 1500;
/** Two lines with less than this much in common are two different lines. */
const ALIKE = 0.4;
const MAX_CELLS = 160_000;

/** The shortest way from `a` to `b` (Myers): for each step, whether it keeps, takes out or puts in; null when too far. */
function steps<T>(a: readonly T[], b: readonly T[]): ('=' | '-' | '+')[] | null {
  const [n, m] = [a.length, b.length];
  const most = Math.min(n + m, MAX_STEPS);
  const v = new Int32Array(2 * most + 3);
  const mid = most + 1;
  const trail: Int32Array[] = [];
  for (let d = 0; d <= most; d++) {
    trail.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[mid + k - 1] < v[mid + k + 1]) ? v[mid + k + 1] : v[mid + k - 1] + 1;
      while (x < n && x - k < m && a[x] === b[x - k]) x++;
      v[mid + k] = x;
      if (x < n || x - k < m) continue;
      // There: walk the trail back.
      const out: ('=' | '-' | '+')[] = [];
      let [i, j] = [n, m];
      for (let e = d; e > 0; e--) {
        const w = trail[e];
        const q = i - j;
        const down = q === -e || (q !== e && w[mid + q - 1] < w[mid + q + 1]);
        const from = w[mid + (down ? q + 1 : q - 1)];
        const [pi, pj] = [from, from - (down ? q + 1 : q - 1)];
        while (i > pi && j > pj && (down ? j > pj + 1 : i > pi + 1)) { out.push('='); i--; j--; }
        out.push(down ? '+' : '-');
        if (down) j--; else i--;
      }
      while (i > 0 && j > 0) { out.push('='); i--; j--; }
      return out.reverse();
    }
  }
  return null;
}

/** A line's words: a Chinese character each, a run of letters or digits, or one of anything else. */
const wordsOf = (line: string): string[] => line.match(/[\u3400-\u9fff]|[^\u3400-\u9fff\P{L}]+|\p{N}+|\s+|[^\p{L}\p{N}\s]/gu) ?? [];

const join = (parts: Part[]): Part[] => parts.reduce<Part[]>((out, p) => {
  const last = out.at(-1);
  if (last && last.changed === p.changed) last.text += p.text;
  else out.push({ ...p });
  return out;
}, []);

/** Two lines word by word, or null when they have too little in common to be the same line. */
function reworded(before: string, after: string): { before: Part[]; after: Part[] } | null {
  const [a, b] = [wordsOf(before), wordsOf(after)];
  if (!a.length || !b.length || a.length * b.length > MAX_CELLS) return null;
  const s = steps(a, b);
  if (!s) return null;
  const [l, r]: [Part[], Part[]] = [[], []];
  let [i, j, kept] = [0, 0, 0];
  for (const step of s) {
    if (step === '=') { kept += a[i].trim().length; l.push({ text: a[i++], changed: false }); r.push({ text: b[j++], changed: false }); }
    else if (step === '-') l.push({ text: a[i++], changed: true });
    else r.push({ text: b[j++], changed: true });
  }
  if (kept < ALIKE * Math.max(before.replace(/\s/g, '').length, after.replace(/\s/g, '').length)) return null;
  return { before: join(l), after: join(r) };
}

/** The rows from `before` to `after`: a run taken out beside a run put in is matched up line for line where they are alike. */
export function diffLines(before: readonly string[], after: readonly string[]): DiffRow[] {
  const s = steps(before, after) ?? [...before.map(() => '-' as const), ...after.map(() => '+' as const)];
  const rows: DiffRow[] = [];
  let [i, j] = [0, 0];
  let out: string[] = [];
  let into: string[] = [];
  const settle = () => {
    let at = 0;
    for (const line of out) {
      // The next line put in that is this one reworded; those before it are new.
      const hit = into.slice(at, at + 6).findIndex((x) => reworded(line, x));
      if (hit < 0) { rows.push({ kind: 'del', text: line }); continue; }
      for (; hit >= 0 && at < into.length && !reworded(line, into[at]); at++) rows.push({ kind: 'add', text: into[at] });
      rows.push({ kind: 'edit', ...reworded(line, into[at])! });
      at++;
    }
    for (; at < into.length; at++) rows.push({ kind: 'add', text: into[at] });
    [out, into] = [[], []];
  };
  for (const step of s) {
    if (step === '-') out.push(before[i++]);
    else if (step === '+') into.push(after[j++]);
    else { settle(); rows.push({ kind: 'same', text: before[i++] }); j++; }
  }
  settle();
  return rows;
}

/** What a comparison comes to: lines put in, taken out and reworded. */
export const tally = (rows: readonly DiffRow[]) => ({
  added: rows.filter((r) => r.kind === 'add').length, removed: rows.filter((r) => r.kind === 'del').length, edited: rows.filter((r) => r.kind === 'edit').length,
});
