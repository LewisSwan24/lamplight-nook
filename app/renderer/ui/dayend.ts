import { dayEnd, nextDay, planLeft } from '../../shared/dayend';
import { showWeekAhead } from './weekahead';
import { fill, strings } from '../../shared/i18n';
import type { Desk } from '../../shared/desk';
import type { CommissionMemo, LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closePanel } from './panels';

const D = strings.ui.dayEnd;

/** The end of a day (plan-2.1.md K216), the last part of its sheet: what it came to, a line about it, and the first thing for tomorrow. `now`: the desk as it is by then. */
export function dayEndPart(api: LamplightApi, day: string, commissions: readonly CommissionMemo[], now: () => Desk): { part: HTMLElement; draw: () => void } {
  const list = (items: string[]) => items.slice(0, 6).join(strings.app.listSeparator) + (items.length > 6 ? fill(D.more, { n: String(items.length - 6) }) : '');
  const linesOf = (e: ReturnType<typeof dayEnd>) => [
    e.works.length ? fill(D.works, { list: list(e.works) }) : '',
    e.changed.length ? fill(D.changed, { list: list(e.changed) }) : '',
    e.did.length ? fill(D.did, { n: String(e.did.length), list: list(e.did) }) : '',
    e.focus ? fill(D.focus, { n: String(e.focus) }) : '',
    e.habits.all ? fill(D.habits, { n: String(e.habits.done.length), all: String(e.habits.all) }) : '',
    e.spent ? fill(D.spent, { sum: (e.spent / 100).toFixed(2) }) : '',
  ].filter(Boolean);
  const words = el('textarea', { rows: 3, placeholder: D.wordsHint, 'aria-label': D.words }) as HTMLTextAreaElement;
  words.value = now().days[day] ?? '';
  const first = el('input', { type: 'text', placeholder: D.firstHint, 'aria-label': D.first }) as HTMLInputElement;
  const move = el('input', { type: 'checkbox', checked: true }) as HTMLInputElement;
  const keep = async (then: () => void) => {
    const [tomorrow, desk] = [nextDay(day), now()];
    if (words.value.trim() !== (desk.days[day] ?? '')) await api.changeDesk({ do: 'writeDay', day, words: words.value });
    if (move.checked) for (const n of desk.notes.filter((x) => !x.done && !x.every && x.due && x.due <= day)) await api.changeDesk({ do: 'editNote', id: n.id, due: tomorrow });
    const over = move.checked ? planLeft(desk, day) : [];
    // Put into tomorrow first, so that nothing is lost when it is full.
    if (over.length && await api.changeDesk({ do: 'planDay', day: tomorrow, blocks: [...(desk.plan[tomorrow] ?? []), ...over].sort((a, b) => a.at.localeCompare(b.at)) })) await api.changeDesk({ do: 'planDay', day, blocks: (desk.plan[day] ?? []).filter((b) => !over.includes(b)) });
    if (first.value.trim() && !(await api.changeDesk({ do: 'addNote', text: first.value.trim(), due: tomorrow }))) { said.textContent = strings.ui.notes.full; return; }
    sfx('success');
    then();
  };
  const said = el('span.hint', { role: 'status' });
  const came = el('div');
  const left = el('label.toggle');
  const draw = () => {
    const e = dayEnd(now(), commissions, day);
    const lines = linesOf(e);
    came.replaceChildren(el('p.hint', {}, lines.length ? D.say : D.quiet), ...(lines.length ? [el('ul.day-end-lines', {}, ...lines.map((l) => el('li', {}, l)))] : []));
    left.hidden = !e.left.length;
    left.replaceChildren(move, fill(D.move, { n: String(e.left.length), list: list(e.left) }));
  };
  draw();
  const part = el('form.day-log-part.day-end', { onsubmit: (ev: Event) => { ev.preventDefault(); void keep(closePanel); } }, el('h4', {}, D.title), came, words, left, el('label', {}, D.first, first),
    el('div.actions', {}, said, el('button', { type: 'button', onclick: () => void keep(() => void showWeekAhead(api, day, nextDay(day))) }, D.ahead), el('button.default', { type: 'submit' }, D.go)));
  return { part, draw };
}
