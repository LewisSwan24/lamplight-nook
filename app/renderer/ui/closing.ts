import { asksOf, bookOf, closeOf, diffOf, guessDays, lastDay, STOPS, tradingDays, WHY_CHARS, type Ask, type Line, type Papers, type StopId } from '../../shared/closing';
import { askWords, dayShort, fineWords, monthName, openOnes } from '../../shared/closingpage';
import type { Desk, DeskChange } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { monthsFrom } from '../../shared/month';
import { IN_KINDS, isIn, OUT_KINDS, PURSE_CHARS, type PurseKind } from '../../shared/purse';
import { dayName } from '../../shared/receiptpage';
import { sumOf } from '../../shared/receipts';
import type { LamplightApi } from '../../shared/types';
import { beyond, hoursOf, inMonth } from '../../shared/worktime';
import { sfx } from '../audio/sound';
import { comesBack, leave, openTool } from './bench';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { money } from './purse';
import { showReceipts } from './receipts';

const C = strings.ui.closing;
const A = C.act;
const P = strings.ui.purse;
type Stop = StopId | 'folder';
/** Where one was, while the app is open: gone to count the stock, one comes back to the same place. */
let was: { month: string; stop: Stop } | null = null;

/** In the first days of a month, for the list of what waits. */
export const closingWaits = (month: string) => fill(C.wait, { month: monthName(month) });

/**
 * A month closed (docs/closing.md): book by book what is missing, each settled on the spot, said to be right or left open; and then one
 * folder. `over`: whoever keeps the counting house goes over to the thing whose book it is. `write`: a slip for the letter that goes with it.
 */
