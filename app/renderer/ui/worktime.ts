import type { Desk, DeskChange } from '../../shared/desk';
import { dateFormat, fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { workIn } from '../../shared/workin';
import { byWho, hoursOf, inMonth, paidFor, paidLow, WORK_WHAT, WORK_WHO, workCsv, type Work, type Worktime } from '../../shared/worktime';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { money } from './purse';
import { showReceipts } from './receipts';

const W = strings.ui.worktime;
const long = (minutes: number) => { const [h, m] = [Math.floor(minutes / 60), minutes % 60]; return h && m ? fill(W.hm, { h: String(h), m: String(m) }) : h ? fill(W.h, { h: String(h) }) : fill(W.m, { m: String(m) }); };
const sofar = (from: number) => long(Math.max(0, Math.round((Date.now() - from) / 60_000)));
const dayName = (day: string) => dateFormat({ weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const monthName = (month: string) => dateFormat({ year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));
const step = (month: string, by: number) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7); };
/** For the list of what waits: a clock still running. */
export const workGoing = (t: Worktime): string | null => (t.going ? fill(W.wait, { who: t.going.who, long: sofar(t.going.from) }) : null);

const hours = (minutes: number) => fill(W.hours, { n: String(hoursOf(minutes)) });
/** And for those whose hours, paid for beforehand, run out (D38). */
export const workPaidLow = (t: Worktime, today: string): string | null => { const p = paidLow(t, today); return p && (p.left > 0 ? fill(W.paidLow, { who: p.who, left: long(p.left) }) : p.left ? fill(W.paidOver, { who: p.who, over: long(-p.left) }) : fill(W.paidOut, { who: p.who })); };

/** Hours worked for others, by the clock or written down after, and what a month of them comes to (D9). */
export async function showWorktime(api: LamplightApi, today: string, synced: (desk: Desk) => void) {
  let t = (await api.desk()).worktime;
  let month = today.slice(0, 7);
  const said = el('p.hint', { role: 'status' }, W.about);
  const [top, body] = [el('div.work-clock'), el('div')];
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); if (desk) { synced(desk); t = desk.worktime; draw(); } return desk; };
  const names = el('datalist', { id: 'work-names' });
  const who = el('input', { type: 'text', maxlength: WORK_WHO, required: true, placeholder: W.who, 'aria-label': W.who, list: 'work-names' }) as HTMLInputElement;
  const what = el('input', { type: 'text', maxlength: WORK_WHAT, placeholder: W.what, 'aria-label': W.what }) as HTMLInputElement;
  const start = el('form.plan-form', {}, who, what, el('button.default', { type: 'submit' }, W.begin));
  start.addEventListener('submit', async (e) => { e.preventDefault(); if (await change({ do: 'beginWork', who: who.value, what: what.value })) { sfx('click'); who.value = what.value = ''; top.querySelector('button')?.focus(); } });
  const line = el('input', { type: 'text', maxlength: 160, placeholder: W.lineHint, 'aria-label': W.line }) as HTMLInputElement;
  const read = el('span.hint', { role: 'status' });
  line.addEventListener('input', () => { const w = workIn(line.value, today); read.textContent = !line.value.trim() ? '' : w ? [dayName(w.day), w.who, w.what, long(w.minutes)].filter(Boolean).join(' \u00B7 ') : W.unread; });
  const after = el('form.plan-form', {}, line, el('button', { type: 'submit' }, strings.ui.things.add), read);
  after.addEventListener('submit', async (e) => {
    e.preventDefault();
    const work = workIn(line.value, today);
    if (!work) return void (read.textContent = W.unread);
    month = work.day.slice(0, 7);
    if (await change({ do: 'addWork', work })) { sfx('click'); line.value = read.textContent = ''; line.focus(); }
  });
  // Hours paid for beforehand (D38): what is worked comes off by itself.
  const payer = el('input', { type: 'text', maxlength: WORK_WHO, required: true, placeholder: W.paidWho, 'aria-label': W.paidWho, list: 'work-names' }) as HTMLInputElement;
  const many = el('input.gauge-num', { type: 'number', min: 0.25, max: 1000, step: 'any', required: true, placeholder: W.paidMany, 'aria-label': W.paidMany }) as HTMLInputElement;
  const pay = el('form.plan-form', {}, payer, many, el('button', { type: 'submit' }, strings.ui.things.add));
  pay.addEventListener('submit', async (e) => { e.preventDefault(); const who = payer.value.trim(); if (await change({ do: 'payHours', who, minutes: Math.round(many.valueAsNumber * 60) })) { sfx('click'); payer.value = many.value = ''; said.textContent = fill(W.paidKept, { who }); payer.focus(); } });
  const payers = el('ul.booking-list');
  const ahead = el('details.work-paid', {}, el('summary', {}, W.paidHead), el('p.hint', {}, W.paidAbout), payers, pay) as HTMLDetailsElement;
  ahead.open = !!t.paid;
  const drawPaid = () => payers.replaceChildren(...paidFor(t).map((p) => {
    const line = fill(!p.used ? W.paidNew : !p.left ? W.paidDone : p.left < 0 ? W.paidMore : W.paidLine, { paid: long(p.paid), used: long(p.used), left: long(Math.abs(p.left)) });
    const from = t.paid![p.who].map((x) => x.day).sort()[0];
    return el('li', {}, el('div', {}, el('b', {}, p.who), ` ${line}`),
      el('button.link', { type: 'button', 'aria-label': fill(W.paidCopyOne, { who: p.who }), onclick: async () => { await api.copyText([`${p.who}\uFF1A${line}`, '', ...t.list.filter((w) => w.who === p.who && w.day >= from).sort((a, b) => a.day.localeCompare(b.day)).map((w) => [dayName(w.day), w.what, long(w.minutes)].filter(Boolean).join('  '))].join('\n')); said.textContent = fill(W.paidCopied, { who: p.who }); } }, W.paidCopy),
      el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: p.who }), onclick: () => void change({ do: 'payHours', who: p.who, minutes: null }) }, strings.ui.things.drop));
  }));
  const draw = () => {
    const g = t.going;
    drawPaid();
    start.hidden = !!g;
    names.replaceChildren(...[...new Set([...t.list].reverse().map((w) => w.who))].slice(0, 30).map((n) => el('option', { value: n })));
    top.replaceChildren(...(g ? [el('b', {}, [g.who, g.what].filter(Boolean).join(' ')), ' ', el('span.work-long', { 'data-from': String(g.from) }, sofar(g.from)), ' ',
      el('button.default', { type: 'button', onclick: async () => { month = today.slice(0, 7); if (await change({ do: 'endWork', keep: true })) { sfx('success'); said.textContent = W.kept; } } }, W.end),
      el('button.link', { type: 'button', onclick: () => void change({ do: 'endWork', keep: false }) }, W.forget)] : []));
    const list = inMonth(t.list, month);
    const all = byWho(list, t.rates, t);
    const row = (w: Work) => el('li', {}, el('div', {}, el('span.hint', {}, `${dayName(w.day)} `), el('b', {}, w.who), w.what ? ` ${w.what}` : ''), el('span', {}, long(w.minutes)), el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: `${dayName(w.day)} ${w.who}` }), onclick: () => void change({ do: 'dropWork', id: w.id }) }, strings.ui.things.drop));
    body.replaceChildren(el('div.work-month', {}, el('button.link', { type: 'button', 'aria-label': W.before, onclick: () => { month = step(month, -1); draw(); } }, '\u2039'), el('h4', {}, monthName(month)), el('button.link', { type: 'button', 'aria-label': W.after, disabled: month >= today.slice(0, 7), onclick: () => { month = step(month, 1); draw(); } }, '\u203A')),
      ...(list.length ? [el('ul.booking-list', {}, ...all.map((a) => {
        const rate = el('input.gauge-num', { type: 'number', min: 0, step: 'any', value: t.rates[a.who] ? t.rates[a.who] / 100 : '', placeholder: W.rate, 'aria-label': fill(W.rateOf, { who: a.who }), onchange: () => void change({ do: 'workRate', who: a.who, rate: rate.value && rate.valueAsNumber > 0 ? Math.round(rate.valueAsNumber * 100) : null }) }) as HTMLInputElement;
        return el('li', {}, el('div', {}, el('b', {}, a.who), ` ${hours(a.minutes)}`, a.bill === 0 ? el('span.hint', {}, ` ${W.paidOff}`) : [a.bill === undefined ? '' : ` ${fill(W.paidRest, { n: long(a.bill) })}`, a.sum === null ? '' : ` = ${money(a.sum)}`].join('')), rate,
          a.sum === null || a.bill === 0 ? null : el('button.link', { type: 'button', 'aria-label': fill(strings.ui.receipts.fromBookingOne, { who: a.who }), onclick: () => void showReceipts(api, today, synced, { day: today, to: a.who, lines: [{ what: fill(W.billLine, { month: monthName(month) }), n: hoursOf(a.bill ?? a.minutes), unit: W.unit, each: t.rates[a.who] }], paid: 0 }) }, strings.ui.receipts.fromBooking));
      })), el('h4', {}, W.each), el('ul.booking-list', {}, ...[...list].reverse().map(row)),
      el('div.actions', {}, el('button', { type: 'button', onclick: async () => { await api.copyText([monthName(month), ...all.map((a) => `${a.who}  ${fill(W.hours, { n: String(hoursOf(a.minutes)) })}${a.bill === 0 ? `  ${W.paidOff}` : a.sum === null ? '' : `  ${money(a.sum)}`}`), '', ...list.map((w) => [w.day, w.who, w.what, long(w.minutes)].filter(Boolean).join('  '))].join('\n')); said.textContent = W.copied; } }, W.copy),
        el('button', { type: 'button', onclick: async () => { if (await api.saveText('\uFEFF' + workCsv(list, [W.day, W.who, W.what, W.unit]), `${W.title} ${month}`, 'csv')) said.textContent = strings.ui.picture.saved; } }, strings.ui.survey.csv))] : [el('p.hint', {}, W.none)]));
  };
  draw();
  const card = el('div.card.paper.plan-card.hours-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, W.title), said, el('div.card-scroll', {}, top, start, names, after, ahead, body));
  replaceOpen(card);
  (t.going ? top.querySelector<HTMLElement>('button')! : who).focus();
  const tick = setInterval(() => { if (!card.isConnected) return clearInterval(tick); const now = top.querySelector<HTMLElement>('.work-long'); if (now) now.textContent = sofar(Number(now.dataset.from)); }, 15_000);
}
