import type { Answer } from './answers';
import { owed, stillOpen } from './bookings';
import type { Desk } from './desk';
import { money } from './echo';
import { namesIn, partIn, partOf, takeOut, unheard, type Heard } from './heard';
import { bagFor, SUBJECTS, thingOf } from './homework';
import { fill, strings } from './i18n';
import { daysLeft, goesOn, ofDay } from './pills';
import { sumOf, toPay, unpaid } from './receipts';
import { daysSaid } from './saiddays';
import { toGo } from './visits';

const add = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const words = (...all: (string | undefined)[]) => all.filter(Boolean).join(' ');
const said = (of: Answer['of'], more: Record<string, string>, copy: string): Answer => ({ of, with: more, copy });
/** The small words of a question, in all of them. */
const SMALL = /吗|呢|的|了|呀|啊|吧|我们?|有没有|没有|没|有|还|都|是不是|是|现在|一共|\b(?:the|my|our|i|we|us|me|do|does|did|has|have|had|is|are|was|there|still|yet|any|of|for|on|in|at|to|'s|s|please|and)\b/gi;

/** "Mum took aspirin" and "曲奇剩 3 盒" tell something; these ask. */
const ASKS = /有没有|是不是|吗|多少|几|哪|什么|啥|谁|吗$|没有?$|呢$|够不够|^(?:did|do|does|has|have|had|is|are|was|were|when|what|which|who|how|any|will)\b(?! taken| had)/i;

/** Whether it was taken, by what is ticked. Who or what is not on the list is said not to be there, and nobody else is answered for. */
function askPills(line: string, desk: Desk, today: string, clock: string): Answer | null {
  if (!desk.pills.length) return null;
  const h: Heard = { left: line };
  const names = namesIn(h, desk.pills.map((p) => p.name));
  const whos = namesIn(h, desk.pills.map((p) => p.who ?? ''));
  const any = takeOut(h, /药|\b(?:medicines?|tablets?|pills?|meds)\b/i);
  if (!names.length && !any || /前天|明[天早晚]|后天|\btomorrow\b/i.test(h.left)) return null;
  const own = !whos.length && /我(?!们)|\b(?:I|my)\b/i.test(h.left);
  if (own && !desk.pills.some((p) => !p.who)) return null;
  const mine = desk.pills.filter((p) => (!names.length || names.includes(p.name)) && (whos.length ? whos.includes(p.who ?? '') : !own || !p.who));
  const { and } = strings.ui.answers;
  const called = (p: { who?: string; name: string }) => words(p.who, p.name);
  const strange = (): Answer | null => {
    takeOut(h, SMALL);
    const pieces = unheard(h).split(' ').filter(Boolean);
    const who = pieces.length === 1 && !whos.length ? partOf(pieces[0], desk.pills.map((p) => p.who ?? '').filter(Boolean)) : null;
    if (who) return askPills(line.replace(pieces[0], who), desk, today, clock);
    return pieces.length ? said('pillUnknown', { what: pieces.join(' ') }, '') : null;
  };
  if (/够|剩|还有(?:多少|几)|还能吃|\bleft\b|\bhow long\b|\blast\b/i.test(h.left)) {
    takeOut(h, /够|剩下?|还有|还能|能|吃|多少|多久|几|天|片|粒|颗|\b(?:how|long|many|much|will|last|days?|left|enough|take)\b/gi);
    const odd = strange();
    if (odd) return odd;
    const all = mine.flatMap((p) => { const n = daysLeft(p); return n === null || !goesOn(p, today) ? [] : [{ name: called(p), n: String(n) }]; });
    if (!all.length) return null;
    if (all.length === 1) return said('pillLeft', all[0], all[0].n);
    const what = all.map((x) => fill(strings.ui.answers.pillDays, x)).join(and);
    return said('pillsLeft', { what }, what);
  }
  if (!(/吃/.test(line) && /吗|(?:没有?|呢)[?？]?$|有没有|是不是|谁|[没还]吃/.test(line)) && !/\b(?:take|taken|took|had|have)\b/i.test(line)) return null;
  const before = takeOut(h, /昨[天晚]|\byesterday\b/i);
  const part = partIn(h);
  takeOut(h, /吃过?|今天|已经|和|跟|这顿|那顿|谁|大家|\b(?:who|anyone|everyone|when|not|hasn't|haven't|didn't|take|taken|took|her|his|their|already|today|both)\b/gi);
  const odd = strange();
  if (odd) return odd;
  const day = before ? add(today, -1) : today;
  // Of a day before it was written down nothing is known.
  const rows = ofDay(mine.filter((p) => new Date(Number(p.id.slice(1))).toISOString().slice(0, 10) <= day), day).filter((x) => !part || part(x.at));
  const at = (t: string) => (before ? words(strings.ui.answers.when.yesterday, t) : t);
  const lines = (all: typeof rows, time: (x: (typeof rows)[number]) => string) => [...new Set(all.map((x) => x.pill))].map((p) => `${called(p)} ${at(all.filter((x) => x.pill === p).map(time).join('/'))}`).join(and);
  const missing = rows.filter((x) => !x.when && (before || x.at <= clock));
  const ticked = rows.filter((x) => x.when);
  if (missing.length === 1) return said('pillNot', { name: called(missing[0].pill), time: at(missing[0].at) }, called(missing[0].pill));
  if (missing.length) { const what = lines(missing, (x) => x.at); return said('pillsNot', { what }, what); }
  if (ticked.length > 1 || (before && ticked.length)) { const what = lines(ticked, (x) => x.when!); return said('pillsTaken', { what }, what); }
  const next = rows.find((x) => !x.when);
  if (ticked.length) { const more = { name: called(ticked[0].pill), time: ticked[0].when! }; return next ? said('pillTakenNext', { ...more, next: words(next.pill === ticked[0].pill ? '' : called(next.pill), next.at) }, more.time) : said('pillTaken', more, more.time); }
  return next ? said('pillNext', { name: called(next.pill), time: next.at }, next.at) : null;
}

/** What is asked of the books of the end of December (D30, D34): whether the medicine was taken and how long there is of it, what is left in stock, when the doctor is
 * next, what somebody ordered or still owes, the homework of a day. A question with a word in it that is not understood is not answered: it may be about somebody else. A
 * medicine without a tick is only said to have none: the shop does not know. */
export function askBooks(line: string, desk: Desk, today: string, now: Date): Answer | null {
  if (!ASKS.test(line)) return null;
  const { and } = strings.ui.answers;
  const pills = askPills(line, desk, today, `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
  if (pills) return pills;
  /** Nothing is left of the line once these names and words are out of it. */
  const clear = (h: Heard, more: RegExp) => { takeOut(h, more); takeOut(h, SMALL); return !unheard(h); };

  let h: Heard = { left: line };
  const [goods] = namesIn(h, desk.stock.map((s) => s.name));
  const kept = desk.stock.find((s) => s.name === goods);
  if (kept && !/\bhow much (?:is|are|does|do)\b(?!.*\bleft\b)/i.test(line) && clear(h, new RegExp(`够不够|够|多少|剩下?|几|存货|库存|家里|店里|[个盒包袋瓶箱件条卷张支把罐份束只]|\\b(?:how|many|much|left|enough|stock)\\b${kept.unit ? `|${kept.unit.replace(/[^\p{L}]/gu, '') || '几'}` : ''}`, 'giu'))) {
    const n = `${kept.n}${kept.unit && ` ${kept.unit}`}`;
    return said('stockLeft', { name: kept.name, n }, n);
  }
  if (/看病|看医生|复诊|复查|医院|\b(?:doctor|clinic|hospital|check-?up|appointment)\b/i.test(line) && /哪天|几号|什么时候|下次|\b(?:when|next)\b/i.test(line)) {
    h = { left: line };
    const whos = namesIn(h, desk.visits.map((v) => v.who ?? ''));
    namesIn(h, desk.visits.map((v) => v.where ?? ''));
    const own = !whos.length && /我(?!们)|\b(?:I|my)\b/i.test(h.left);
    const next = toGo(desk.visits, today).filter((v) => v.next!.day >= today && (whos.length ? whos.includes(v.who ?? '') : !own || !v.who)).sort((a, b) => a.next!.day.localeCompare(b.next!.day))[0];
    // "哪天看病了" and "上次" ask of one that is over.
    if (next && whos.length < 2 && !/[^该]了$/.test(line) && clear(h, /看病|看医生|复诊|复查|医院|下一?次|哪天|几号|什么时候|去|要|该|再|\b(?:when|next|doctor'?s?|clinic|hospital|check-?up|appointment|visit|due|see|go|her|his)\b/gi)) return said('visitNext', { name: words(next.who, next.where), day: next.next!.day, at: next.next!.at ? ` ${next.next!.at}` : '' }, next.next!.day);
  }
  if (/差|欠|付清|付了|\bow(?:e|es)\b|\bpaid\b/i.test(line) && !/付了(?:多少|几)/.test(line)) {
    const bills = unpaid(desk.receipts.list);
    const all = [...bills.map((r) => ({ who: r.to, sum: toPay(r) })), ...stillOpen(desk.bookings).flatMap((b) => {
      const sum = owed(b);
      // A receipt written out from a booking is the same money.
      return sum && !bills.some((r) => r.to.toLowerCase() === b.who.toLowerCase() && sumOf(r) === b.sum && toPay(r) === sum) ? [{ who: b.who, sum }] : [];
    })].filter((x) => x.who);
    const of = (who: string) => money(all.filter((x) => x.who.toLowerCase() === who.toLowerCase()).reduce((s, x) => s + x.sum, 0));
    h = { left: line };
    const whos = namesIn(h, all.map((x) => x.who));
    const asked = /谁|\bwho\b/i.test(h.left);
    if (clear(h, /差|欠|付清|付|多少|钱|谁|账|\b(?:how|much|owes?|paid|full|who|hasn't|money)\b/gi)) {
      if (whos.length === 1 && !asked) return said('owes', { name: whos[0], n: of(whos[0]) }, of(whos[0]));
      if (!whos.length && all.length && asked) { const what = [...new Set(all.map((x) => x.who))].map((w) => `${w} ${of(w)}`).join(and); return said('owesAll', { what }, what); }
    }
  }
  if (/订|来取|来拿|\border(?:ed)?\b|\bcom(?:e|ing)\b|\bpick(?:ing)? ?up\b|\bcollect(?:ing)?\b/i.test(line)) {
    h = { left: line };
    const open = stillOpen(desk.bookings);
    const [who] = namesIn(h, open.map((b) => b.who));
    const all = open.filter((b) => b.who === who);
    if (all.length && clear(h, /预?订|来取|来拿|什么时候|什么|哪天|几号|几点|多少|要|东西|\b(?:what|when|order(?:ed)?|com(?:e|ing)|pick(?:ing)? ?up|collect(?:ing)?|booking|it)\b/gi)) {
      if (all.length === 1) return said('ordered', { name: who, what: all[0].what, day: all[0].day, at: all[0].at ? ` ${all[0].at}` : '' }, all[0].what);
      const what = all.map((b) => `${b.what} (${words(b.day.slice(5), b.at)})`).join(and);
      return said('orderedAll', { name: who, what }, what);
    }
  }
  const bag = /带什么|带啥|带哪|\b(?:bring|bag|pack)\b/i.test(line);
  if ((desk.homework.length || desk.schoolBag.length) && (bag || /作业|\bhomework\b/i.test(line))) {
    h = { left: line };
    const kids = [...new Set([...desk.homework, ...desk.schoolBag].flatMap((x) => x.who ?? []))];
    const whos = namesIn(h, kids);
    const subject = bag ? undefined : new RegExp(SUBJECTS, 'i').exec(h.left)?.[0];
    if (subject) h.left = h.left.replace(subject, ' ');
    const day = daysSaid(h.left, now)[0];
    if (day) h.left = h.left.replace(day.said, ' ');
    if (!clear(h, /作业|带|要|需要|什么|啥|哪些|做完|写完|做|写|完|多少|几|样|今晚|上学|书包|里|放|去|学校|和|\b(?:what|which|homework|bring|take|bag|pack|need|left|got|should|school|tonight|done|finished|goes?|put)\b/gi)) return null;
    // Tonight's homework is for tomorrow; what is taken along is for the day itself.
    const due = day && (bag || day.day > today) ? day.day : add(today, 1);
    const its = [...desk.homework.filter((x) => x.due === due), ...bagFor(desk.schoolBag, desk.homework, due)].filter((x) => !!x.bring === bag && (!whos.length || whos.includes(x.who ?? '')) && (!subject || x.subject?.toLowerCase() === subject.toLowerCase()));
    const all = its.filter((x) => !x.done);
    // "Nothing left" would be more than is known, when that one was never written down.
    if (!bag && !its.length && (whos.length || subject)) return said('homeworkNone', { day: due, what: words(...whos, subject) }, '');
    // Of two children it is said whose each thing is.
    const what = all.map((x) => words(kids.length > 1 && whos.length !== 1 ? x.who : '', bag ? thingOf(x.text) : words(x.subject, x.text))).join(and);
    return what ? said(bag ? 'toBring' : 'homework', { day: due, what }, what) : said(bag ? 'noBring' : 'noHomework', { day: due }, '');
  }
  return null;
}
