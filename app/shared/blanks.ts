import type { WordChange } from './types';

/** Places left open in a finished work (plan-2.1.md K297): a name in brackets, a row of X, a line to write on. Pure. */
export type Blank = { /** What stands there now. */ text: string; /** What to ask for. */ ask: string; at: { i: number; from: number }[] };
export const BLANKS_MOST = 30;

const ZH = '\u586B|\u5F85|\u4F60\u7684|\u60A8\u7684|\u59D3\u540D|\u540D\u5B57|\u540D\u79F0|\u65E5\u671F|\u65F6\u95F4|\u5730\u70B9|\u5730\u5740|\u7535\u8BDD|\u624B\u673A|\u90AE\u7BB1|\u516C\u53F8|\u5B66\u6821|\u5355\u4F4D|\u804C\u4F4D|\u5C97\u4F4D|\u91D1\u989D|\u4EF7\u683C|\u7F16\u53F7|\u67D0';
const EN = 'your|insert|enter|add|name|date|time|place|company|school|address|phone|email|title|position|amount|price|city|number|recipient|sender';
const OPEN = new RegExp(`\u3010[^\u3011]{0,20}(?:${ZH})[^\u3011]{0,20}\u3011|[\\[\uFF3B](?=[^\\]\uFF3D]{0,40}(?:${ZH}|\\b(?:${EN})\\b))[^\\]\uFF3D]{2,60}[\\]\uFF3D](?!\\()|\\b[Xx]{3,}\\b|\u00D7{2,}|_{4,}|(?<=^|[\\s\u4e00-\u9fff\uFF0C\u3002\uFF1A:\u201C\u300A(\uFF08])[Xx]{2}(?=[\u4e00-\u9fff])|\\{\\{? ?(?:${ZH}|(?:${EN})\\b)[^{}\\n:;=]{0,40}\\}?\\}|<(?!(?:title|address|time)>)(?:${ZH}|(?:${EN})\\b)[^<>\\n:;=&|"/]{0,40}>`, 'gi');

/** Alike ones are filled in together, except lines to write on: each of those is asked for by the words before it. */
export function blanksIn(lines: readonly string[]): Blank[] {
  const found = new Map<string, Blank>();
  lines.forEach((line, i) => {
    for (const m of line.matchAll(OPEN)) {
      const text = m[0];
      const drawn = /^[_Xx\u00D7]/.test(text);
      const before = line.slice(0, m.index).split(/[\uFF0C\u3002\uFF1B,;.]/).at(-1)!.replace(/[\s:\uFF1A_]+$/, '').trim();
      const key = drawn ? `${i} ${m.index}` : text;
      const had = found.get(key);
      if (had) had.at.push({ i, from: m.index });
      else found.set(key, { text, ask: drawn ? [...before].slice(-16).join('') : text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').trim(), at: [{ i, from: m.index }] });
    }
  });
  return [...found.values()].slice(0, BLANKS_MOST);
}

/** The lines as they are with what was written put in; the ones left empty stay as they were. */
export function filled(lines: readonly string[], blanks: readonly Blank[], words: readonly string[]): WordChange[] {
  const puts = blanks.flatMap((b, k) => (words[k]?.trim() ? b.at.map((a) => ({ ...a, long: b.text.length, to: words[k].trim() })) : []));
  return [...new Set(puts.map((p) => p.i))].map((i) => {
    // From the end of the line, so that the places before stay where they are.
    const now = puts.filter((p) => p.i === i).sort((a, b) => b.from - a.from).reduce((s, p) => s.slice(0, p.from) + p.to + s.slice(p.from + p.long), lines[i]);
    return { i, was: lines[i], now };
  });
}
