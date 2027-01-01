import { daysTo, type Due } from './dues';
import { isIn, kindOf, lastLike, PURSE_CHARS, SUM_MOST, type PurseKind, type PurseLine } from './purse';
import { dayIn } from './tablefix';

/** A sheet of payments from a bank or a wallet read into lines for the accounts (plan-2.1.md K428). Pure. */
export type Told = Omit<PurseLine, 'id'> & { /** Written down already, or a move between one's own accounts: not ticked by itself. */ had?: true; own?: true; /** The bill it pays, by its id and its words (plan-2.1.md K444). */ pays?: { id: string; text: string } };
/** So many days a bank may be away from the day a bill was due, or was ticked as paid. */
const NEAR = 7;
export const TOLD_MOST = 1000;
const DAY = /^(?:交易|记账|入账|付款|支付|创建)*(?:日期|时间|日)$|交易时间|交易日|\bdate\b|^time$|posted/i;
const OUT = /^(?:支出|借方|付款金额|withdrawals?|debit|money out|paid out)/i;
const IN = /^(?:收入|贷方|存入|收款金额|deposits?|credit|money in|paid in)/i;
const SUM = /金额|发生额|amount|^(?:sum|value|gross)$/i;
/** What kind of payment it was, in the bank's own words. */
const TYPE = /交易类型|^(?:transaction )?type$/i;
const TO_BANK = /^(?:general withdrawal|transfer to bank)/i;
const WAY = /收入?\s*\/\s*支|收\s*\/\s*支|收支|借贷|direction/i;
/** A column that says of each payment which way it went, whatever stands over it. */
const WAY_WORD = /^(?:dr|cr|debit|credit)\.?$/i;
const WHO = /交易对方|对方(?:户名|名称|账户名)?$|商户|merchant|payee|counterparty|^name$/i;
const WHAT = /商品|摘要|说明|用途|description|memo|details|narrati(?:ve|on)|particulars|remarks|备注|reference/i;
const STATE = /状态|status/i;
const NOT_DONE = /关闭|失败|撤销|取消|全额退款|cancel|fail|declin|revers/i;

/** What a card was paid off with, or what only comes in: they tell which way a sheet's signs go. */
const PAID_OFF = /thank ?you|payment received|autopay|还款/i;
const COMES_IN = /salary|payroll|wages?\b|deposit|工资|薪/i;

