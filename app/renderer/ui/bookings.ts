import { BOOK_NOTE_CHARS, bookingIn, everyWeek, hadBefore, monthOf, nextWeek, owed, readBooking, stillOpen, toMake, WHAT_CHARS, WHO_CHARS, type Booking } from '../../shared/bookings';
import { notListed } from '../../shared/buying';
import type { Desk, DeskChange } from '../../shared/desk';
import { daysTo } from '../../shared/dues';
import { dateFormat, fill, strings } from '../../shared/i18n';
import { fromBooking } from '../../shared/receipts';
import { shortFor } from '../../shared/stock';
import { tellBooking } from '../../shared/tell';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { takeLines } from './eachline';
import { closeButton, replaceOpen } from './panels';
import { money } from './purse';
import { showReceipts } from './receipts';

const B = strings.ui.bookings;
const dayName = (day: string) => dateFormat({ weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const when = (day: string, today: string) => { const n = daysTo(day, today); return n < 0 ? fill(B.late, { day: dayName(day), n: String(-n) }) : n === 0 ? fill(B.today, { day: dayName(day) }) : n === 1 ? fill(B.tomorrow, { day: dayName(day) }) : dayName(day); };
const items = (list: readonly Booking[]) => toMake(list).map((i) => fill(i.unit ? B.item : B.itemBare, { name: i.name, n: String(i.n), unit: i.unit })).join(strings.app.listSeparator);
/** For the list of what waits: those who come today or tomorrow, and those who should have come. */
export function bookingWords(all: readonly Booking[], today: string): string | null {
  const soon = stillOpen(all).filter((b) => daysTo(b.day, today) <= 1);
  return soon.length ? fill(soon.length > 1 ? B.waitMore : B.wait, { who: soon[0].who, what: soon[0].what, when: [when(soon[0].day, today), soon[0].at].filter(Boolean).join(' '), n: String(soon.length) }) : null;
}

/** Who has ordered what, when they come for it, and what they still owe (D1). */
export async function showBookings(api: LamplightApi, today: string, synced: (desk: Desk) => void) {
  let { bookings: all, stock, buying } = await api.desk();
  let editing: Booking | null = null;
  const said = el('p.hint', { role: 'status' }, B.about);
  const lists = el('div');
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); if (desk) { synced(desk); ({ bookings: all, stock, buying } = desk); draw(); } return desk; };
  const pay = (b: Booking) => { const left = owed(b); return left === null ? (b.paid ? fill(B.paidOnly, { sum: money(b.paid) }) : '') : left ? fill(b.paid ? B.owes : B.owesAll, { sum: money(left), paid: money(b.paid ?? 0) }) : B.settled; };
  const line = (b: Booking) => [b.at, b.who, b.what, pay(b), b.note].filter(Boolean).join('  ');
  /** The same once more, with only the day left to say. */
  const again = (b: Booking) => { put({ who: b.who, what: b.what, sum: b.sum, note: b.note, day: day.value, at: at.value }); known(); said.textContent = B.againSaid; day.focus(); };
  const row = (b: Booking) => el('li', { 'data-id': b.id }, el('div', {}, b.at ? el('span.booking-at', {}, b.at) : null, el('b', {}, b.who), ` ${b.what}`, el('div.hint', {}, [b.weekly ? everyWeek(b.day) : '', pay(b), b.note].filter(Boolean).join(' \u00B7 '))),
    el('div.booking-do', {}, b.came ? null : el('button', { type: 'button', 'aria-label': fill(B.cameOne, { who: b.who }), onclick: async () => {
      const left = owed(b);
      if (await change({ do: 'cameBooking', id: b.id, purse: book.checked, stock: off.checked })) { sfx('success'); said.textContent = fill(left ? (book.checked ? B.gaveBooked : B.gaveOwed) : B.gave, { who: b.who, sum: money(left ?? 0) }) + (b.weekly ? ` ${fill(B.next, { day: dayName(nextWeek(b.day, today)) })}` : ''); }
    } }, B.take),
    b.weekly && !b.came ? el('button.link', { type: 'button', 'aria-label': fill(B.skipOne, { who: b.who }), onclick: async () => { if (await change({ do: 'skipBooking', id: b.id })) said.textContent = fill(B.skipped, { who: b.who, day: dayName(nextWeek(b.day, today)) }); } }, B.skip) : null,
    b.came ? null : el('button.link', { type: 'button', 'aria-label': fill(strings.ui.tell.toOne, { who: b.who }), onclick: async () => { const words = tellBooking(b, today); await api.copyText(words); said.textContent = fill(strings.ui.tell.copied, { words }); } }, strings.ui.tell.to),
    b.sum ? el('button.link', { type: 'button', 'aria-label': fill(strings.ui.receipts.fromBookingOne, { who: b.who }), onclick: () => { const r = fromBooking(b, today); if (r) void showReceipts(api, today, synced, r); } }, strings.ui.receipts.fromBooking) : null,
    b.came ? el('button.link', { type: 'button', 'aria-label': fill(B.againOne, { who: b.who }), onclick: () => { editing = null; quick.value = ''; add.textContent = strings.ui.things.add; put({}); again(b); } }, B.again) : null,
    b.came ? null : el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.editOne, { name: b.who }), onclick: () => edit(b) }, strings.ui.things.edit),
    el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: b.who }), onclick: () => void change({ do: 'dropBooking', id: b.id }) }, strings.ui.things.drop)));
  const draw = () => {
    const open = stillOpen(all);
    const days = [...new Set(open.map((b) => b.day))].map((day) => ({ day, list: open.filter((b) => b.day === day) }));
    const over = all.filter((b) => b.came).sort((a, b) => b.came!.localeCompare(a.came!));
    const due = open.reduce((n, b) => n + (owed(b) ?? 0), 0);
    const short = shortFor(stock, open);
    const get = notListed(buying, short.map((s) => `${s.name} ${s.short} ${s.unit}`.trim()));
    offRow.hidden = !stock.length;
    names.replaceChildren(...[...new Set([...all].reverse().map((b) => b.who))].slice(0, 100).map((n) => el('option', { value: n })));
    lists.replaceChildren(...(open.length ? [short.length ? el('p.booking-short', {}, fill(B.short, { list: short.map((s) => fill(B.shortOne, { name: s.name, n: String(s.short), unit: s.unit }).trim()).join(strings.app.listSeparator) }), ' ', get.length ? el('button.link', { type: 'button', onclick: async () => { said.textContent = await change({ do: 'addBuy', texts: get }) ? fill(strings.ui.buying.put, { n: String(get.length) }) : strings.ui.buying.full; } }, B.get) : null) : null, due ? el('p.hint', {}, fill(B.allOwed, { n: String(open.length), sum: money(due) })) : null, ...days.map(({ day, list }) => el('section', {},
      el(daysTo(day, today) < 0 ? 'h4.booking-day.late' : 'h4.booking-day', {}, when(day, today), el('button.link', { type: 'button', 'aria-label': fill(B.copyDay, { day: dayName(day) }), onclick: async () => {
        await api.copyText([dayName(day), fill(B.ready, { list: items(list) }), '', ...list.map(line)].join('\n'));
        said.textContent = fill(B.copied, { day: dayName(day) });
      } }, B.copy)),
      list.length > 1 ? el('p.booking-ready', {}, fill(B.ready, { list: items(list) })) : null,
      el('ul.booking-list', {}, ...list.map(row))))] : [el('p.hint', {}, B.none)]).filter((x) => x !== null),
    ...(over.length ? [el('details.booking-over', {}, el('summary', {}, fill(B.over, { n: String(over.length) })), ...[...new Set(over.map((b) => b.came!.slice(0, 7)))].slice(0, 2).map((month) => { const s = monthOf(over, month)!; return el('p.hint.booking-month', {}, fill(s.sum ? B.month : B.monthBare, { month: dateFormat({ year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`)), n: String(s.n), sum: money(s.sum), most: s.most.map((i) => fill(i.unit ? B.item : B.itemBare, { name: i.name, n: String(i.n), unit: i.unit })).join(strings.app.listSeparator) })); }), el('ul.booking-list', {}, ...over.slice(0, 60).map((b) => { const r = row(b); r.querySelector('div')!.append(el('div.hint', {}, fill(B.cameOn, { day: dayName(b.came!) }))); return r; })))] : []));
  };
  const book = el('input', { type: 'checkbox', checked: true }) as HTMLInputElement;
  const off = el('input', { type: 'checkbox', checked: true }) as HTMLInputElement;
  const offRow = el('label.toggle', {}, off, B.off);
  const box = (type: string, label: string, more: Record<string, unknown> = {}) => el('input', { type, 'aria-label': label, placeholder: label, ...more }) as HTMLInputElement;
  const quick = box('text', B.quick, { maxlength: 200, placeholder: B.quickHint });
  const names = el('datalist', { id: 'booking-names' });
  const who = box('text', B.who, { maxlength: WHO_CHARS, required: true, list: 'booking-names' });
  const past = el('p.hint.booking-past', { hidden: true });
  const known = () => {
    const had = what.value.trim() ? null : hadBefore(all, who.value, editing?.id);
    past.hidden = !had;
    past.replaceChildren(...(had ? [fill(B.before, { who: had.last.who, n: String(had.times), day: dayName(had.last.day), what: had.last.what }), ' ', el('button.link', { type: 'button', onclick: () => again(had.last) }, B.again)] : []));
  };
  const what = box('text', B.what, { maxlength: WHAT_CHARS, required: true });
  const day = box('date', B.day, { required: true, title: B.day });
  const at = box('time', B.at, { title: B.at });
  const sum = box('number', B.sum, { min: 0, step: '0.01' });
  const paid = box('number', B.paid, { min: 0, step: '0.01' });
  const note = box('text', B.note, { maxlength: BOOK_NOTE_CHARS });
  const weekly = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const add = el('button.default', { type: 'submit' }, strings.ui.things.add);
  const put = (b: Partial<Booking>) => {
    who.value = b.who ?? ''; what.value = b.what ?? ''; day.value = b.day ?? ''; at.value = b.at ?? '';
    sum.value = b.sum ? String(b.sum / 100) : ''; paid.value = b.paid ? String(b.paid / 100) : ''; note.value = b.note ?? ''; weekly.checked = !!b.weekly;
  };
  // Said in one line, it falls into its places below as it is written; what is not right is put right there.
  quick.addEventListener('input', () => { put({ ...(editing ?? {}), ...bookingIn(quick.value, new Date()) }); known(); });
  for (const b of [who, what]) b.addEventListener('input', known);
  const edit = (b: Booking) => { editing = b; quick.value = ''; put(b); add.textContent = strings.ui.things.keep; who.focus(); };
  const form = el('form.plan-form.booking-form', {}, quick, who, what, el('label.booking-when', {}, B.day, day, at), sum, paid, note, add, el('label.toggle.booking-weekly', {}, weekly, B.weekly));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const booking = readBooking({ who: who.value, what: what.value, day: day.value, at: at.value, sum: Math.round(sum.valueAsNumber * 100), paid: Math.round(paid.valueAsNumber * 100), note: note.value, weekly: weekly.checked });
    if (!booking || !await change({ do: 'keepBooking', booking, purse: book.checked, ...(editing ? { id: editing.id } : {}) })) return void (said.textContent = B.full);
    said.textContent = fill(B.kept, { who: booking.who, when: [when(booking.day, today), booking.at].filter(Boolean).join(' ') });
    editing = null;
    put({});
    known();
    quick.value = '';
    add.textContent = strings.ui.things.add;
    quick.focus();
  });
  draw();
  replaceOpen(el('div.card.paper.plan-card.booking-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, B.title), said, el('div.card-scroll', {}, names, form, past, takeLines(api, quick, 'bookings', today, change), el('label.toggle', {}, book, B.book), offRow, lists)));
  quick.focus();
}
