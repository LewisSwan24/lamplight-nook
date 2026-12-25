import { longOf, type Block } from '../../shared/dayplan';
import type { DeskChange } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { mealsOn } from '../../shared/meals';
import { onDay } from '../../shared/onday';
import type { LamplightApi } from '../../shared/types';
import { withFixed } from '../../shared/weekly';
import { showDayPlan } from './dayplan';
import { el } from './dom';
import { minutesWords } from './focus';
import { datedWords, lunarOn, lunarShort, showMonth } from './month';
import { closeButton, replaceOpen } from './panels';

const A = strings.ui.weekAhead;
export const dayBy = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);
const say = (day: string, how: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale(), { ...how, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
/** One day, the seven from it on, or its month: three faces of one thing, each opened on the same day (plan-2.1.md K426, K437). `day` may be asked for, as the month moves about. */
export const planTabs = (api: LamplightApi, today: string, day: () => string, at: 'one' | 'seven' | 'month') => el('div.kind-chips', { role: 'group', 'aria-label': A.which },
  ...([['one', () => void showDayPlan(api, today, day())], ['seven', () => void showWeekAhead(api, today, day())], ['month', () => void showMonth(api, today, day().slice(0, 7), day())]] as const).map(([k, go]) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(k === at), onclick: k === at ? () => {} : go }, A[k])));

/** Seven days side by side: what each holds, and notes and hours that move from one to another by dragging or with the arrows. */
export async function showWeekAhead(api: LamplightApi, today: string, from = today) {
  let [desk, projects, coming] = await Promise.all([api.desk(), api.projectBoard(), api.comingUp(dayBy(from, 7))]);
  const titles = new Map(projects.map((p) => [p.id, p.title]));
  const said = el('p.hint', { role: 'status' }, A.about);
  const days = Array.from({ length: 7 }, (_, i) => dayBy(from, i));
  const grid = el('div.ahead-days');
  const change = async (c: DeskChange) => { const next = await api.changeDesk(c); if (next) desk = next; return !!next; };
  type Thing = { note: string } | { block: Block; day: string };
  const move = async (t: Thing, to: string) => {
    if ('note' in t) { if (await change({ do: 'editNote', id: t.note, due: to })) said.textContent = fill(A.moved, { day: say(to, { month: 'long', day: 'numeric', weekday: 'short' }) }); return draw(); }
    if (t.day === to) return;
    // Put down first, so that nothing is lost when the other day is full.
    if (!await change({ do: 'planDay', day: to, blocks: [...(desk.plan[to] ?? []), t.block].sort((a, b) => a.at.localeCompare(b.at)) })) return void (said.textContent = strings.ui.dayPlan.full);
    await change({ do: 'planDay', day: t.day, blocks: (desk.plan[t.day] ?? []).filter((b) => !(b.at === t.block.at && b.text === t.block.text)) });
    said.textContent = fill(A.moved, { day: say(to, { month: 'long', day: 'numeric', weekday: 'short' }) });
    draw();
  };
  let held: Thing | null = null;
  const thing = (words: string, t: Thing, day: string, cls = '') => el(`li.ahead-thing${cls}`, { draggable: 'true', ondragstart: () => { held = t; }, ondragend: () => { held = null; } },
    el('button.link', { type: 'button', disabled: day <= today, 'aria-label': fill(A.sooner, { text: words }), title: A.soonerShort, onclick: () => void move(t, dayBy(day, -1)) }, '\u2190'), el('span', {}, words),
    el('button.link', { type: 'button', 'aria-label': fill(A.later, { text: words }), title: A.laterShort, onclick: () => void move(t, dayBy(day, 1)) }, '\u2192'));
  const one = (day: string) => {
    const own = (desk.plan[day] ?? []).filter((b) => !b.done);
    const every = day > today ? withFixed(desk.plan[day] ?? [], desk.weekly.list, day).filter((b) => !own.includes(b) && !b.done) : [];
    const notes = desk.notes.filter((n) => !n.done && n.due && (day === today ? n.due <= day : n.due === day));
    const dated = onDay(desk, day, today, titles).filter((x) => x.kind !== 'plan');
    const long = [...own, ...every].reduce((n, b) => n + longOf(b), 0);
    const box: HTMLElement = el(`section.ahead-day${day === today ? '.today' : ''}`, { ondragover: (e: DragEvent) => { if (held) { e.preventDefault(); box.classList.add('over'); } }, ondragleave: () => box.classList.remove('over'), ondrop: (e: DragEvent) => { e.preventDefault(); box.classList.remove('over'); if (held) void move(held, day); } },
      el('h4', {}, el('button.link', { type: 'button', onclick: () => void showDayPlan(api, today, day) }, day === today ? strings.ui.month.today : say(day, { weekday: 'short' }), ' ', say(day, { month: 'numeric', day: 'numeric' })), lunarOn() ? el('small.month-lunar', {}, lunarShort(day).text) : null),
      el('p.hint', {}, long ? fill(A.busy, { time: minutesWords(long) }) : dated.length || notes.length ? '' : A.free),
      el('ul', {}, ...[...coming.filter((c) => c.day === day).map((c) => fill(A.shop, { at: c.time, title: c.title })), ...dated.map(datedWords), ...mealsOn(desk.meals, day, strings.ui.meals.meals)].map((x) => el('li.ahead-dated', {}, x)),
        ...[...own.map((b) => ({ b, mine: true })), ...every.map((b) => ({ b, mine: false }))].sort((a, b) => a.b.at.localeCompare(b.b.at)).map(({ b, mine }) => (mine ? thing(`${b.at} ${b.text}`, { block: b, day }, day) : el('li.ahead-dated', {}, `${b.at} ${b.text}`))),
        ...notes.map((n) => thing(`${n.at ? `${n.at} ` : ''}${n.text}`, { note: n.id }, day, '.ahead-note'))));
    return box;
  };
  const draw = () => grid.replaceChildren(...days.map(one));
  draw();
  const go = (by: number) => void showWeekAhead(api, today, dayBy(from, by));
  replaceOpen(el('div.card.paper.ahead-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, strings.ui.dayPlan.title), planTabs(api, today, () => from, 'seven'),
    el('div.peek-turn', {}, el('button.peek-step', { type: 'button', 'aria-label': A.before, onclick: () => go(-7) }, '\u2190'), el('b', {}, `${say(from, { month: 'long', day: 'numeric' })} \u2013 ${say(days[6], { month: 'long', day: 'numeric' })}`), el('button.peek-step', { type: 'button', 'aria-label': A.after, onclick: () => go(7) }, '\u2192'),
      from === today ? null : el('button.link', { type: 'button', onclick: () => void showWeekAhead(api, today) }, strings.ui.month.today)),
    el('div.card-scroll', {}, grid), said));
}
