import type { Answer } from './answers';
import { owed, stillOpen } from './bookings';
import type { Desk } from './desk';
import { money } from './echo';
import { bagFor, thingOf } from './homework';
import { strings } from './i18n';
import { daysLeft, goesOn, ofDay } from './pills';
import { toPay, unpaid } from './receipts';
import { toGo } from './visits';

const add = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const longest = <T>(all: readonly T[], low: string, name: (x: T) => string): T | undefined => [...all].filter((x) => name(x) && low.includes(name(x).toLowerCase())).sort((a, b) => name(b).length - name(a).length)[0];

/** "Mum took aspirin" and "曲奇剩 3 盒" tell something; these ask. */
const ASKS = /多少|几|哪|什么|啥|谁|吗$|没有?$|呢$|^(?:did|do|does|has|have|had|is|are|was|were|when|what|which|who|how|any|will)\b(?! taken| had)/i;
/** What is asked of the books of the end of December (D30): whether the medicine was taken and how long there is of it, what is left in stock, when the doctor is
 * next, what somebody ordered or still owes, the homework of a day. A medicine without a tick is only said to have none: the shop does not know. */
export function askBooks(line: string, desk: Desk, today: string, now: Date): Answer | null {
  if (!ASKS.test(line)) return null;
  const low = line.toLowerCase();
  const { and } = strings.ui.answers;
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const pill = longest(desk.pills, low, (p) => p.name);
  const whose = longest(desk.pills, low, (p) => p.who ?? '')?.who;
  if (pill && /够|剩|还有(?:多少|几)|\bleft\b|\bhow long\b|\blast\b/i.test(line)) {
    const n = daysLeft(pill);
    if (n !== null) return { of: 'pillLeft', with: { name: [pill.who, pill.name].filter(Boolean).join(' '), n: String(n) }, copy: String(n) };
  }
  if ((pill || (desk.pills.length && /药|\b(?:medicines?|tablets?|pills?|meds)\b/i.test(line))) && (/吃.{0,12}(?:吗|没有?)$/.test(line) || /\b(?:take|taken|took)\b/i.test(line))) {
    const mine = ofDay(desk.pills.filter((p) => goesOn(p, today) && (pill ? p.name === pill.name : true) && (!whose || p.who === whose)), today);
    const say = (x: (typeof mine)[number]) => ({ name: [x.pill.who, x.pill.name].filter(Boolean).join(' '), time: x.when ?? x.at });
    const missing = mine.filter((x) => !x.when && x.at <= clock);
    const last = mine.filter((x) => x.when).at(-1);
    if (missing.length) return { of: 'pillNot', with: { ...say(missing[0]), name: [...new Set(missing.map((x) => say(x).name))].join(and) }, copy: say(missing[0]).name };
    if (last) return { of: 'pillTaken', with: say(last), copy: last.when! };
    if (mine.length) return { of: 'pillNext', with: say(mine[0]), copy: mine[0].at };
  }
  const goods = longest(desk.stock, low, (s) => s.name);
  if (goods && /多少|几|剩|够|\bhow many\b|\bleft\b/i.test(line) && !/钱|\bcost\b/i.test(line)) { const n = `${goods.n}${goods.unit && ` ${goods.unit}`}`; return { of: 'stockLeft', with: { name: goods.name, n }, copy: n }; }
  if (/看病|看医生|复诊|复查|医院|\b(?:doctor|clinic|hospital|check-?up)\b/i.test(line) && /哪天|几号|什么时候|下次|\b(?:when|next)\b/i.test(line)) {
    const who = longest(desk.visits, low, (v) => v.who ?? '')?.who;
    const next = toGo(desk.visits, today).find((v) => v.next!.day >= today && (!who || v.who === who));
    if (next) return { of: 'visitNext', with: { name: [next.who, next.where].filter(Boolean).join(' '), day: next.next!.day, at: next.next!.at ? ` ${next.next!.at}` : '' }, copy: next.next!.day };
  }
  if (/差|欠|付清|付了|\bow(?:e|es)\b|\bpaid\b/i.test(line)) {
    const all = [...unpaid(desk.receipts.list).map((r) => ({ who: r.to, sum: toPay(r) })), ...stillOpen(desk.bookings).flatMap((b) => { const sum = owed(b); return sum ? [{ who: b.who, sum }] : []; })].filter((x) => x.who);
    const one = longest(all, low, (x) => x.who);
    if (one) { const n = money(all.filter((x) => x.who === one.who).reduce((s, x) => s + x.sum, 0)); return { of: 'owes', with: { name: one.who, n }, copy: n }; }
    if (all.length && /谁|\bwho\b/i.test(line)) { const what = [...new Set(all.map((x) => x.who))].map((w) => `${w} ${money(all.filter((x) => x.who === w).reduce((s, x) => s + x.sum, 0))}`).join(and); return { of: 'owesAll', with: { what }, copy: what }; }
  }
  if (/订|\border(?:ed)?\b/i.test(line)) {
    const b = longest(stillOpen(desk.bookings), low, (x) => x.who);
    if (b) return { of: 'ordered', with: { name: b.who, what: b.what, day: b.day, at: b.at ? ` ${b.at}` : '' }, copy: b.what };
  }
  const bag = /带什么|带啥|\b(?:bring|bag|pack)\b/i.test(line);
  if ((desk.homework.length || desk.schoolBag.length) && (bag || /作业|\bhomework\b/i.test(line)) && /什么|啥|哪些|没|吗|多少|\b(?:what|any|is there|left)\b/i.test(line)) {
    const day = /今天|\btoday\b/i.test(line) && bag ? today : /后天/.test(line) ? add(today, 2) : add(today, 1);
    const all = [...desk.homework.filter((h) => h.due === day && !h.done), ...bagFor(desk.schoolBag, desk.homework, day)].filter((h) => !!h.bring === bag);
    const what = all.map((h) => (bag ? thingOf(h.text) : [h.subject, h.text].filter(Boolean).join(' '))).join(and);
    return what ? { of: bag ? 'toBring' : 'homework', with: { day, what }, copy: what } : { of: bag ? 'noBring' : 'noHomework', with: { day }, copy: '' };
  }
  return null;
}
