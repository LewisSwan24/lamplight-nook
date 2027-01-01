/**
 * Numbers in a file that its owner may not mean to hand on (plan-2.1.md K222): identity cards, phones, bank cards, addresses for
 * mail, and keys to other services. Only what checks out as one is named: an identity number and a bank card both carry a
 * digit that has to fit. Numbers written as they are elsewhere count too (plan-2.1.md K483): +61, (02) and 555-0123. Pure.
 */
export const PRIVATE_KINDS = ['id', 'card', 'phone', 'email', 'key', /** Where a photo was taken (plan-2.1.md K337), in photoplace.ts. */ 'place'] as const;
export type PrivateKind = (typeof PRIVATE_KINDS)[number];
type Bit = { kind: PrivateKind; at: number; text: string };

const WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
const idOk = (s: string) => '10X98765432'[[...s.slice(0, 17)].reduce((n, d, i) => n + Number(d) * WEIGHTS[i], 0) % 11] === s[17].toUpperCase() && Number(s.slice(10, 12)) >= 1 && Number(s.slice(10, 12)) <= 12;
/** The check digit a bank card's number ends on. */
const cardOk = (s: string) => /^[3-6]/.test(s) && !/^(\d)\1+$/.test(s) && [...s].reverse().reduce((n, d, i) => { const v = Number(d) * (i % 2 ? 2 : 1); return n + (v > 9 ? v - 9 : v); }, 0) % 10 === 0;
/** An account number for transfers abroad: moved about and read as one number, it leaves 1 when divided by 97. */
const ibanOk = (s: string) => s.length >= 15 && s.length <= 34 && [...(s.slice(4) + s.slice(0, 4))].reduce((n, c) => Number(`${n}${parseInt(c, 36)}`) % 97, 0) === 1;
const longEnough = (s: string) => { const n = s.replace(/\D/g, '').length; return n >= 8 && n <= 15; };
const FIND: { kind: PrivateKind; as: RegExp; ok?: (digits: string) => boolean }[] = [
  { kind: 'key', as: /\b(?:sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|github_pat_\w{30,}|[sr]k_(?:live|test)_[A-Za-z0-9]{16,}|xox[abeprs]-[A-Za-z0-9-]{16,}|eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]{10,})/g },
  { kind: 'email', as: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g },
  { kind: 'card', as: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g, ok: ibanOk },
  { kind: 'id', as: /(?<![\dA-Za-z])\d{17}[\dXx](?![\dA-Za-z])/g, ok: idOk },
  { kind: 'id', as: /(?<![\d-])(?!000|666|9)\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?![\d-])/g },
  { kind: 'card', as: /(?<![\d.])3[47]\d{2}[ -]\d{6}[ -]\d{5}(?![\d.])/g, ok: cardOk },
  { kind: 'card', as: /(?<![\d.])(?:\d{4}[ -]){3}\d{1,7}(?![\d.])|(?<![\d.])\d{15,19}(?![\d.])/g, ok: cardOk },
  { kind: 'phone', as: /(?<![\d.])(?:\+?86[ -]?)?1[3-9]\d[ -]?\d{4}[ -]?\d{4}(?![\d.])/g },
  // With the country in front, then as in Britain, in Australia, in North America, and a landline in China.
  { kind: 'phone', as: /(?<![\d.+])\+\d{1,3}(?:[ -]?\(?\d{1,4}\)?){2,5}(?![\d.])/g, ok: longEnough },
  { kind: 'phone', as: /(?<![\d.+-])(?:07\d{3} ?\d{3} ?\d{3}|\(?02\d\)? \d{4} \d{4}|\(?01\d{2,3}\)? \d{3} ?\d{3,4})(?![\d.-])/g },
  { kind: 'phone', as: /(?<![\d.+-])(?:04\d{2}[ -]?\d{3}[ -]?\d{3}|\(0[2378]\) ?\d{4}[ -]?\d{4}|0[2378] \d{4} \d{4})(?![\d.-])/g },
  { kind: 'phone', as: /(?<![\d.+-])(?:\([2-9]\d{2}\) ?|[2-9]\d{2}-)[2-9]\d{2}-\d{4}(?![\d.-])/g },
  { kind: 'phone', as: /(?<![\d.+-])0\d{2,3}-\d{7,8}(?![\d.-])/g },
];

export function privateIn(line: string): Bit[] {
  const out: Bit[] = [];
  for (const { kind, as, ok } of FIND) for (const m of line.matchAll(as)) {
    const from = m.index;
    if (ok && !ok(m[0].replace(/[ ()-]/g, ''))) continue;
    if (!out.some((b) => from < b.at + b.text.length && b.at < from + m[0].length)) out.push({ kind, at: from, text: m[0] });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** The same with its middle starred, so that it can still be told which one it was. */
function starred({ kind, text }: Bit): string {
  if (kind === 'key') return '*'.repeat(8);
  if (kind === 'email') return `${text[0]}***${text.slice(text.indexOf('@'))}`;
  const digits = text.replace(/^\+?86[ -]?(?=1)/, '').replace(/[ ()-]/g, '');
  const [head, tail] = kind === 'id' && digits.length === 18 ? [6, 4] : kind === 'phone' ? [3, 4] : [0, 4];
  return `${digits.slice(0, head)}${'*'.repeat(digits.length - head - tail)}${digits.slice(-tail)}`;
}
export function masked(line: string): string {
  let out = line;
  for (const b of privateIn(line).reverse()) out = out.slice(0, b.at) + starred(b) + out.slice(b.at + b.text.length);
  return out;
}
/** What a card shows of one: never the whole of it. */
export const shownAs = (b: Bit): string => starred(b);
