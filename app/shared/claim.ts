/** An expense claim (plan-2.1.md K385): what was spent on which day, added up, with the receipts behind it. Under `desk.claim`, without its pictures. Pure. */
export type ClaimRow = { day: string; what: string; /** In hundredths. */ sum: number };
export type Claim = { title: string; who: string; rows: ClaimRow[] };
export const [CLAIM_ROWS, CLAIM_CHARS] = [60, 40];
export const emptyClaim = (): Claim => ({ title: '', who: '', rows: [] });
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '');
export function readClaim(v: unknown): Claim {
  const c = (v && typeof v === 'object' ? v : {}) as Partial<Claim>;
  return { title: words(c.title, CLAIM_CHARS), who: words(c.who, CLAIM_CHARS), rows: (Array.isArray(c.rows) ? c.rows : []).flatMap((r): ClaimRow[] => (Number.isInteger(r?.sum) && r.sum > 0 && r.sum < 1e11 ? [{ day: /^\d{4}-\d{2}-\d{2}$/.test(String(r.day)) ? r.day : '', what: words(r.what, CLAIM_CHARS), sum: r.sum }] : [])).slice(0, CLAIM_ROWS) };
}
export const claimSum = (c: Claim): number => c.rows.reduce((n, r) => n + r.sum, 0);

const DIGITS = [...'\u96F6\u58F9\u8D30\u53C1\u8086\u4F0D\u9646\u67D2\u634C\u7396'];
const [UNITS, GROUPS] = [['', '\u62FE', '\u4F70', '\u4EDF'], ['', '\u4E07', '\u4EBF']];
/** A sum in the characters used on Chinese accounts, which cannot be altered with a stroke; `cents` in hundredths, below a trillion. */
export function sumInFull(cents: number): string {
  const yuan = Math.floor(cents / 100);
  const [jiao, fen] = [Math.floor(cents / 10) % 10, cents % 10];
  let out = '';
  let gap = false;
  for (let g = 2; g >= 0; g--) {
    const part = Math.floor(yuan / 10_000 ** g) % 10_000;
    if (!part) { if (out) gap = true; continue; }
    for (let u = 3; u >= 0; u--) {
      const d = Math.floor(part / 10 ** u) % 10;
      if (!d) { if (out) gap = true; continue; }
      if (gap) { out += DIGITS[0]; gap = false; }
      out += DIGITS[d] + UNITS[u];
    }
    // A nought at the end of a group is said only when something follows it.
    out += GROUPS[g];
    gap = part % 10 === 0;
  }
  if (out) out += '\u5143';
  if (!jiao && !fen) return `${out || `${DIGITS[0]}\u5143`}\u6574`;
  if (jiao) out += `${DIGITS[jiao]}\u89D2`;
  else if (out) out += DIGITS[0];
  return fen ? `${out}${DIGITS[fen]}\u5206` : `${out}\u6574`;
}
