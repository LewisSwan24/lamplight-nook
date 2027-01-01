import { aimNow } from '../../shared/aims';
import { dueIn } from '../../shared/chores';
import { dayBefore, dayLog, leftToNote } from '../../shared/daylog';
import { MOODS, type Desk, type DeskChange } from '../../shared/desk';
import { withPart } from '../../shared/gaugeparts';
import { markAt, partsOn, readMark } from '../../shared/gauges';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { showAims } from './aims';
import { choreWhen, showChores } from './chores';
import { dayEndPart } from './dayend';
import { el } from './dom';
import { showGauges } from './gauges';
import { showHabits } from './habits';
import { closeButton, replaceOpen } from './panels';
import { waterPart } from './water';

const D = strings.ui.dayLog;
export const toNote = (desk: Desk, today: string) => leftToNote(desk, today, { water: strings.ui.water.title, mood: strings.ui.month.moodAct });

/**
 * The day's sheet (plan-2.1.md K396): how it was, the habits, what is due round the house, the numbers, the water and what is being put by,
 * all noted in one place, and the end of the day under it. Each but the water has its own card for setting it up and looking back. `end`: opened at the end of the day.
 */
export async function showDayLog(api: LamplightApi, today: string, synced: (desk: Desk) => void, day = today, end = false) {
  const [first, book] = await Promise.all([api.desk(), api.getMemory()]);
  let desk = first;
  const said = el('p.hint', { role: 'status' });
  const body = el('div');
  let wet = false;
  const now = day === today;
  const change = async (c: DeskChange) => { const next = await api.changeDesk(c); if (!next) return null; desk = next; synced(next); sfx('click'); draw(); return next; };
  const own = { habits: () => void showHabits(api, today, synced), chores: () => void showChores(api, today), gauges: () => void showGauges(api, today, synced), water: () => { wet = true; draw(); body.querySelector<HTMLElement>('.glass')?.focus(); }, aims: () => void showAims(api, today) };
  const section = (what: keyof typeof own, ...rows: (Node | null)[]) => el('section.day-log-part', {}, el('h4', {}, strings.ui[what].title, ' ', what === 'water' ? null : el('button.link', { type: 'button', 'aria-label': `${strings.ui[what].title} ${D.more}`, onclick: own[what] }, D.more)), ...rows);
  const ticks = (rows: { name: string; note: string; done: boolean; to: (done: boolean) => void }[]) => rows.map((r) => el('label.toggle', {}, el('input', { type: 'checkbox', checked: r.done || undefined, onchange: (e: Event) => r.to((e.target as HTMLInputElement).checked) }), r.name, r.note ? el('span.hint', {}, ` ${r.note}`) : null));
  const draw = () => {
    const at = document.activeElement?.getAttribute('data-at');
    const l = dayLog(desk, day);
    const water = now && (wet || l.water);
    const parts = [
      l.habits.length ? section('habits', ...ticks(l.habits.map((h) => ({ name: h.name, note: h.at ?? '', done: h.done.includes(day), to: (done) => void change({ do: 'tickHabit', id: h.id, day, done }) })))) : null,
      now && l.chores.length ? section('chores', ...ticks(l.chores.map((c) => ({ name: c.name, note: c.done.includes(day) ? '' : choreWhen(dueIn(c, day)), done: c.done.includes(day), to: (done) => void change({ do: 'didChore', id: c.id, done }) })))) : null,
      // The morning's and the evening's a row each (D44); one written before, that says neither, keeps its own.
      l.gauges.length ? section('gauges', ...l.gauges.flatMap((g) => partsOn(g, day).map((part) => {
        const had = markAt(g, day, part);
        const name = withPart(g.name, part);
        const box = (v: number | undefined, label: string, n: number) => el('input.gauge-num', { type: 'number', step: 'any', value: v ?? '', 'aria-label': `${name} ${label}`, 'data-at': `${g.id}${part ?? ''}${n}`, onchange: () => keep() }) as HTMLInputElement;
        const [a, b] = [box(had?.v, g.two ? strings.ui.gauges.first : g.unit, 0), g.two ? box(had?.w, strings.ui.gauges.second, 1) : null];
        const keep = () => { const mark = readMark({ ...had, part, day, v: a.valueAsNumber, ...(b ? { w: b.valueAsNumber } : {}) }, !!g.two); if (mark) void change({ do: 'markGauge', id: g.id, mark }).then(() => { said.textContent = strings.ui.gauges.kept; }); };
        return el('label.day-log-row', {}, el('span', {}, name), a, b, el('span.hint', {}, g.unit));
      }))) : null,
      water ? section('water', ...waterPart(desk.water, day, (of) => void change({ do: 'water', ...of }))) : null,
      now && desk.aims.some((a) => !aimNow(a, today).done) ? section('aims', ...desk.aims.filter((a) => !aimNow(a, today).done).map((a) => {
        const box = el('input.gauge-num', { type: 'number', step: 0.01, required: true, 'aria-label': fill(strings.ui.aims.addTo, { name: a.name }), 'data-at': a.id }) as HTMLInputElement;
        const form = el('form.day-log-row', {}, el('span', {}, `${a.name} ${Math.floor(aimNow(a, today).part * 100)}%`), box, el('span.hint', {}, a.unit), el('button', { type: 'submit' }, strings.ui.aims.add));
        form.addEventListener('submit', (e) => { e.preventDefault(); void change({ do: 'addToAim', id: a.id, n: Math.round(box.valueAsNumber * 100) }); });
        return form;
      })) : null,
    ].filter((p) => p !== null);
    const unused = (Object.keys(own) as (keyof typeof own)[]).filter((k) => (k === 'water' ? now && !water : !desk[k].length));
    body.replaceChildren(
      el('section.day-log-part', {}, el('h4', {}, now ? D.how : D.howWas), el('div.kind-chips', { role: 'group', 'aria-label': D.how }, ...MOODS.map((m) => el('button.kind-chip', { type: 'button', 'data-at': `m${m}`, 'aria-pressed': String(desk.moods[day] === m), onclick: () => void change({ do: 'setMood', day, mood: desk.moods[day] === m ? 0 : m }) }, strings.ui.month.moods[m - 1])))),
      ...parts,
      ...(unused.length ? [el('section.day-log-part', {}, el('h4', {}, parts.length ? D.also : D.none), el('div.try-row', {}, ...unused.map((k) => el('button.try-chip', { type: 'button', onclick: own[k] }, strings.ui[k].title))))] : []));
    if (at) body.querySelector<HTMLElement>(`[data-at='${at}']`)?.focus();
    const left = now ? toNote(desk, today) : [];
    said.textContent = !now ? '' : left.length ? fill(D.left, { list: left.join(strings.app.listSeparator) }) : parts.length ? D.allDone : '';
    closing?.draw();
  };
  const closing = now ? dayEndPart(api, today, book.commissions, () => desk) : null;
  draw();
  const days = [today, dayBefore(today)].map((d, i) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(d === day), onclick: () => void showDayLog(api, today, synced, d) }, i ? D.yesterday : D.today));
  replaceOpen(el('div.card.paper.day-log', { role: 'dialog' }, closeButton(), el('div.card-title', {}, D.title), el('div.kind-chips', { role: 'group', 'aria-label': D.which }, ...days), said, el('div.card-scroll', {}, body, closing?.part ?? null)));
  if (end) closing?.part.scrollIntoView({ block: 'start' });
}
