/**
 * The little abacus on the counter (plan-2.1.md K86): a sum as one writes it, worked out here without running anything.
 * + - * / ( ) and ^, the signs of a Chinese or a full-width keyboard too, thousands with commas, and a percentage that
 * means what people mean by it: 200 + 10% is 220. Pure.
 */
import { hanNumber } from './hansum';

export type TapeLine = { q: string; a: number };
export const TAPE_KEPT = 40;
export const SUM_CHARS = 120;
export const readTape = (v: unknown): TapeLine[] => (Array.isArray(v) ? v : []).flatMap((t): TapeLine[] =>
  (typeof t?.q === 'string' && t.q && Number.isFinite(t.a) ? [{ q: t.q.slice(0, SUM_CHARS), a: t.a }] : [])).slice(-TAPE_KEPT);

const HAN = '[一二两三四五六七八九十百千万零]+(?:点[零一二三四五六七八九]+)?';
const N = String.raw`(\d+(?:\.\d+)?|\([^()]*\))`;
/**
 * A sum said in words, in signs (plan-2.1.md K537): "一百二加三十", "300 打八折", "80 的 15%", "12 times 7", "20% off 80". What is
 * not a sum comes back with its words in it, and then comes to nothing.
 */
export function inSigns(said: string): string {
  let s = said.normalize('NFKC').toLowerCase().replace(/[?？。]+$/, '').replace(/(?:等于|是|得)?\s*(?:多少|几)$|(?:等于|得|=)$/, '').replace(/^(?:what(?:'s| is)|how much is|calculate|算(?:一)?下|请问)\s*/, '').trim();
  s = s.replace(/\s*的一半$/, '/2');
  // "1.2万", "2.5k": the figure and what it is counted in.
  s = s.replace(/(\d+(?:\.\d+)?)\s*(亿|万|千(?!克|米)|k\b)/g, (_, n: string, by: string) => String(Math.round(Number(n) * { 亿: 1e8, 万: 1e4, 千: 1e3, k: 1e3 }[by]! * 1e6) / 1e6));
  // "八折" is eight tenths, "八五折" 85 hundredths.
  s = s.replace(/([一二三四五六七八九])([一二三四五六七八九])?\s*折/g, (_, x: string, y?: string) => `${hanNumber(x)}${y ? `.${hanNumber(y)}` : ''}折`);
  s = s.replace(new RegExp(`百分之\\s*(${HAN}|\\d+(?:\\.\\d+)?)`, 'g'), (_, n: string) => `${/\d/.test(n) ? n : hanNumber(n)}%`).replace(new RegExp(HAN, 'g'), (n) => String(hanNumber(n)));
  return s.replace(/(\d(?:\.\d+)?)\s*元|(\d)\s*块钱?/g, (m) => m.replace(/\s*(?:元|块钱?)/, ''))
    // "3.5斤×4.8元/斤", "450/4人": what is counted says nothing about the sum.
    .replace(/(\d)\s*\/\s*(?:公斤|千克|斤|克|个|件|人|份|盒|箱|瓶|杯|天|次|张|本|只)(?![\u4e00-\u9fff])/g, '$1').replace(/(\d)\s*(?:公斤|千克|斤|克|个|件|人|份|盒|箱|瓶|杯|天|次|张|本|只)(?=\s*(?:[-+*/\u00D7x\u00F7)]|$))/g, '$1')
    .replace(/(\d+(?:\.\d+)?)\s*percent\b/g, '$1%')
    .replace(new RegExp(`^(\\d+(?:\\.\\d+)?)% off (?:of )?[$€£¥]?${N}$`), '$2*(1-$1/100)').replace(new RegExp(`^[$€£¥]?${N}\\s*(?:with |less )?(\\d+(?:\\.\\d+)?)% off$`), '$1*(1-$2/100)')
    .replace(new RegExp(`^(\\d+(?:\\.\\d+)?%)\\s*of\\s*[$€£¥]?${N}$`), '$2*($1)').replace(new RegExp(`${N}\\s*的\\s*(\\d+(?:\\.\\d+)?%)`, 'g'), '$1*($2)')
    .replace(new RegExp(`${N}\\s*(?:打|的)?\\s*(\\d(?:\\.\\d+)?|\\d\\d)\\s*折`, 'g'), (_, n: string, off: string) => `${n}*${off.length === 2 ? `0.${off}` : `(${off}/10)`}`)
    .replace(new RegExp(`(?:√|根号|(?:the )?square root of|sqrt)\\s*${N}`, 'g'), '($1^0.5)').replace(new RegExp(`${N}\\s*的?(?:平方根|开方)`, 'g'), '($1^0.5)')
    .replace(new RegExp(`${N}\\s*(?:的?平方|squared\\b)`, 'g'), '($1^2)').replace(new RegExp(`${N}\\s*(?:的?立方|cubed\\b)`, 'g'), '($1^3)').replace(new RegExp(`${N}\\s*(?:的\\s*)?(\\d+)\\s*次方`, 'g'), '($1^$2)').replace(/\bto the power of\b/g, '^')
    .replace(new RegExp(`^half (?:of )?\\s*[$€£¥]?${N}$`), '$1/2').replace(new RegExp(`${N}\\s*的\\s*${N}\\s*倍`, 'g'), '$1*$2')
    .replace(/\s*(?:加上?|\bplus\b)\s*/g, '+').replace(/\s*(?:减去?|\bminus\b|\bless\b)\s*/g, '-').replace(/\s*(?:乘以?|\btimes\b|\bmultiplied by\b)\s*/g, '*').replace(/\s*(?:除以|\bdivided by\b|(?<=\d )over(?= \d))\s*/g, '/');
}
const plain = (s: string) => s.normalize('NFKC').replace(/[\u00D7xX\u2217]/g, '*').replace(/\u00F7/g, '/').replace(/[\u2212\u2013\u2014]/g, '-').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/[\s=\uFFE5\u00A5$\u20AC\u00A3]/g, '');

/** What a sum said in words comes to; null for one written in signs, and for anything else. */
export function saidSum(line: string): number | null {
  const signs = inSigns(line).replace(/[$€£¥]/g, '');
  return signs !== line.toLowerCase() && /[^\d\s.()+\-*/^%=?？]/.test(line) && /^[\d\s.()+\-*/^%]+$/.test(signs) && /[\d)%]\s*[+*/^-]\s*[\d(.]/.test(signs) ? reckon(line) : null;
}
/** What a sum comes to, or null while it is not one. */
export function reckon(text: string): number | null {
  const signs = inSigns(text.replace(/(?<=\d)[\u00A0\u2009\u202F](?=\d{3}(?!\d))/g, ''));
  // Two numbers with nothing but a space between them.
  if (/\d\s+[\d.]/.test(signs)) return null;
  const s = plain(signs);
  if (!s || s.length > SUM_CHARS) return null;
  let at = 0;
  let broken = false;
  const fail = () => { broken = true; return 0; };
  /** A number or a bracket, with the percent signs after it: how much, and whether it was a percentage. */
  const atom = (): { n: number; pct: boolean } => {
    if (s[at] === '-') { at++; const a = power(); return { n: -a.n, pct: a.pct }; }
    if (s[at] === '+') { at++; return power(); }
    let n: number;
    if (s[at] === '(') {
      at++;
      n = sum();
      if (s[at] !== ')') return { n: fail(), pct: false };
      at++;
    } else {
      const m = /^(?:\d+\.?\d*|\.\d+)/.exec(s.slice(at));
      if (!m) return { n: fail(), pct: false };
      at += m[0].length;
      n = Number(m[0]);
    }
    let pct = false;
    while (s[at] === '%') { at++; n /= 100; pct = true; }
    return { n, pct };
  };
  function power(): { n: number; pct: boolean } {
    const a = atom();
    if (s[at] !== '^') return a;
    at++;
    return { n: a.n ** power().n, pct: false };
  }
  const product = (): { n: number; pct: boolean } => {
    let a = power();
    while (!broken && (s[at] === '*' || s[at] === '/' || s[at] === '(' || (s[at - 1] === ')' && /\d/.test(s[at] ?? '')))) {
      const how = s[at];
      if (how === '*' || how === '/') at++;
      const b = power();
      a = { n: how === '/' ? a.n / b.n : a.n * b.n, pct: false };
    }
    return a;
  };
  function sum(): number {
    let n = product().n;
    while (!broken && (s[at] === '+' || s[at] === '-')) {
      const by = s[at++] === '+' ? 1 : -1;
      const b = product();
      n += by * (b.pct ? n * b.n : b.n);
    }
    return n;
  }
  const n = sum();
  if (broken || at < s.length || !Number.isFinite(n)) return null;
  // The dust of binary fractions: 0.1 + 0.2 is 0.3.
  return Number(n.toPrecision(12));
}
