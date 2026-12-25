/** Putting a piece of text in order, one thing at a time (plan-2.1.md K170). Pure. */
const HAN = '\\u3400-\\u9fff\\uf900-\\ufaff';
const re = (s: string, flags = 'gu') => new RegExp(s, flags);
const lines = (t: string) => t.split(/\r?\n/);
const perLine = (t: string, f: (l: string) => string) => lines(t).map(f).join('\n');
const MARKS: Record<string, string> = { ',': '，', '.': '。', '?': '？', '!': '！', ':': '：', ';': '；' };

/** How much of a line's width is used: a Chinese letter takes two. */
const broad = (l: string) => [...l].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 2 : 1), 0);
const OWN_LINE = /^(?:\d{1,3}[.)\u3001\uff0e](?!(?<=[.\uFF0E])\d)|[-*+\u2022\u00b7\u25cf\u25a0]\s?|[\uff08(]?[\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341]{1,3}[\uff09)\u3001]|\u7b2c[\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341\u767e\d]{1,5}[\u7ae0\u8282\u6761\u6b65]|#{1,6}\s)/;
/** Out of a PDF paragraphs come with no line between them: one ends where a sentence does on a line that stops short, and a thing on a list begins its own (plan-2.1.md K494). */
function paragraphs(ls: readonly string[]): string[][] {
  const full = Math.max(0, ...ls.map(broad));
  const out: string[][] = [];
  ls.forEach((l, i) => {
    const was = ls[i - 1];
    if (!was || OWN_LINE.test(l) || (broad(was) < full * 0.8 && (OWN_LINE.test(out.at(-1)![0]) || /[\u3002\uff01\uff1f.!?:\uff1a\u201d"]$/.test(was)))) out.push([l]);
    else out.at(-1)!.push(l);
  });
  return out;
}

export const TIDY = {
  /** Spaces at the ends of lines gone, and never more than one empty line together. */
  blanks: (t: string) => perLine(t, (l) => l.trimEnd()).replace(/\n{3,}/g, '\n\n').trim(),
  /** No empty lines at all. */
  noBlanks: (t: string) => lines(t).map((l) => l.trimEnd()).filter(Boolean).join('\n'),
  /** Lines broken in the middle of a paragraph, as copied out of a PDF, joined again; an empty line still parts two paragraphs. */
  join: (t: string) => t.split(/\r?\n\s*\r?\n/).flatMap((p) => paragraphs(lines(p).map((l) => l.trim()).filter(Boolean))).map((p) => p.reduce((a, b) => {
    if (!a) return b;
    if (/\p{Script=Latin}-$/u.test(a) && /^\p{Ll}/u.test(b)) return a.slice(0, -1) + b;
    return a + (re(`[${HAN}\\u3000-\\u303f\\uff00-\\uffef]$`, 'u').test(a) || re(`^[${HAN}\\u3000-\\u303f\\uff00-\\uffef]`, 'u').test(b) ? '' : ' ') + b;
  }, '')).filter(Boolean).reduce((all, p, i, of) => `${all}${!i ? '' : OWN_LINE.test(p) && OWN_LINE.test(of[i - 1]) && !/^(?:#|\u7b2c)/.test(p) ? '\n' : '\n\n'}${p}`, ''),
  /** Full-width letters and digits made ordinary ones; the punctuation is left. */
  narrow: (t: string) => t.replace(/[\uff10-\uff19\uff21-\uff3a\uff41-\uff5a]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)),
  /** English punctuation right after a Chinese character made Chinese; the dot of a number or an address is not after one. */
  marks: (t: string) => t.replace(re(`(?<=[${HAN}\\u201d\\u300b\\uff09])([,.?!:;])(?![.\\w/])[ \\t]*`), (_, m: string) => MARKS[m])
    .replace(re(`(?<=[A-Za-z0-9%)])([,?!;])[ \\t]*(?=[${HAN}])`), (_, m: string) => MARKS[m]).replace(re(`"([^"\\n]*[${HAN}][^"\\n]*)"`), '\u201c$1\u201d').replace(re(`\\(([^()\\n]*[${HAN}][^()\\n]*)\\)`), '（$1）'),
  /** A space between Chinese and letters or digits. */
  space: (t: string) => t.replace(re(`([${HAN}])([A-Za-z0-9])`), '$1 $2').replace(re(`([A-Za-z0-9])([${HAN}])`), '$1 $2'),
  /** No spaces beside Chinese. */
  noSpace: (t: string) => t.replace(re(`(?<=[${HAN}])[ \\t]+|[ \\t]+(?=[${HAN}])`), ''),
  /** Each line once, where it first stood. */
  once: (t: string) => { const seen = new Set<string>(); return lines(t).filter((l) => { const k = l.trim(); if (!k) return true; if (seen.has(k)) return false; seen.add(k); return true; }).join('\n'); },
  sort: (t: string) => lines(t).filter((l) => l.trim()).sort((a, b) => a.trim().localeCompare(b.trim(), undefined, { numeric: true })).join('\n'),
  turn: (t: string) => lines(t).reverse().join('\n'),
  number: (t: string) => { let n = 0; return perLine(t, (l) => (l.trim() ? `${++n}. ${l.trim()}` : l)); },
  /** The numbers and dots in front of a list, gone. */
  noNumber: (t: string) => perLine(t, (l) => l.replace(/^\s*(?:\d{1,3}[.)\u3001\uff0e](?!(?<=[.\uFF0E])\d)\s*|[-*+\u2022\u00b7]\s+)/, '')),
  upper: (t: string) => t.toLocaleUpperCase(),
  lower: (t: string) => t.toLocaleLowerCase(),
} as const;
export type TidyId = keyof typeof TIDY;
export const TIDY_GROUPS: readonly { id: 'lines' | 'words' | 'list'; of: readonly TidyId[] }[] = [
  { id: 'lines', of: ['blanks', 'noBlanks', 'join'] },
  { id: 'words', of: ['marks', 'narrow', 'space', 'noSpace', 'upper', 'lower'] },
  { id: 'list', of: ['once', 'sort', 'turn', 'number', 'noNumber'] },
];
