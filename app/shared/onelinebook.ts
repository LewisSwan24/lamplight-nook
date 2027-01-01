import { bookingIn, everyWeek, itemsIn, owed, readBooking, stillOpen, type Booking } from './bookings';
import { money } from './echo';
import type { Desk, DeskChange } from './desk';
import { namesIn, pairedIn, partIn, partOf, takeOut, unheard, type Heard } from './heard';
import { homeworkIn, newOnes, SUBJECTS, thingOf, type Homework } from './homework';
import type { Meant } from './oneline';
import { ofDay } from './pills';
import { sumOf, toPay, unpaid } from './receipts';
import { stockFor } from './stock';

const minutes = (at: string) => Number(at.slice(0, 2)) * 60 + Number(at.slice(3));
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const words = (...all: (string | undefined | false)[]) => all.filter(Boolean).join(' ');
/** Several done as one, taken back as one. */
const each = (all: readonly Meant[]): Meant => (all.length === 1 ? all[0] : { to: all.every((m) => m.to === all[0].to) ? all[0].to : 'each', what: all.map((m) => m.what).join(' + '), change: { do: 'each', all: all.map((m) => m.change) } });
/** One is meant; of more than one, the person says which. */
const oneOf = (all: readonly Meant[], doubt = false): Meant[] => (all.length > 1 || doubt ? all.slice(0, 8).map((m) => ({ ...m, ask: true })) : [...all]);
const groups = <T>(all: readonly T[], by: (x: T) => string): T[][] => [...new Set(all.map(by))].map((k) => all.filter((x) => by(x) === k));

