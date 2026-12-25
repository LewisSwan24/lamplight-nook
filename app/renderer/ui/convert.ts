import { between, convert, daysOn, KINDS, unitsOf, type Kind } from '../../shared/convert';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const C = strings.ui.convert;
const names = C.units as Record<Kind, Record<string, string>>;
const say = (n: number) => new Intl.NumberFormat(locale(), { maximumSignificantDigits: 8 }).format(n);
const long = (day: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
let kind: Kind = 'length';
const picked: Partial<Record<Kind, string>> = {};

/** Units and days (plan-2.1.md K113): a number in one unit is shown in all the others at once; a click copies one. */
export function showConvert(api: LamplightApi, today: string) {
  const box = el('input', { type: 'number', step: 'any', value: '1', 'aria-label': C.amount }) as HTMLInputElement;
  const from = el('select', { 'aria-label': C.from }) as HTMLSelectElement;
  const rows = el('ul.convert-rows');
  const said = el('span.hint', { role: 'status' });
  const draw = () => {
    const n = box.valueAsNumber;
    rows.replaceChildren(...(Number.isFinite(n) ? unitsOf(kind).filter((u) => u !== from.value).map((u) => {
      const v = convert(kind, n, from.value, u);
      return el('li', {}, el('button', { type: 'button', title: C.copy, onclick: async () => { await api.copyText(String(v)); said.textContent = C.copied; } }, el('b', {}, say(v)), ' ', names[kind][u]));
    }) : []));
  };
  const kinds = KINDS.map((k) => el('button.kind-chip', { type: 'button', onclick: () => { kind = k; choose(); } }, C.kinds[k]));
  const choose = () => {
    kinds.forEach((b, i) => b.setAttribute('aria-pressed', String(KINDS[i] === kind)));
    from.replaceChildren(...unitsOf(kind).map((u) => el('option', { value: u }, names[kind][u])));
    from.value = picked[kind] ?? unitsOf(kind)[0];
    said.textContent = '';
    draw();
  };
  box.addEventListener('input', draw);
  from.addEventListener('change', () => { picked[kind] = from.value; draw(); });

  const one = el('input', { type: 'date', value: today, 'aria-label': C.dayOne }) as HTMLInputElement;
  const two = el('input', { type: 'date', value: today, 'aria-label': C.dayTwo }) as HTMLInputElement;
  const apart = el('p', { role: 'status' });
  const start = el('input', { type: 'date', value: today, 'aria-label': C.dayOne }) as HTMLInputElement;
  const add = el('input', { type: 'number', step: 1, value: '100', min: -36500, max: 36500, 'aria-label': C.addDays }) as HTMLInputElement;
  const then = el('p', { role: 'status' });
  const days = () => {
    if (one.value && two.value) { const d = between(one.value, two.value); apart.textContent = fill(C.apart, { n: String(d.days), weeks: say(Math.floor(d.days / 7)), rest: String(d.days % 7), work: String(d.weekdays) }); } else apart.textContent = '';
    const n = add.valueAsNumber;
    then.textContent = start.value && Number.isInteger(n) && Math.abs(n) <= 36500 ? fill(C.then, { day: long(daysOn(start.value, n)) }) : '';
  };
  for (const i of [one, two, start, add]) i.addEventListener('input', days);
  choose();
  days();
  replaceOpen(el('div.card.paper.convert-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.title), el('div.card-scroll', {},
    el('div.kind-chips', { role: 'group', 'aria-label': C.title }, ...kinds), el('div.convert-from', {}, box, from, said), rows,
    el('h4', {}, C.days), el('div.convert-days', {}, one, C.to, two), apart, el('div.convert-days', {}, start, C.plus, add, C.day), then)));
  box.select();
}
