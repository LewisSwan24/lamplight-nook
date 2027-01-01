import { bookingIn, itemsIn, owed, readBooking, stillOpen } from './bookings';
import type { Desk } from './desk';
import { homeworkIn, newOnes, thingOf } from './homework';
import type { Meant } from './oneline';
import { ofDay } from './pills';
import { toPay, unpaid } from './receipts';
import { stockFor } from './stock';

const minutes = (at: string) => Number(at.slice(0, 2)) * 60 + Number(at.slice(3));
const like = (a: string, b: string) => { const [x, y] = [a.trim().toLowerCase(), b.trim().toLowerCase()]; return x === y || (Math.min(x.length, y.length) > 1 && (x.includes(y) || y.includes(x))); };
/** The only one it can be; of two that fit, neither is guessed at. */
const only = <T>(all: readonly T[]): T | null => (all.length === 1 ? all[0] : null);
const cash = (n: number) => (n / 100).toFixed(2);

/** A line for the books of the end of December (D29): a medicine taken, goods used or come in, a booking, somebody who came for it or has paid, homework, the clock of the
 * work. Only for a book that is kept already, or a line that names what it is; money and habits go where they always went. */
export function meantBooks(line: string, desk: Desk, today: string, now: Date): Meant[] {
  // A question has its own answer; there is nothing in it to write down.
  if (/什么|啥|哪|多少|谁|[?？]$|^(?:what|when|who|how|which|did|does|has|is|are)\b/i.test(line)) return [];
  const [clock, at] = [`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, now.getHours() * 60 + now.getMinutes()];
  // "吃了降压药", "妈妈吃过药了": the time nearest to now that is not ticked yet.
  const took = /^(.{1,12}?)?(?:刚刚?|已经)?吃(?:了|过了?|完了?)\s*(.{1,40}?)\s*了?$/.exec(line) ?? /^(?:(.{1,20}?) )?(?:just )?(?:has |have )?(?:took|taken)\s+(?:the |my |her |his |their )?(.{1,40}?)$/i.exec(line);
  if (took && desk.pills.length) {
    const who = (took[1] ?? '').replace(/^(?:我|I)$/i, '').trim();
    const open = ofDay(desk.pills, today).filter((x) => !x.when && (!who || x.pill.who === who));
    const any = /^(?:药|medicine|medicines|tablets?|pills?|meds)$/i.test(took[2]);
    const named = open.filter((x) => any || like(x.pill.name, took[2]));
    const near = Math.min(...named.map((x) => Math.abs(minutes(x.at) - at)));
    const one = only(named.filter((x) => Math.abs(minutes(x.at) - at) === near && (!any || minutes(x.at) <= at + 60)));
    if (one) return [{ to: 'pill', what: [one.pill.who, one.pill.name, one.at].filter(Boolean).join(' '), change: { do: 'takePill', id: one.pill.id, at: one.at, when: clock } }];
  }
  // "用了 3 个包装盒", "曲奇卖了 2 盒", "进货 包装盒 24 个". With a price in it, it is money.
  const moved = /^(.{0,20}?)\s*(用了|用掉了?|卖了|卖掉了?|卖出了?|进了|进货|到货|补了|补货)\s*[:：]?\s*(.{1,40})$/.exec(line) ?? /^()(used|sold|restocked|got in)\s+(.{1,40})$/i.exec(line);
  if (moved && desk.stock.length && !/元|块钱?|[$￥¥£€]|\d\.\d\d\b/.test(line)) {
    const it = only(itemsIn(moved[1] && /^\d/.test(moved[3]) ? `${moved[1]} ${moved[3]}` : moved[3].replace(/^(\d+(?:\.\d+)?)\s*([个盒包袋瓶箱件条卷张支把罐])\s*(.+)$/, '$3 $1 $2')));
    const s = it && /\d|[一二两三四五六七八九十]/.test(line) ? stockFor(desk.stock, it) : undefined;
    const by = it ? (/进|到货|补|restocked|got in/i.test(moved[2]) ? it.n : -it.n) : 0;
    if (s && by && s.n + by >= 0) return [{ to: 'stock', what: `${s.name} ${by > 0 ? '+' : '\u2212'}${Math.abs(by)}${s.unit && ` ${s.unit}`}`, change: { do: 'moveStock', id: s.id, by } }];
  }
  const came = /^(.{1,20}?)(?:已经|刚刚?)?(?:来)?取(?:走|货)?了$/.exec(line) ?? /^(.{1,30}?) (?:has )?(?:just )?(?:picked up|collected)(?: .{1,30})?$/i.exec(line);
  const hers = came && stillOpen(desk.bookings).find((b) => like(b.who, came[1]));
  if (hers) return [{ to: 'came', what: [hers.who, hers.what, owed(hers) ? cash(owed(hers)!) : ''].filter(Boolean).join(' '), change: { do: 'cameBooking', id: hers.id, purse: true, stock: true } }];
  const paid = /^(.{1,20}?)(?:已经|刚刚?)?(?:都)?付清了$/.exec(line) ?? /^(.{1,30}?) (?:has )?paid in full$/i.exec(line);
  const bill = paid && only(unpaid(desk.receipts.list).filter((r) => like(r.to, paid[1])));
  if (bill) return [{ to: 'settled', what: `${bill.to} ${cash(toPay(bill))}`, change: { do: 'settleReceipt', id: bill.id } }];
  if (/定金|订金|来取|取货|预订|\bdeposit\b/i.test(line)) {
    const b = readBooking(bookingIn(line, now));
    if (b && !/^(?:预?订|定金|deposit)/i.test(b.who)) return [{ to: 'booking', what: [b.day.slice(5), b.at, b.who, b.what, b.sum ? cash(b.sum) : ''].filter(Boolean).join(' '), change: { do: 'keepBooking', booking: b, purse: true } }];
  }
  // "语文作业 背诵第3课" says so itself; "明天带跳绳" only where homework is written down.
  const home = /^(.{1,6}?)\s*(?:作业|homework)\s*[:：]?\s*(.{2,})$/i.exec(line);
  const read = home && !/[吗呢没?？]/.test(line) ? homeworkIn(`${home[1]}：${home[2]}`, today) : desk.homework.length || desk.schoolBag.length ? homeworkIn(line, today).filter((h) => h.bring) : [];
  const items = newOnes(desk.homework, read);
  if (items.length) return [{ to: items.every((h) => h.bring) ? 'bag' : 'homework', what: items.map((h) => (h.bring ? thingOf(h.text) : [h.subject, h.text].filter(Boolean).join(' '))).join(' \u00B7 '), change: { do: 'addHomework', items } }];
  const going = desk.worktime.going;
  if (going && /^(?:收工|干完了|下班了?|stop work(?:ing)?|done working)$/i.test(line)) return [{ to: 'workEnd', what: [going.who, going.what].filter(Boolean).join(' '), change: { do: 'endWork', keep: true } }];
  const begin = /^(?:开工|start(?:ing)? work (?:for|on))\s*[:：]?\s*(.{1,40})$/i.exec(line);
  if (begin && !going) {
    const who = [...new Set(desk.worktime.list.map((w) => w.who))].sort((a, b) => b.length - a.length).find((w) => begin[1].toLowerCase().startsWith(w.toLowerCase()));
    const what = who ? begin[1].slice(who.length).trim() : '';
    return [{ to: 'workOn', what: begin[1], change: { do: 'beginWork', who: who ?? begin[1], ...(what ? { what } : {}) } }];
  }
  return [];
}