/** Not done, not yet, not today, or not all there is to it. */
const NOT_SO = /没|未|忘|别|不|要|该|想|会|准备|打算|提醒|明|昨|前天|后天|又|\b(?:not|never|yet|forgot|forget|should|must|will|won't|to|yesterday|tomorrow|again)\b|n't\b/i;
/** "吃了降压药", "妈妈的药吃过了", "mum took her aspirin": the time nearest to now that has no tick yet, never one that is still hours away. */
function pillSaid(line: string, desk: Desk, today: string, at: number, clock: string): Meant[] {
  if (!desk.pills.length || !/吃|\b(?:took|taken|had)\b/i.test(line)) return [];
  const h: Heard = { left: line };
  const names = namesIn(h, desk.pills.map((p) => p.name));
  const whos = namesIn(h, desk.pills.map((p) => p.who ?? ''));
  if (whos.length > 1 && !pairedIn(line, whos)) return [];
  const any = takeOut(h, /药|\b(?:medicines?|tablets?|pills?|meds)\b/i);
  if (NOT_SO.test(h.left) || !takeOut(h, /吃(?:完了?|过了?|(?=[\s\u0001]*了))|(?:\b(?:has |have |had )|'s |'ve )?\b(?:just |already )?(?:took|taken|had)\b/i)) return [];
  const part = partIn(h);
  const me = takeOut(h, /^\s*(?:我|I\b)/i);
  takeOut(h, /[一两二三四半\d]+\s*(?:片|粒|颗|勺|包|袋|支|滴|丸)|\b(?:an?|one|two|three|\d+)\b/gi);
  takeOut(h, /今天|刚刚?|已经|都|把|的|了|和|跟|\b(?:the|my|her|his|their|and|both|all|today|just|already|of)\b/gi);
  let doubt = false;
  // "妈吃了…", "维生素" where it is called "维生素D": it may be that one.
  for (const piece of unheard(h).split(' ').filter(Boolean)) {
    const [who, name] = [whos.length ? null : partOf(piece, desk.pills.map((p) => p.who ?? '').filter(Boolean)), names.length || piece.length < 2 ? null : partOf(piece, desk.pills.map((p) => p.name))];
    if (who) whos.push(who); else if (name) names.push(name); else return [];
    doubt = true;
  }
  if (!names.length && !any) return [];
  const open = ofDay(desk.pills, today).filter((x) => !x.when && minutes(x.at) <= at + 120 && (!part || part(x.at)) && (!names.length || names.includes(x.pill.name)) && (whos.length ? whos.includes(x.pill.who ?? '') : !me || !x.pill.who));
  const near = groups(open, (x) => x.pill.id).map((g) => g.sort((a, b) => Math.abs(minutes(a.at) - at) - Math.abs(minutes(b.at) - at))[0]);
  const tick = (x: (typeof near)[number]): Meant => ({ to: 'pill', what: words(x.pill.who, x.pill.name, x.at), change: { do: 'takePill', id: x.pill.id, at: x.at, when: clock } });
  const said = Math.max(1, whos.length) * Math.max(1, names.length);
  // "妈妈和爸爸都吃了降压药": all of them, or none of it is right.
  if (said > 1) return near.length === said ? oneOf([each(near.map(tick))], doubt) : [];
  // Of several for one person those of one hour go down together, or one by one.
  const hour = near.filter((x) => x.at === near[0].at && (x.pill.who ?? '') === (near[0].pill.who ?? ''));
  const out = !names.length && hour.length > 1 && hour.length === near.length ? oneOf([each(near.map(tick)), ...near.map(tick)]) : oneOf(near.map(tick), doubt);
  // "降压药吃完了" may be the box, and not the day's.
  return /[吃喝]完了$/.test(line) && names.length ? [...out, { to: 'buying' as const, what: names[0], change: { do: 'addBuy' as const, texts: [names[0]] } }].map((m) => ({ ...m, ask: true })) : out;
}

const MOVED = /^(?:今天|刚刚?|又)?\s*(.{0,20}?)\s*(用了|用掉了?|卖了|卖掉了?|卖出了?|进了|进货|到货|补了|补货)\s*[:：]?\s*(.{1,60})$|^(?:I |we |today )?()(used|sold|restocked|got in)\s+(.{1,60})$/i;
const COUNTED = /(\d+(?:\.\d+)?|[一二两三四五六七八九十])\s*[个盒包袋瓶箱件条卷张支把罐份束只]/g;
/** "用了 3 个包装盒", "曲奇卖了 2 盒". With a price in it, it is money. Null: goods, but none that are kept, and not money either. */
function goodsSaid(line: string, desk: Desk): Meant[] | null {
  const m = MOVED.exec(line);
  if (!m || /元|块钱?|[$￥¥£€]|\d\.\d\d\b/.test(line)) return [];
  const [name, verb, rest] = [m[1] ?? m[4] ?? '', m[2] ?? m[5], m[3] ?? m[6]];
  const sign = /进|到货|补|restocked|got in/i.test(verb) ? 1 : -1;
  const all = rest.split(/[、]|和|\s+and\s+/i).map((part) => {
    const its = itemsIn(name && /^[\d一二两三四五六七八九十]/.test(part.trim()) ? `${name} ${part}` : part.trim().replace(/^(\d+(?:\.\d+)?|[一二两三四五六七八九十])\s*([个盒包袋瓶箱件条卷张支把罐份束只])\s*(.+)$/, '$3 $1 $2'));
    const s = its.length === 1 && /[\d一二两三四五六七八九十]/.test(part) ? stockFor(desk.stock, its[0]) : undefined;
    return s && its[0].n > 0 && s.n + sign * its[0].n >= 0 ? { to: 'stock' as const, what: `${s.name} ${sign > 0 ? '+' : '\u2212'}${its[0].n}${s.unit && ` ${s.unit}`}`, change: { do: 'moveStock' as const, id: s.id, by: sign * its[0].n } } : null;
  });
  if (all.every((x) => x)) return [each(all as Meant[])];
  return COUNTED.test(line) && !/\d/.test(line.replace(COUNTED, '')) ? null : [];
}

/** Whose it is: the name as it is kept, or, not for certain, the only longer one it can be the beginning or the end of. Never a shorter one: "Mrs Leeson" is not "Mrs Lee". */
function whoIs(said: string, names: readonly string[]): { name: string; doubt: boolean } | null {
  const exact = names.find((n) => same(n, said));
  const part = exact || said.trim().length < 2 ? null : partOf(said.trim(), names);
  return exact ? { name: exact, doubt: false } : part ? { name: part, doubt: true } : null;
}
const bookingWords = (b: Booking, long: boolean) => words(b.who, b.what, long && b.day.slice(5), owed(b) ? money(owed(b)!) : '');
function cameSaid(line: string, desk: Desk): Meant[] {
  // "取走了，付清了" is what being picked up means.
  line = line.replace(/[，,\s]*(?:钱)?(?:也|都)*付清了$|,? and paid(?: in full)?$/i, '');
  const m = /^(.{1,30}?)(?:已经|刚刚?|都|被)*(?:来)?取(?:走|货)?了\s*(.{0,30})$/.exec(line) ?? /^(.{1,40}?) (?:has |have )?(?:just |already )?(?:picked up|collected)(?: (?:the |her |his |their |an? )?(.{1,40}))?$/i.exec(line);
  if (!m) return [];
  const open = stillOpen(desk.bookings);
  const its = /^(.+?)的(.+)$/.exec(m[1]);
  if (its && !m[2] && open.some((b) => same(b.who, its[1]))) [m[1], m[2]] = [its[1], its[2]];
  const what = (m[2] ?? '').replace(/^[一二两三四\d]+\s*[个盒包袋瓶箱件条卷张支把罐份束只]?/, '').replace(/^(?:it|order|everything|东西|货)$/i, '').trim();
  const one = (said: string): Meant[] => {
    const who = whoIs(said, open.map((b) => b.who));
    const theirs = who ? open.filter((b) => b.who === who.name && (!what || itemsIn(b.what).some((i) => i.name.toLowerCase().includes(what.toLowerCase())))) : [];
    return oneOf(theirs.map((b) => ({ to: 'came', what: bookingWords(b, theirs.length > 1), change: { do: 'cameBooking', id: b.id, purse: true, stock: true } })), who?.doubt);
  };
  const people = open.some((b) => same(b.who, m[1])) ? [m[1]] : m[1].split(/和|跟|、|\s+and\s+/i);
  const all = people.map(one);
  return all.length === 1 ? all[0] : all.every((x) => x.length === 1 && !x[0].ask) ? [each(all.flat())] : [];
}
function paidSaid(line: string, desk: Desk): Meant[] {
  const m = /^(.{1,20}?)(?:已经|刚刚?|都)*付清了$/.exec(line) ?? /^(.{1,30}?) (?:has )?(?:just |already )?paid in full$/i.exec(line);
  const [bills, open] = [unpaid(desk.receipts.list), stillOpen(desk.bookings).filter((b) => owed(b))];
  const who = m && whoIs(m[1], [...bills.map((r) => r.to), ...open.map((b) => b.who)]);
  if (!who) return [];
  const mine = bills.filter((r) => same(r.to, who.name));
  // A receipt written out from a booking is the same money.
  const twin = (b: Booking) => mine.find((r) => sumOf(r) === b.sum && toPay(r) === owed(b));
  const theirs = open.filter((b) => same(b.who, who.name));
  const settle = (b: Booking, purse: boolean): DeskChange => { const { id, ...booking } = b; return { do: 'keepBooking', id, booking: { ...booking, paid: b.sum }, purse }; };
  const long = mine.length + theirs.filter((b) => !twin(b)).length > 1;
  return oneOf([
    ...mine.map((r): Meant => { const b = theirs.find((x) => twin(x) === r); const pay: DeskChange = { do: 'settleReceipt', id: r.id, purse: true }; return { to: 'settled', what: words(r.to, long && r.lines.map((l) => l.what).join('、'), money(toPay(r))), change: b ? { do: 'each', all: [pay, settle(b, false)] } : pay }; }),
    ...theirs.filter((b) => !twin(b)).map((b): Meant => ({ to: 'settled', what: bookingWords(b, long), change: settle(b, true) })),
  ], who.doubt);
}

const LAST_SUBJECT = new RegExp(`(?:${SUBJECTS})$`, 'i');
/** "语文作业 背诵第3课", "小红明天带跳绳", "数学作业做完了". Where there are two children and nobody says whose, that is the question. */
function schoolSaid(line: string, desk: Desk, today: string): Meant[] | null {
  const kids = [...new Set([...desk.homework, ...desk.schoolBag].flatMap((h) => h.who ?? []))];
  const kid = [...kids].sort((a, b) => b.length - a.length).find((k) => new RegExp(/^[a-z]/i.test(k) ? `^${k}(?:'s)?\\b` : `^${k}`, 'i').test(line));
  const said = kid ? line.slice(kid.length).replace(/^(?:'s)?\s*(?:的|[:：,，])?\s*/, '') : line;
  const over = /^(.{0,12}?)\s*(?:的)?(?:作业|homework)\s*(?:都|已经|全部|is |are )*\s*(?:做完了?|写完了?|完成了?|好了|(?:all )?(?:done|finished))$/i.exec(said);
  if (over) {
    if (over[1] && !new RegExp(`^(?:${SUBJECTS})$`, 'i').test(over[1])) return null;
    const open = desk.homework.filter((h) => !h.done && !h.bring && (!kid || h.who === kid) && (!over[1] || same(h.subject ?? '', over[1])));
    const next = open.map((h) => h.due).filter((d) => d > today).sort()[0] ?? today;
    const now = groups(open.filter((h) => h.due <= next), (h) => h.who ?? '');
    return now.length ? oneOf(now.map((g) => each(g.map((h): Meant => ({ to: 'homeworkDone', what: words(h.who, h.subject, h.text), change: { do: 'tickHomework', id: h.id, done: true } }))))) : null;
  }
  const home = /^(.{0,10}?)\s*(?:作业|homework)\s*[:：]?\s*(.{2,})$/i.exec(said);
  let [who, doubt, read] = [kid, false, [] as Omit<Homework, 'id'>[]];
  if (home && (home[1] || kid)) {
    if (/做完|写完|完成|做了|写了|快[做写好]|一半|还差|[吗呢没忘不?？]|\b(?:not|no|is|are|for)\b|n't/i.test(line)) return [];
    const subject = LAST_SUBJECT.exec(home[1])?.[0] ?? '';
    const before = home[1].slice(0, home[1].length - subject.length).replace(/的$/, '').trim();
    // Before the subject stands a name nobody has heard yet.
    if (before && !subject) return [];
    if (before) [who, doubt] = [before, true];
    read = homeworkIn(subject ? `${subject}：${home[2]}` : home[2], today);
  } else if (desk.homework.length || desk.schoolBag.length) read = homeworkIn(said, today).filter((h) => h.bring);
  if (!read.length) return [];
  const add = (whose: string | undefined): Meant[] => {
    const items = newOnes(desk.homework, read.map((h) => ({ ...(whose ? { who: whose } : {}), ...h })));
    return items.length ? [{ to: items.every((h) => h.bring) ? 'bag' : 'homework', what: items.map((h) => words(whose, h.bring ? thingOf(h.text) : words(h.subject, h.text))).join(' \u00B7 '), change: { do: 'addHomework', items } }] : [];
  };
  return who ? oneOf(add(who), doubt) : oneOf((kids.length > 1 ? kids : kids.length ? [kids[0]] : [undefined]).flatMap(add));
}
function workSaid(line: string, desk: Desk): Meant[] {
  const going = desk.worktime.going;
  if (going) return /^(?:收工|干完了|下班了?|stop work(?:ing)?|done working)$/i.test(line) ? [{ to: 'workEnd', what: words(going.who, going.what), change: { do: 'endWork', keep: true } }] : [];
  const clients = [...new Set(desk.worktime.list.map((w) => w.who))].sort((a, b) => b.length - a.length);
  const m = /^开工(\s*[:：]\s*|\s+|)(.{1,40})$/.exec(line) ?? /^start(?:ing)? work (?:for|on)(\s+)(.{1,40})$/i.exec(line);
  const who = m && clients.find((w) => m[2].toLowerCase().startsWith(w.toLowerCase()));
  // "开工大吉" is no customer.
  if (!m || (!m[1] && !who)) return [];
  const what = who ? m[2].slice(who.length).trim() : '';
  return [{ to: 'workOn', what: m[2], change: { do: 'beginWork', who: who ?? m[2], ...(what ? { what } : {}) } }];
}

/** A line for the books of the end of December (D29, D34): a medicine taken, goods used or come in, a booking, somebody who came for it or has paid, homework, the clock of the
 * work. Where it can be more than one thing they are all told, to choose from (`ask`), and a word that is not understood is never passed over. Null: it is for these books, but
 * not to be made out, and must not end up in another one. */
export function meantBooks(line: string, desk: Desk, today: string, now: Date): Meant[] | null {
  // A question has its own answer; there is nothing in it to write down.
  if (/什么|啥|哪|多少|谁|吗|有没有|是不是|[?？]$|^(?:what|when|who|how|which|did|does|has|have|is|are|any)\b/i.test(line)) return [];
  const [clock, at] = [`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, now.getHours() * 60 + now.getMinutes()];
  const one = (said: string): Meant[] | null => {
    for (const look of [() => pillSaid(said, desk, today, at, clock), () => goodsSaid(said, desk), () => cameSaid(said, desk), () => paidSaid(said, desk)]) { const got = look(); if (!got || got.length) return got; }
    if (/定金|订金|来取|取货|预订|\bdeposit\b/i.test(said)) {
      const b = readBooking(bookingIn(said, now));
      if (b && !/^(?:预?订|定金|deposit)/i.test(b.who)) return [{ to: 'booking', what: words(b.weekly && everyWeek(b.day), b.day.slice(5), b.at, b.who, b.what, b.sum ? money(b.sum) : undefined), change: { do: 'keepBooking', booking: b, purse: true } }];
    }
    const school = schoolSaid(said, desk, today);
    return !school || school.length ? school : workSaid(said, desk);
  };
  const whole = one(line);
  if (whole?.length) return whole;
  // Two things told in one breath: both, or neither.
  const parts = line.split(/[,，;；。]|然后|\s+and\s+/i).map((p) => p.trim()).filter(Boolean);
  if (parts.length > 1 && parts.length <= 6) {
    const all = parts.map(one);
    if (all.every((x) => x?.length === 1 && !x[0].ask)) return [each(all.flatMap((x) => x!))];
    // With a price in it the accounts have it.
    if (all.some((x) => !x || x.length) && !/元|块钱?|[$￥¥£€]/.test(line)) return null;
  }
  return whole;
}
