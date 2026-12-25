import { dayName as lunarDayName, lunarOf, monthName } from '../../shared/lunar';
import { COUNT_CHARS, counted, type Counted } from '../../shared/counts';
import type { Desk, DeskChange } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { takeLines } from './eachline';
import { fixLink } from './fix';
import { closeButton, replaceOpen } from './panels';

const C = strings.ui.counts;
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
export const leftWords = (c: Pick<Counted, 'left'>) => (c.left === 0 ? C.today : c.left === 1 ? C.tomorrow : fill(c.left > 0 ? C.left : C.over, { n: String(Math.abs(c.left)) }));

/** A day as the lunar calendar has it (plan-2.1.md K382). */
export const lunarWords = (day: string): string => { const l = lunarOf(day); return locale() === 'zh-CN' ? fill(C.lunarDay, { day: monthName(l) + lunarDayName(l.day) }) : fill(C.lunarDay, { m: String(l.month), d: String(l.day) }); };
/** The days counted down to (plan-2.1.md K60): the nearest large at the top, a new one written at the foot. */
export async function showCounts(api: LamplightApi, today: string, changed: (desk: Desk) => void) {
  const said = el('p.hint', { role: 'status' });
  const list = el('ul.counts');
  const change = async (c: DeskChange) => {
    const desk = await api.changeDesk(c);
    if (!desk) return void (said.textContent = C.full);
    said.textContent = '';
    changed(desk);
    draw(desk);
    return desk;
  };
  const draw = (desk: Desk) => {
    const all = counted(desk.counts, today);
    list.replaceChildren(...(all.length ? all.map((c, i) => el(`li.count${i === 0 && c.left >= 0 ? '.nearest' : ''}${c.left < 0 ? '.over' : ''}`, {},
      el('b.count-left', {}, leftWords(c)), el('div', {}, el('span', {}, c.name), el('span.hint', {}, dayName(c.next) + (c.lunar ? ` \u00B7 ${lunarWords(c.day)}` : c.yearly ? ` \u00B7 ${C.yearly}` : ''))),
      fixLink(c.name, () => [{ key: 'name', label: C.name, value: c.name, max: COUNT_CHARS }, { key: 'day', label: C.day, value: c.day, in: 'date' }, { key: 'yearly', label: C.yearly, value: !!c.yearly, in: 'check' }, { key: 'lunar', label: C.lunar, value: !!c.lunar, in: 'check' }], (v) => change({ do: 'putRight', of: 'counts', id: c.id, patch: { ...v, yearly: !!v.yearly || !!v.lunar } })),
      el('button.link', { type: 'button', 'aria-label': fill(C.dropOne, { name: c.name }), onclick: () => void change({ do: 'dropCount', id: c.id }) }, C.drop))) : [el('li.hint', {}, C.none)]));
  };
  const name = el('input', { type: 'text', maxlength: COUNT_CHARS, placeholder: C.name, 'aria-label': C.name, required: true }) as HTMLInputElement;
  const day = el('input', { type: 'date', 'aria-label': C.day, required: true }) as HTMLInputElement;
  const yearly = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const lunar = el('input', { type: 'checkbox', onchange: () => { if (lunar.checked) yearly.checked = true; tell(); } }) as HTMLInputElement;
  const lunarSaid = el('span.hint');
  const tell = () => { lunarSaid.textContent = lunar.checked && day.value ? lunarWords(day.value) : ''; };
  day.addEventListener('change', tell);
  yearly.addEventListener('change', () => { if (!yearly.checked) lunar.checked = false; tell(); });
  const form = el('form.count-form', {}, name, day, el('label.toggle', {}, yearly, C.yearly), el('label.toggle', {}, lunar, C.lunar), lunarSaid, el('button.default', { type: 'submit' }, C.add));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!(await change({ do: 'addCount', name: name.value, day: day.value, yearly: yearly.checked, lunar: lunar.checked }))) return;
    name.value = day.value = '';
    yearly.checked = lunar.checked = false;
    tell();
    name.focus();
  });
  draw(await api.desk());
  replaceOpen(el('div.card.paper.counts-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.title), el('div.card-scroll', {}, list), form, takeLines(api, name, 'counts', today, change), said));
  name.focus();
}
