import type { Desk, DeskChange } from '../../shared/desk';
import { daysTo, DUE_BEFORE, DUE_CHARS, DUE_EVERY, dueSoon, inAll, readDue, type Due, type DueEvery } from '../../shared/dues';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { takeLines } from './eachline';
import { closeButton, replaceOpen } from './panels';
import { money } from './purse';

const D = strings.ui.dues;
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const leftWords = (day: string, today: string) => { const n = daysTo(day, today); return n < 0 ? fill(D.late, { n: String(-n) }) : n === 0 ? D.today : fill(D.left, { n: String(n) }); };
export const billWords = (all: readonly Due[], today: string): string | null => { const soon = dueSoon(all, today); return soon.length ? fill(soon.length > 1 ? D.waitMore : D.wait, { text: soon[0].text, left: leftWords(soon[0].day, today), n: String(soon.length) }) : null; };

/** What has to be paid again and again, and what runs out (plan-2.1.md K374). */
export async function showDues(api: LamplightApi, today: string, synced: (desk: Desk) => void) {
  let all = (await api.desk()).bills;
  let editing: Due | null = null;
  let kind: 'pay' | 'ends' = 'pay';
  const said = el('p.hint', { role: 'status' }, D.about);
  const lists = el('div');
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); if (desk) { synced(desk); all = desk.bills; draw(); } return desk; };
  const row = (d: Due) => el(daysTo(d.day, today) <= d.before ? 'li.late' : 'li', {}, el('div', {}, el('b', {}, d.text), d.sum ? ` ${money(d.sum)}` : '', el('div.hint', {}, [dayName(d.day), leftWords(d.day, today), d.every ? D.everys[d.every] : d.sum ? D.once : ''].filter(Boolean).join(' \u00B7 '))),
    d.every || d.sum ? el('button', { type: 'button', onclick: async () => {
      const desk = await change({ do: 'paidDue', id: d.id, purse: !!d.sum && book.checked });
      if (desk) { sfx('success'); const next = desk.bills.find((x) => x.id === d.id); said.textContent = next ? fill(d.sum && book.checked ? D.paidBooked : D.paid, { text: d.text, day: dayName(next.day) }) : fill(book.checked ? D.paidOnceBooked : D.paidOnce, { text: d.text }); }
    } }, D.pay) : null,
    el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.editOne, { name: d.text }), onclick: () => edit(d) }, strings.ui.things.edit),
    el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: d.text }), onclick: () => void change({ do: 'dropDue', id: d.id }) }, strings.ui.things.drop));
  const draw = () => {
    const by = [...all].sort((a, b) => a.day.localeCompare(b.day));
    const [pays, ends] = [by.filter((d) => d.every || d.sum), by.filter((d) => !d.every && !d.sum)];
    const sums = inAll(all);
    lists.replaceChildren(...(all.length ? [pays.length ? el('section', {}, el('h4', {}, D.kinds.pay), sums.year ? el('p.hint', {}, fill(D.sums, { month: money(sums.month), year: money(sums.year) })) : null, el('ul.dues-list', {}, ...pays.map(row))) : null, ends.length ? el('section', {}, el('h4', {}, D.kinds.ends), el('ul.dues-list', {}, ...ends.map(row))) : null].filter((x) => x !== null) : [el('p.hint', {}, D.none)]));
  };
  const book = el('input', { type: 'checkbox', checked: true }) as HTMLInputElement;
  const text = el('input', { type: 'text', maxlength: DUE_CHARS, required: true, 'aria-label': D.what }) as HTMLInputElement;
  const day = el('input', { type: 'date', required: true, 'aria-label': D.day }) as HTMLInputElement;
  const every = el('select', { 'aria-label': D.every }, ...DUE_EVERY.map((e) => el('option', { value: e, selected: e === 'month' }, D.everys[e])), el('option', { value: 'once' }, D.once)) as HTMLSelectElement;
  const sum = el('input', { type: 'number', min: 0, step: '0.01', placeholder: D.sum, 'aria-label': D.sum }) as HTMLInputElement;
  const before = el('select', { 'aria-label': D.before }, ...DUE_BEFORE.map((b) => el('option', { value: b }, b ? fill(D.beforeN, { n: String(b) }) : D.before0))) as HTMLSelectElement;
  const add = el('button.default', { type: 'submit' });
  every.addEventListener('change', () => set());
  const kinds = (['pay', 'ends'] as const).map((k) => el('button.kind-chip', { type: 'button', onclick: () => { kind = k; set(); before.value = k === 'pay' ? '3' : '30'; } }, D.kinds[k]));
  const set = () => {
    kinds.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === (kind === 'pay'))));
    every.hidden = sum.hidden = kind === 'ends';
    // Paid just once it goes by its sum: without one it would be a thing that runs out.
    sum.required = kind === 'pay' && every.value === 'once';
    text.placeholder = D.hints[kind];
    add.textContent = editing ? strings.ui.things.keep : strings.ui.things.add;
  };
  const edit = (d: Due) => { editing = d; kind = d.every || d.sum ? 'pay' : 'ends'; text.value = d.text; day.value = d.day; every.value = d.every ?? (d.sum ? 'once' : 'month'); sum.value = d.sum ? String(d.sum / 100) : ''; before.value = String(d.before); set(); text.focus(); };
  const form = el('form.plan-form', {}, text, day, every, sum, before, add);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const due = readDue({ text: text.value, day: day.value, before: Number(before.value), ...(kind === 'pay' ? { ...(every.value === 'once' ? {} : { every: every.value as DueEvery }), ...(editing?.on && editing.day === day.value ? { on: editing.on } : {}), sum: Math.round(sum.valueAsNumber * 100) } : {}) });
    if (!due || !await change({ do: 'keepDue', due, ...(editing ? { id: editing.id } : {}) })) return void (said.textContent = D.full);
    editing = null;
    text.value = sum.value = '';
    set();
    text.focus();
  });
  draw();
  set();
  before.value = '3';
  replaceOpen(el('div.card.paper.plan-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, D.title), said, el('div.card-scroll', {}, lists, el('div.kind-chips', { role: 'group', 'aria-label': D.title }, ...kinds), form, takeLines(api, text, 'dues', today, change), el('label.toggle', {}, book, D.book))));
  (all.length ? kinds[0] : text).focus();
}
export type { Due };