/** 1,234.50, ¥12, (30.00), 45.10-, 12,50 and -5 alike, in hundredths with their sign. */
export function sumIn(v: string): number | null {
  const s = v.replace(/(?:US|HK|NT|NZ|AU|CA|SG|[ACS])(?=\$)|[\s￥¥$€£₹]|元|CNY|RMB|USD|AUD|EUR|GBP|HKD|CAD|SGD|NZD|INR|(?:DR|CR)\.?$/gi, '').replace(/^[\u2212\uFF0D]/, '-')
    // One or two figures after the last comma are cents, as much of Europe writes them; three are thousands.
    .replace(/^([^,]*),(\d{1,2})(?!\d)/, (_, whole: string, cents: string) => `${whole.replace(/\./g, '')}.${cents}`).replace(/[,，]/g, '').replace(/^([\d.]+)-$/, '-$1');
  const m = /^(\()?([+-]?\d+(?:\.\d+)?)\)?$/.exec(s);
  return m ? Math.round(Number(m[2]) * 100) * (m[1] ? -1 : 1) : null;
}
/** The day in a cell that may hold the hour as well, or be the number a spreadsheet keeps for it. */
export function dayOf(v: string): string | null {
  const s = v.trim();
  if (/^\d{5}(?:\.\d+)?$/.test(s)) return new Date(Math.floor(Number(s) - 25569) * 86_400_000).toISOString().slice(0, 10);
  const plain = dayIn(s.split(/[T\s]/)[0]) ?? dayIn(s);
  if (plain || !/[a-z]{3}/i.test(s)) return plain;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 8/3/2026 is two days: the reading that every line allows, and of two the one that keeps the sheet together, for a sheet is of a few weeks. */
function dayFirst(cells: readonly string[]): boolean {
  const two = cells.flatMap((c) => { const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/.exec(c.trim()); return m ? [m.slice(1).map(Number)] : []; });
  if (two.some(([a]) => a > 12)) return true;
  if (!two.length || two.some(([, b]) => b > 12)) return false;
  const wide = (of: number[]) => Math.max(...of) - Math.min(...of);
  return wide(two.map(([a, b, y]) => Date.UTC(y, b - 1, a))) < wide(two.map(([a, b, y]) => Date.UTC(y, a - 1, b)));
}
/** 13/02/26 with its year written out (plan-2.1.md K504). */
const yearWhole = (c: string) => c.trim().replace(/^(\d{1,2}\/\d{1,2}\/)([23]\d)(?!\d)/, '$120$2');
/** A sheet with no heads, as some banks give (plan-2.1.md K462): the columns told by what is in them, the first sum being the payment and a later one what is left. */
function headed(rows: readonly (readonly string[])[]): readonly (readonly string[])[] {
  const full = rows.filter((r) => r.some((c) => c.trim()));
  const wide = Math.max(0, ...full.slice(0, 200).map((r) => r.length));
  const most = (i: number, fits: (c: string) => boolean) => full.length > 0 && full.filter((r) => fits((r[i] ?? '').trim())).length >= full.length * 0.8;
  const cols = Array.from({ length: wide }, (_, i) => i);
  const isDay = (c0: string, c = yearWhole(c0)) => /[-/.年a-z]/i.test(c) && !!(dayOf(c) ?? dayOf(c.replace(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/, '$3-$2-$1')));
  const day = cols.find((i) => most(i, isDay));
  const sum = cols.find((i) => i !== day && most(i, (c) => /[.,+-]/.test(c) && sumIn(c) !== null)) ?? cols.find((i) => i !== day && most(i, (c) => sumIn(c) !== null && c.length < 9));
  if (day === undefined || sum === undefined) return [];
  const long = (i: number) => full.reduce((n, r) => n + (sumIn((r[i] ?? '').trim()) === null ? (r[i] ?? '').trim().length : 0), 0);
  const what = cols.filter((i) => i !== day && i !== sum && long(i) > 0).sort((a, b) => long(b) - long(a))[0];
  return [cols.map((i) => (i === day ? 'date' : i === sum ? 'amount' : i === what ? 'description' : '')), ...full];
}
export function statementIn(given: readonly (readonly string[])[], purse: readonly PurseLine[], bills: readonly Due[] = []): Told[] {
  // Such files begin with a few lines about the account, so the heads are looked for.
  const headAt = given.slice(0, 60).findIndex((r) => r.some((c) => DAY.test(c.trim())) && r.some((c) => SUM.test(c) || OUT.test(c.trim()) || IN.test(c.trim())));
  const [rows, top] = headAt < 0 ? [headed(given), 0] : [given, headAt];
  if (!rows.length) return [];
  const heads = rows[top].map((c) => c.trim());
  const body = rows.slice(top + 1).filter((r) => r.some((c) => c.trim()));
  const byWord = heads.findIndex((_, i) => body.length > 0 && body.filter((r) => WAY_WORD.test((r[i] ?? '').trim())).length >= body.length * 0.8);
  const headWay = heads.findIndex((h) => WAY.test(h));
  const way = byWord >= 0 ? byWord : headWay;
  const at = (what: RegExp) => heads.findIndex((h, i) => i !== way && i !== headWay && what.test(h));
  const [day, out, into, who, what, state] = [at(DAY), at(OUT), at(IN), at(WHO), at(WHAT), at(STATE)];
  const sum = heads.findIndex((h, i) => i !== out && i !== into && i !== way && SUM.test(h));
  const type = heads.findIndex((h, i) => i !== way && TYPE.test(h));
  const cell = (r: readonly string[], i: number) => (i < 0 ? '' : (r[i] ?? '').trim());
  const signed = way < 0 && sum >= 0 && body.some((r) => (sumIn(cell(r, sum)) ?? 0) < 0);
  // A card's own sheet has what was bought above nothing, and what paid the card off below it.
  const said = (r: readonly string[]) => `${cell(r, who)} ${cell(r, what)}`;
  const [above, below] = [body.filter((r) => (sumIn(cell(r, sum)) ?? 0) > 0), body.filter((r) => (sumIn(cell(r, sum)) ?? 0) < 0)];
  const ofCard = signed && !above.some((r) => COMES_IN.test(said(r))) && (below.some((r) => PAID_OFF.test(said(r))) || (above.length >= 5 && above.length >= below.length * 3));
  const turned = dayFirst(rows.slice(top + 1).map((r) => yearWhole(cell(r, day))));
  const has = new Map<string, number>();
  for (const l of purse) { const k = `${l.day} ${l.sum} ${isIn(l.kind)}`; has.set(k, (has.get(k) ?? 0) + 1); }
  // What a bill put in when it was ticked as paid carries its words, on the day of the click; the bank may have another day.
  const booked = purse.filter((l) => !isIn(l.kind) && bills.some((b) => b.text === l.note && b.sum === l.sum));
  const open = [...bills];
  const near = <T extends { day: string }>(from: T[], day: string, fits: (x: T) => boolean): T | undefined => {
    const i = from.findIndex((x) => fits(x) && Math.abs(daysTo(x.day, day)) <= NEAR);
    return i < 0 ? undefined : from.splice(i, 1)[0];
  };
  // A purchase given back whole is closed and left out, and what came back for it goes with it.
  const closed = body.filter((r) => NOT_DONE.test(cell(r, state))).map((r) => `${cell(r, who)} ${Math.abs(sumIn(cell(r, sum)) ?? 0)}`);
  return rows.slice(top + 1).flatMap((r): Told[] => {
    const on = dayOf(turned ? yearWhole(cell(r, day)).replace(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/, '$3-$2-$1') : yearWhole(cell(r, day)));
    if (!on || NOT_DONE.test(cell(r, state))) return [];
    const [gone, came] = [sumIn(cell(r, out)), sumIn(cell(r, into))];
    const n = gone || came || sumIn(cell(r, sum));
    if (!n || Math.abs(n) > SUM_MOST) return [];
    const marked = /(?:DR|CR)\.?$/i.exec(cell(r, sum))?.[0] ?? '';
    const said = cell(r, way) || marked;
    const words = [...new Set([cell(r, who), cell(r, what)].filter((w) => w && w !== '/'))].join(' ');
    // A wallet does not count money given back as coming in, but it did.
    const back = /退款|refund/i.test(`${words} ${cell(r, state)}`) && !/支出/.test(said);
    const undone = back ? closed.indexOf(`${cell(r, who)} ${Math.abs(n)}`) : -1;
    if (undone >= 0) { closed.splice(undone, 1); return []; }
    const cameIn = back ? true : gone ? false : came ? true : said ? /收入|贷|credit|\bcr\b|\bin\b/i.test(said) : signed ? n > 0 !== ofCard : false;
    const own = TO_BANK.test(cell(r, type)) || !back && !gone && !came && !!said && byWord < 0 && !/收入|支出|借|贷|credit|debit|\b[cd]r\b|\bin\b|\bout\b/i.test(said);
    const note = [...words].slice(0, PURSE_CHARS).join('').trim();
    const last = lastLike(purse, note)?.kind;
    const kind: PurseKind = last && isIn(last) === cameIn ? last : cameIn ? (back ? 'refund' : /工资|薪|salary|payroll|wage/i.test(`${words} ${cell(r, type)}`) ? 'pay' : 'income') : kindOf(words);
    const k = `${on} ${Math.abs(n)} ${cameIn}`;
    const exact = (has.get(k) ?? 0) > 0;
    if (exact) has.set(k, has.get(k)! - 1);
    const had = exact || (!cameIn && !!near(booked, on, (l) => l.sum === Math.abs(n)));
    const bill = had || cameIn || own ? undefined : near(open, on, (b) => !!b.every && b.sum === Math.abs(n));
    return [{ day: on, sum: Math.abs(n), kind: bill ? 'home' : kind, ...(bill ? { pays: { id: bill.id, text: bill.text } } : {}), ...(note ? { note } : {}), ...(had ? { had: true as const } : {}), ...(own ? { own: true as const } : {}) }];
  }).slice(0, TOLD_MOST);
}