export async function showClosing(api: LamplightApi, today: string, synced: (desk: Desk) => void, over: (thing: string) => void, write: (want: string) => void) {
  let [desk, papers]: [Desk, Papers] = await Promise.all([api.desk(), api.monthPapers()]);
  const before = monthsFrom(today.slice(0, 7), -1);
  // The month just over, unless there is nothing in it or it is closed.
  let month = was?.month ?? (desk.purse.some((l) => l.day.startsWith(before)) && !closeOf(desk, before).closed ? before : today.slice(0, 7));
  let stop: Stop = was?.stop ?? 'shelf';
  let asks: Ask[] = [];
  const said = el('p.hint', { role: 'status' }, C.about);
  const [head, stops, body, foot] = [el('div.peek-turn'), el('div.kind-chips.closing-stops', { role: 'group', 'aria-label': C.title }), el('div.card-scroll'), el('div.actions')];
  const change = async (c: DeskChange, words = '') => {
    const next = await api.changeDesk(c);
    said.textContent = next ? words : C.refused;
    if (next) { desk = next; synced(next); sfx('click'); draw(); }
    return next;
  };
  const say = (keys: string[], as: 'open' | 'fine' | null, why = '') => change({ do: 'closingSay', month, keys, as, why });
  const button = (words: string, go: () => void, main = false) => el(main ? 'button.default' : 'button', { type: 'button', onclick: go }, words);
  const link = (words: string, go: () => void, label = words) => el('button.link', { type: 'button', 'aria-label': label, onclick: go }, words);
  const sumBox = (label: string, value?: number) => el('input.gauge-num', { type: 'number', min: 0.01, step: '0.01', 'aria-label': label, placeholder: label, ...(value ? { value: (value / 100).toFixed(2) } : {}) }) as HTMLInputElement;
  const cents = (b: HTMLInputElement) => Math.round(b.valueAsNumber * 100);
  const dayBox = (day?: string) => el('input', { type: 'date', value: day ?? '', min: `${month}-01`, max: today, 'aria-label': C.on, title: C.on }) as HTMLInputElement;
  const words = (label: string, value = '') => el('input', { type: 'text', maxlength: PURSE_CHARS, 'aria-label': label, placeholder: label, value }) as HTMLInputElement;
  const booked = () => { const tick = el('input', { type: 'checkbox', checked: true }) as HTMLInputElement; return { tick, row: el('label.toggle', {}, tick, strings.ui.bookings.book) }; };

  /** What settles a question, by its kind: boxes to fill in, a button to settle it, and one for "it is right as it is". */
  const settle = (a: Ask): (HTMLElement | null)[] => {
    const fine = button(fineWords(a.kind), () => void say([a.key], 'fine'));
    const last = [lastDay(month), today].sort()[0];
    switch (a.kind) {
      case 'noTakings': { const sum = sumBox(C.takings); return [sum, button(A.book, () => void change({ do: 'keepLine', line: { day: a.day!, sum: cents(sum), kind: 'income', note: C.takings } }), true), fine]; }
      case 'twice': return [button(A.dropOne, () => void change({ do: 'dropLine', id: a.id! })), fine];
      case 'noWords': { const what = words(C.what); return [what, button(A.write, () => { const l = desk.purse.find((x) => x.id === a.id)!; if (!what.value.trim()) return what.focus(); void change({ do: 'keepLine', id: l.id, line: { ...l, note: what.value } }); }, true), fine]; }
      case 'notIn': {
        const is = a.row!.is;
        const [day, sum, what] = [dayBox(is.day), sumBox(P.sum, Number(is.sum) ? Math.round(Number(is.sum) * 100) : undefined), words(C.what, is.what)];
        const kind = el('select', { 'aria-label': P.kind }, ...[...OUT_KINDS, ...IN_KINDS].map((k) => el('option', { value: k, selected: k === is.kind }, P.kinds[k]))) as HTMLSelectElement;
        return [day, sum, kind, what, button(A.book, () => void change({ do: 'keepLine', line: { day: day.value, sum: cents(sum), kind: kind.value as PurseKind, note: what.value, from: a.id } }), true), fine];
      }
      case 'bill': { const [day, b] = [dayBox(a.day), booked()]; return [day, a.sum ? b.row : null, button(A.paid, () => void change({ do: 'paidDue', id: a.id!, purse: b.tick.checked, on: day.value }), true)]; }
      case 'owed': { const [day, b] = [dayBox(last), booked()]; return [day, b.row, button(A.got, () => void change({ do: 'settleReceipt', id: a.id!, purse: b.tick.checked, on: day.value }), true)]; }
      case 'unsaid': {
        const r = desk.receipts.list.find((x) => x.id === a.id)!;
        return [button(A.got, () => void change({ do: 'keepReceipt', id: r.id, receipt: { ...r, paid: sumOf(r) } })), button(A.notYet, () => void change({ do: 'keepReceipt', id: r.id, receipt: { ...r, paid: 0 } }))];
      }
      case 'notBooked': { const day = dayBox(a.day); return [day, button(A.book, () => void change({ do: 'keepLine', line: { day: day.value, sum: a.sum!, kind: 'income', note: [...`${a.who} ${a.what}`].slice(0, PURSE_CHARS).join('') } }), true), fine]; }
      case 'order': { const [day, b] = [dayBox(a.day), booked()]; return [day, a.sum ? b.row : null, button(A.came, () => void change({ do: 'cameBooking', id: a.id!, purse: b.tick.checked, on: day.value }), true)]; }
      case 'noPrice': { const [sum, b] = [sumBox(strings.ui.receipts.sum), booked()]; return [sum, b.row, button(A.write, () => { const o = desk.bookings.find((x) => x.id === a.id)!; if (!(sum.valueAsNumber > 0)) return sum.focus(); void change({ do: 'keepBooking', id: o.id, booking: { ...o, sum: cents(sum), paid: cents(sum) }, purse: b.tick.checked, on: o.came }); }, true), fine]; }
      case 'noRate': { const rate = sumBox(C.rate); return [rate, button(A.write, () => { if (!(rate.valueAsNumber > 0)) return rate.focus(); void change({ do: 'workRate', who: a.who!, rate: cents(rate) }); }, true), fine]; }
      case 'notBilled': return [button(A.make, () => {
        const mine = inMonth(desk.worktime.list, month).filter((w) => w.who === a.who);
        const left = beyond(desk.worktime, a.who!);
        const minutes = mine.reduce((n, w) => n + (left ? left.get(w.id) ?? 0 : w.minutes), 0);
        leave();
        void showReceipts(api, today, synced, { day: last, to: a.who!, lines: [{ what: fill(strings.ui.worktime.billLine, { month: monthName(month) }), n: hoursOf(minutes), unit: strings.ui.worktime.unit, each: desk.worktime.rates[a.who!] }], paid: 0 });
      }, true), fine];
      case 'count': return [fine, link(A.countIt, () => openTool('stock'))];
    }
  };
  const ask = (a: Ask): HTMLElement => {
    const why = el('input', { type: 'text', maxlength: WHY_CHARS, placeholder: C.why, 'aria-label': C.why }) as HTMLInputElement;
    // Why, only once one means to leave it: most of them are settled.
    const open = button(A.leave, () => { if (why.hidden) { why.hidden = false; why.focus(); } else void say([a.key], 'open', why.value); });
    why.hidden = true;
    why.addEventListener('keydown', (e) => { if (e.key === 'Enter') void say([a.key], 'open', why.value); });
    return el('li.closing-ask', { 'data-key': a.key, 'data-kind': a.kind }, el('p', {}, askWords(a)), el('div.plan-form', {}, ...settle(a), why, open));
  };

  const drawBook = (at: StopId) => {
    const m = closeOf(desk, month);
    const here = asks.filter((a) => a.at === at);
    const todo = here.filter((a) => !(a.key in m.open) && !m.fine.includes(a.key));
    const over = here.filter((a) => !todo.includes(a));
    const days = tradingDays(desk, month, today);
    return [
      el('p.closing-says', {}, todo.length ? C.says[at].some : C.says[at].none),
      todo.length ? el('ul.closing-asks', {}, ...todo.map(ask)) : null,
      todo.length > 1 ? link(C.leaveAll, () => void say(todo.map((a) => a.key), 'open')) : null,
      over.length ? el('details', {}, el('summary', {}, fill(C.answered, { n: String(over.length) })), el('ul.booking-list', {}, ...over.map((a) => el('li', {}, el('div', {}, askWords(a), el('div.hint', {}, !(a.key in m.open) ? fineWords(a.kind) : m.open[a.key] ? fill(C.openFor, { why: m.open[a.key] }) : C.openBare)), link(A.again, () => void say([a.key], null), `${A.again} ${askWords(a)}`))))) : null,
      at === 'shelf' ? el('details.closing-days', {}, el('summary', {}, C.trade.title), el('p.hint', {}, C.trade.about), el('div.round-days', {}, ...[1, 2, 3, 4, 5, 6, 7].map((d) => {
        const tick = el('input', { type: 'checkbox', checked: days.includes(d), onchange: () => void change({ do: 'closingDays', days: tick.checked ? [...days, d] : days.filter((x) => x !== d) }) }) as HTMLInputElement;
        return el('label.toggle', {}, tick, C.days[d - 1]);
      })), desk.closing.days ? link(C.trade.guess, () => void change({ do: 'closingDays', days: null })) : guessDays(desk, month, today).length ? el('p.hint', {}, C.trade.guessed) : null) : null,
    ];
  };
  const lineRow = (l: Pick<Line, 'day' | 'note' | 'kind' | 'sum'>) => `${dayShort(l.day)} ${l.note || P.kinds[l.kind]} ${isIn(l.kind) ? '+' : '\u2212'}${money(l.sum)}`;
  const pack = async (b: HTMLButtonElement) => {
    b.disabled = true;
    said.textContent = C.packing;
    const made = await api.handOverMonth(month);
    b.disabled = false;
    if (!made) return void (said.textContent = '');
    if (made === 'trouble') return void (said.textContent = C.trouble);
    await change({ do: 'closeMonth', month }, [fill(C.packed, { name: made.name }), made.missing ? fill(C.missing, { n: String(made.missing) }) : ''].filter(Boolean).join(' '));
    sfx('success');
  };
  const drawFolder = () => {
    const book = bookOf(desk, month, today, papers);
    const m = closeOf(desk, month);
    const open = openOnes({ asks: [...book.asks, ...book.held] }).sort((a, b) => asks.findIndex((x) => x.key === a.key) - asks.findIndex((x) => x.key === b.key));
    const todo = open.filter((a) => a.said === null).length;
    /** `by`: whether it goes when nobody has said so. Ticked again, it is as it was, so that it still follows its kind. */
    const pick = (id: string, on: boolean, by: boolean, label: string) => { const tick = el('input', { type: 'checkbox', checked: on, 'data-id': id, onchange: () => void change({ do: 'closingApart', month, id, goes: !tick.checked ? false : by ? null : true }) }) as HTMLInputElement; return el('label.toggle', {}, tick, label); };
    const mine = desk.purse.filter((l) => l.day.startsWith(month)).sort((a, b) => a.day.localeCompare(b.day));
    const used = [...OUT_KINDS, ...IN_KINDS].filter((k) => mine.some((l) => l.kind === k));
    const home = keptOpen;
    return [
      el('p.closing-says', {}, todo ? C.says.folder.some : C.says.folder.none),
      el('p.purse-sums', {}, book.lines.length ? fill(C.sums, { in: money(book.sums.in), out: money(book.sums.out), left: money(book.sums.left), n: String(book.lines.length) }) : C.noLines),
      used.length ? el('details.closing-home', { open: home.home, ontoggle: (e: Event) => { home.home = (e.target as HTMLDetailsElement).open; } }, el('summary', {}, C.home.title), el('p.hint', {}, C.home.about),
        el('div.round-days', {}, ...used.map((k) => { const tick = el('input', { type: 'checkbox', checked: desk.closing.without.includes(k), onchange: () => void change({ do: 'closingWithout', kinds: tick.checked ? [...desk.closing.without, k] : desk.closing.without.filter((x) => x !== k) }) }) as HTMLInputElement; return el('label.toggle', {}, tick, P.kinds[k]); })),
        book.kept ? el('p.hint', {}, fill(C.home.kept, { n: String(book.kept) })) : null,
        el('details', { open: home.lines, ontoggle: (e: Event) => { e.stopPropagation(); home.lines = (e.target as HTMLDetailsElement).open; } }, el('summary', {}, C.home.lines), el('ul.closing-lines', { 'aria-label': C.home.goes }, ...mine.map((l) => el('li', {}, pick(l.id, book.lines.some((x) => x.id === l.id), !desk.closing.without.includes(l.kind), lineRow(l))))))) : null,
      el('details', { open: book.photos.some((p) => p.mixed) }, el('summary', {}, `${C.photos.title} ${book.photos.filter((p) => p.goes).length || ''}`), ...(book.photos.length ? [el('ul.closing-lines', {}, ...book.photos.map((p) => el('li', {}, pick(`photo:${p.work}`, p.goes, !p.mixed, `${fill(C.photos.one, { lines: p.lines.join(strings.app.listSeparator) })} ${dayShort(p.date)}`), p.mixed ? el('span.hint', {}, ` ${C.photos.mixed}`) : null)))] : [el('p.hint', {}, C.photos.none)])),
      open.length ? el('details.closing-open', { open: home.asks, ontoggle: (e: Event) => { home.asks = (e.target as HTMLDetailsElement).open; } }, el('summary', {}, `${C.file.open} ${open.length}`), el('p.hint', {}, C.home.asks), el('ul.closing-lines', {}, ...open.map((a) => el('li', {}, pick(a.key, book.asks.some((x) => x.key === a.key), !a.own, askWords(a)), a.said && a.said !== 'fine' && a.said.open ? el('span.hint', {}, ` ${a.said.open}`) : null)))) : null,
      m.closed ? null : el('p.hint', {}, C.file.noTax),
    ];
  };
  const drawClosed = () => {
    const m = closeOf(desk, month);
    const had = Object.values(m.had ?? {});
    const d = diffOf(desk, month);
    const same = !d.added.length && !d.changed.length && !d.gone;
    return [
      el('p.closing-says', {}, fill(C.closed, { month: monthName(month), day: dayName(m.closed!) })),
      el('p.purse-sums', {}, fill(C.closedSums, { in: money(had.filter((n) => n > 0).reduce((a, b) => a + b, 0)), out: money(-had.filter((n) => n < 0).reduce((a, b) => a + b, 0)) })),
      el('p', {}, same ? C.same : C.since),
      ...([[C.added, d.added], [C.changed, d.changed]] as const).map(([title, of]) => (of.length ? el('div', {}, el('h4', {}, title), el('ul', {}, ...of.map((l) => el('li', {}, lineRow(l))))) : null)),
      d.gone ? el('p', {}, fill(C.gone, { n: String(d.gone) })) : null,
    ];
  };
  const letter = () => {
    const book = bookOf(desk, month, today, papers);
    const open = openOnes(book);
    write(fill(C.letterWant, { month: monthName(month), in: money(book.sums.in), out: money(book.sums.out), left: money(book.sums.left), n: String(open.length), open: open.slice(0, 12).map(askWords).join(strings.app.listSeparator) || C.letterNone }));
  };

  const draw = () => {
    was = { month, stop };
    asks = asksOf(desk, month, today, papers);
    const m = closeOf(desk, month);
    const left = (at: Stop) => asks.filter((a) => a.at === at && !(a.key in m.open) && !m.fine.includes(a.key)).length;
    const to = (by: number) => { month = monthsFrom(month, by); stop = 'shelf'; said.textContent = ''; draw(); };
    head.replaceChildren(el('button.peek-step', { type: 'button', 'aria-label': C.before, onclick: () => to(-1) }, '\u2190'), el('b', {}, monthName(month)), el('button.peek-step', { type: 'button', 'aria-label': C.after, disabled: month >= today.slice(0, 7), onclick: () => to(1) }, '\u2192'));
    const go = (s: Stop) => { stop = s; said.textContent = ''; if (s !== 'folder') over(s); draw(); (body.querySelector<HTMLElement>('input:not([hidden]), button') ?? foot.querySelector<HTMLElement>('button'))?.focus(); body.scrollTop = 0; };
    stops.hidden = !!m.closed;
    const all: Stop[] = [...STOPS, 'folder'];
    stops.replaceChildren(...all.map((s) => { const n = left(s); return el('button.kind-chip', { type: 'button', 'data-stop': s, 'aria-pressed': String(s === stop), onclick: () => go(s) }, `${C.stops[s]} ${s === 'folder' ? '' : n ? String(n) : '\u2713'}`.trim()); }));
    const shown: (Node | null)[] = m.closed ? drawClosed() : stop === 'folder' ? drawFolder() : drawBook(stop);
    if (!m.closed && lastDay(month) > today) shown.unshift(el('p.hint', {}, C.notOver));
    body.replaceChildren(...shown.filter((x): x is Node => x !== null));
    const make = button(m.closed ? C.packAgain : C.pack, () => void pack(make), !m.closed) as HTMLButtonElement;
    make.disabled = !bookOf(desk, month, today, papers).lines.length;
    foot.replaceChildren(...(m.closed ? [link(C.letter, letter), make, button(C.reopen, () => { stop = 'folder'; void change({ do: 'openMonth', month }, C.reopened); })] : stop === 'folder' ? [make] : [button(C.next, () => go(all[all.indexOf(stop) + 1]), true)]));
  };
  draw();
  const card = el('div.card.paper.plan-card.closing-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.title), head, stops, said, body, foot);
  comesBack(card, () => void showClosing(api, today, synced, over, write));
  replaceOpen(card);
  foot.querySelector<HTMLElement>('button')?.focus();
  if (stop !== 'folder' && !closeOf(desk, month).closed) over(stop);
}
/** Which of the folded parts were open, while the card draws itself anew. */
const keptOpen = { home: false, lines: false, asks: false };
