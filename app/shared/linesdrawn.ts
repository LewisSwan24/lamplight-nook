/** A few lines of writing drawn as a picture (plan-2.1.md K368): branches from an outline, a line of time, steps one after another. Pure. */
export const DRAWN_AS = ['branches', 'time', 'steps'] as const;
export type DrawnAs = (typeof DRAWN_AS)[number];
export type Twig = { text: string; kids: Twig[] };
export const LINES_MOST = 120;
const PAPER = '#fdf8ec';
const INK = '#2e2219';
export const BRANCH_INKS = ['#b5532f', '#2f6f7a', '#7a6a2f', '#6b4c86', '#3f7a4a', '#a8456b', '#3f5f8f', '#8a5a34'];
const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r = (n: number) => Math.round(n * 10) / 10;
/** About how wide a letter is, in parts of its size. */
const wide = (c: string) => (c.charCodeAt(0) > 0x2e7f ? 1 : /[A-Zmw@]/.test(c) ? 0.72 : /[il.,:;'|! ]/.test(c) ? 0.3 : 0.54);
export const widthOf = (s: string, size: number) => [...s].reduce((n, c) => n + wide(c), 0) * size;
/** Broken to fit: between words where there are any, between letters in Chinese. */
export function wrap(text: string, size: number, most: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const bit of text.match(/[\u2e80-\uffff]|[^\s\u2e80-\uffff]+\s*|\s+/g) ?? []) {
    if (line && widthOf((line + bit).trimEnd(), size) > most) { out.push(line.trimEnd()); line = ''; }
    line += bit;
    while (widthOf(line.trimEnd(), size) > most && [...line].length > 1) { let k = 1; const all = [...line]; while (k < all.length && widthOf(all.slice(0, k + 1).join(''), size) <= most) k++; out.push(all.slice(0, k).join('')); line = all.slice(k).join(''); }
  }
  if (line.trim()) out.push(line.trimEnd());
  return out.length ? out : [''];
}
const words = (lines: readonly string[], x: number, y: number, size: number, gap: number, more = '') => `<text font-size="${size}"${more}>${lines.map((l, i) => `<tspan x="${r(x)}" y="${r(y + i * gap)}">${safe(l)}</tspan>`).join('')}</text>`;
const sheet = (w: number, h: number, inside: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" width="${Math.ceil(w)}" height="${Math.ceil(h)}" font-family="'Microsoft YaHei','PingFang SC','Segoe UI',sans-serif" fill="${INK}"><rect width="100%" height="100%" fill="${PAPER}"/>${inside}</svg>`;

/** What is written before a line to number it (plan-2.1.md K522), by its kind: "第一章", "一、", "（一）", "1.", "(1)", "1.1", "A.", "ii.". */
const NUMBERING: [string, RegExp][] = [
  ['part', /^(?:第[\d一二三四五六七八九十百]+[章部篇]分?|(?:chapter|part) (?:\d+|[ivx]+)\b)/i], ['section', /^第[\d一二三四五六七八九十百]+[节条]/], ['han', /^[一二三四五六七八九十]{1,3}[、.．]/], ['hanIn', /^[(\uFF08][一二三四五六七八九十]{1,3}[)\uFF09]/],
  ['roman', /^(?:[ivx]{2,5}|[ivx])[.)]\s/i], ['letter', /^[a-z][.)、]\s?/i], ['digitIn', /^[(\uFF08]\d{1,2}[)\uFF09]/], ['ring', /^[\u2460-\u2473]/], ['digitAfter', /^\d{1,2}[)\uFF09]/], ['digit', /^\d{1,3}[.、．](?!\d)/],
];
const numbered = (l: string): string | null => { const dots = /^(\d{1,2}(?:[.\uFF0E]\d{1,2}){1,4})[.\uFF0E]?(?=\s|[^\d.%])/.exec(l); return dots ? `dots${dots[1].split(/[.\uFF0E]/).length}` : NUMBERING.find(([, re]) => re.test(l))?.[0] ?? null; };
/** How far in each line stands by its numbering alone, where nothing is set in: a kind not met yet goes below the last, one met before goes back to its place. */
function byNumbers(lines: readonly string[]): number[] | null {
  const kinds = lines.map((l) => numbered(l.trim()));
  if (lines.some((l) => /^[\s\u3000]/.test(l) || /^#/.test(l)) || new Set(kinds.filter(Boolean)).size < 2) return null;
  const open: string[] = [];
  return kinds.map((k, i) => {
    if (!k) return i && open.length ? (open.length + 1) * 2 : 0;
    // "1.2" beside "1.1.3" goes by its own dots.
    const at = open.indexOf(k);
    if (at >= 0) open.length = at + 1;
    else { while (k.startsWith('dots') && open.at(-1)?.startsWith('dots') && open.at(-1)! > k) open.pop(); open.push(k); }
    return open.length * 2;
  });
}
/** Lines set in by spaces or tabs, by "-" under one another, or as headings with "#". The first alone at the edge is what it is all about. */
export function outline(text: string): Twig {
  const lines = text.split('\n').filter((l) => l.trim()).slice(0, LINES_MOST);
  const steps = byNumbers(lines);
  const rows = lines.map((l, i) => {
    const head = /^\s*(#{1,6})\s+(.*)$/.exec(l);
    if (head) return { deep: (head[1].length - 1) * 2, text: head[2].trim(), head: true };
    const space = /^\s*/.exec(l)![0].replace(/\t/g, '  ').replace(/\u3000/g, '  ').length;
    return { deep: steps ? steps[i] : space, text: l.trim().replace(/^(?:[-*+\u2022\u00B7]|\d+[.\u3001)](?!(?<=[.\uFF0E])\d))\s*/, ''), head: false };
  });
  // What stands under a heading goes below it, however little it is set in.
  let under = 0;
  for (const x of rows) { if (x.head) under = x.deep + 2; else x.deep += under; }
  // A first line without a number, over lines that all have one, is what they are about.
  if (rows.length > 2 && !numbered(lines[0].trim()) && rows.slice(1).every((x, i) => x.deep > rows[0].deep || numbered(lines[i + 1].trim())) && rows.some((x, i) => i && x.deep === rows[0].deep)) rows[0].deep = -0.5;
  const root: Twig = { text: '', kids: [] };
  const stack: { deep: number; twig: Twig }[] = [{ deep: -1, twig: root }];
  for (const x of rows) {
    while (stack.length > 1 && stack.at(-1)!.deep >= x.deep) stack.pop();
    const twig: Twig = { text: x.text, kids: [] };
    stack.at(-1)!.twig.kids.push(twig);
    stack.push({ deep: x.deep, twig });
  }
  return root.kids.length === 1 ? root.kids[0] : rows.length && rows.every((x) => x.deep === rows[0].deep) ? { ...root.kids[0], kids: root.kids.slice(1) } : root;
}
function branches(text: string): string {
  const root = outline(text);
  const SIZE = 16;
  const GAP = 22;
  type Laid = { lines: string[]; w: number; h: number; x: number; y: number; ink: string; deep: number; kids: Laid[]; all: number };
  const lay = (t: Twig, deep: number, ink: string): Laid => {
    const size = deep ? SIZE : 20;
    const lines = t.text ? wrap(t.text, size, deep ? 230 : 200) : [];
    const kids = t.kids.map((k, i) => lay(k, deep + 1, deep ? ink : BRANCH_INKS[i % BRANCH_INKS.length]));
    const h = Math.max(1, lines.length) * (deep ? GAP : 27) + (deep ? 6 : 22);
    return { lines, w: lines.length ? Math.max(...lines.map((l) => widthOf(l, size))) + (deep ? 10 : 34) : 0, h, x: 0, y: 0, ink, deep, kids, all: Math.max(h, kids.reduce((n, k) => n + k.all, 0) + Math.max(0, kids.length - 1) * 6) };
  };
  const top = lay(root, 0, INK);
  let right = 0;
  let out = '';
  const put = (n: Laid, x: number, y: number) => {
    n.x = x;
    n.y = y + n.all / 2;
    right = Math.max(right, x + n.w);
    let at = y + (n.all - (n.kids.reduce((s, k) => s + k.all, 0) + Math.max(0, n.kids.length - 1) * 6)) / 2;
    for (const k of n.kids) {
      put(k, x + n.w + (n.deep ? 34 : 52), at);
      at += k.all + 6;
      // Under a deeper line the branch goes on from the end of its rule.
      const [x1, y1, x2, y2] = [x + n.w, n.deep ? n.y + n.h / 2 - 2 : n.y, k.x, k.y + k.h / 2 - 2];
      out += `<path d="M${r(x1)} ${r(y1)}C${r(x1 + (x2 - x1) * 0.55)} ${r(y1)} ${r(x1 + (x2 - x1) * 0.45)} ${r(y2)} ${r(x2)} ${r(y2)}" fill="none" stroke="${k.ink}" stroke-width="${k.deep === 1 ? 2.6 : 1.5}"/>`;
    }
    if (!n.lines.length) return;
    if (!n.deep) out += `<rect x="${r(n.x)}" y="${r(n.y - n.h / 2)}" width="${r(n.w)}" height="${r(n.h)}" rx="10" fill="#fff" stroke="${INK}" stroke-width="2"/>` + words(n.lines, n.x + 17, n.y - n.h / 2 + 32, 20, 27, ' font-weight="600"');
    else out += `<path d="M${r(n.x)} ${r(n.y + n.h / 2 - 2)}H${r(n.x + n.w)}" stroke="${n.ink}" stroke-width="${n.deep === 1 ? 2.6 : 1.5}"/>` + words(n.lines, n.x + 5, n.y - n.h / 2 + 18, SIZE, GAP, n.deep === 1 ? ' font-weight="600"' : '');
  };
  put(top, 28, 28);
  return sheet(right + 28, top.all + 56, out);
}
/** When, and what: "2019 开店", "3月5日：搬家", "10:30-11:00 tea", "Mar 5, 2020 - moved". A line with no time of its own goes with the one above. */
export function whenWhat(text: string): { when: string; what: string[] }[] {
  const out: { when: string; what: string[] }[] = [];
  const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
  const time = new RegExp(`^((?:\\d{1,4}\\s*(?:年|月|日|号|时|点|分|世纪)\\s*(?:初|底|中旬|上旬|下旬|前后|[春夏秋冬][天季]?(?=[\\s:\uFF1A]))?\\s*)+|\\d{1,2}[:\uFF1A]\\d{2}(?:\\s*[-\\u2013~]\\s*\\d{1,2}[:\uFF1A]\\d{2})?|\\d{4}(?:[-/.]\\d{1,2}(?!\\d)){0,2}(?:\\s*(?:[-\\u2013~]|至|到)\\s*(?:\\d{4}(?:[-/.]\\d{1,2}(?!\\d)){0,2}|今|现在|now\\b|present\\b|today\\b)|\\s*Q[1-4]\\b|\\s*[春夏秋冬](?=\\s))?|\\d{1,2}[/.]\\d{1,2}|(?:\\d{1,2}\\s+)?${MONTH}(?:\\s+\\d{1,2}(?!\\d))?(?:,?\\s+\\d{4})?|(?:周|星期)[一二三四五六日天]|第\\s*[\\d一二三四五六七八九十]+\\s*(?:天|周|月|年|步|季度|阶段)|(?:今天|明天|后天|昨天|(?:下|上|本|这)(?:周|个月|月)[一二三四五六日天]?|今年|明年|去年|早上|上午|中午|下午|傍晚|晚上|睡前)(?=[\\s:\uFF1A,\uFF0C\\d]|$)(?:\\s*\\d{1,2}(?:[:\uFF1A]\\d{2}|点半?))?|(?:day|week|month|year|phase|stage)\\s+\\d+|(?:today|tomorrow|morning|noon|afternoon|evening|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\\b)`, 'i');
  for (const l of text.split('\n').map((x) => x.trim().replace(/^[-*\u2022]\s+/, '')).filter(Boolean).slice(0, LINES_MOST)) {
    const m = time.exec(l);
    if (!m && out.length) { out.at(-1)!.what.push(l); continue; }
    out.push({ when: m ? m[1].trim() : '', what: [l.slice(m ? m[0].length : 0).replace(/^[\s:\uFF1A,\uFF0C\-\u2013\u2014]+/, '').trim()].filter(Boolean) });
  }
  return out;
}
function time(text: string): string {
  const list = whenWhat(text);
  const left = Math.min(230, Math.max(60, ...list.map((e) => widthOf(e.when, 16)))) + 40;
  let y = 44;
  let out = '';
  let right = 0;
  const ats: number[] = [];
  list.forEach((e, i) => {
    const lines = e.what.flatMap((w) => wrap(w, 17, 480));
    ats.push(y);
    out += words([e.when], left - 22, y + 6, 16, 0, ` text-anchor="end" font-weight="600" fill="${BRANCH_INKS[i % BRANCH_INKS.length]}"`) + `<circle cx="${r(left)}" cy="${r(y)}" r="7" fill="${PAPER}" stroke="${BRANCH_INKS[i % BRANCH_INKS.length]}" stroke-width="3"/>` + words(lines, left + 24, y + 6, 17, 25);
    right = Math.max(right, left + 24 + Math.max(0, ...lines.map((l) => widthOf(l, 17))));
    y += Math.max(1, lines.length) * 25 + 26;
  });
  return sheet(right + 32, y, (ats.length > 1 ? `<path d="M${r(left)} ${ats[0]}V${ats.at(-1)}" stroke="#a9957c" stroke-width="2"/>` : '') + out);
}
function steps(text: string): string {
  const list = text.split('\n').map((l) => l.trim().replace(/^(?:[-*\u2022]|\d+[.\u3001)](?!(?<=[.\uFF0E])\d)|第[一二三四五六七八九十\d]+步[:\uFF1A,\uFF0C]?)\s*/, '')).filter(Boolean).slice(0, 40).map((l) => wrap(l, 16, 158));
  const across = list.length <= 3 ? Math.max(1, list.length) : list.length <= 8 ? 4 : 5;
  const [W, GX, GY] = [190, 46, 44];
  const rows = Array.from({ length: Math.ceil(list.length / across) }, (_, i) => list.slice(i * across, (i + 1) * across));
  let y = 40;
  let out = '';
  const head = (x: number, at: number, dx: number, dy: number) => `<path d="M${r(x - dx * 9 - dy * 6)} ${r(at - dy * 9 - dx * 6)}L${r(x)} ${r(at)}L${r(x - dx * 9 + dy * 6)} ${r(at - dy * 9 + dx * 6)}" fill="none" stroke="#8a6f52" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  let n = 0;
  rows.forEach((row, i) => {
    const h = Math.max(...row.map((l) => l.length)) * 23 + 40;
    // Every other row runs back, so that the eye goes on from where it is.
    const xOf = (j: number) => 32 + (i % 2 ? across - 1 - j : j) * (W + GX);
    row.forEach((lines, j) => {
      const x = xOf(j);
      const ink = BRANCH_INKS[n % BRANCH_INKS.length];
      n++;
      out += `<rect x="${x}" y="${r(y)}" width="${W}" height="${h}" rx="8" fill="#fff" stroke="${ink}" stroke-width="2"/><circle cx="${x + 4}" cy="${r(y + 2)}" r="14" fill="${ink}"/><text x="${x + 4}" y="${r(y + 7)}" font-size="14" font-weight="600" fill="#fff" text-anchor="middle">${n}</text>` + words(lines, x + 16, y + 36, 16, 23);
      if (j < row.length - 1) { const d = i % 2 ? -1 : 1; const [a, b] = d > 0 ? [x + W + 7, x + W + GX - 7] : [x - 7, x - GX + 7]; out += `<path d="M${a} ${r(y + h / 2)}H${b}" stroke="#8a6f52" stroke-width="2.4"/>` + head(b, y + h / 2, d, 0); }
    });
    if (i < rows.length - 1) { const x = xOf(row.length - 1) + W / 2; out += `<path d="M${x} ${r(y + h + 7)}V${r(y + h + GY - 7)}" stroke="#8a6f52" stroke-width="2.4"/>` + head(x, y + h + GY - 7, 0, 1); }
    y += h + GY;
  });
  return sheet(32 * 2 + across * W + (across - 1) * GX, y - GY + 40, out);
}
export const drawLines = (as: DrawnAs, text: string): string => (as === 'branches' ? branches : as === 'time' ? time : steps)(text);
