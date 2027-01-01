import type { Desk } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { localDay } from '../../shared/localday';
import { ofDay } from '../../shared/pills';
import { TIMER_CHARS } from '../../shared/timers';
import type { LamplightApi, Rang } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';

const R = strings.ui.ringing;
const LATER = 15;
const same = (a: Rang, b: Rang) => a.of === b.of && a.id === b.id && a.text === b.text;

/**
 * What has come due, in a corner until it is seen to (plan-2.1.md K446): done, or called again in a quarter of an hour.
 * It takes no focus and stops nothing; what is done elsewhere goes from it by itself.
 */
export function ringBox(api: LamplightApi, synced: (desk: Desk) => void) {
  let list: Rang[] = [];
  /** Those to be called again, by the name of their timer. */
  const again = new Map<string, Rang>();
  const nameOf = (r: Rang) => [...r.text].slice(0, TIMER_CHARS).join('');
  const said = el('span.hint', { role: 'status' });
  const rows = el('ul');
  const box = el('section.ring-box', { 'aria-label': R.title, hidden: true }, el('div.ring-head', {}, el('b', {}, R.title), el('button.link', { type: 'button', 'aria-label': R.close, onclick: () => { list = []; draw(); } }, '\u00D7')), rows, said);
  const done = async (r: Rang): Promise<Desk | null> => {
    const today = localDay(new Date());
    if (r.of === 'note') return api.changeDesk({ do: 'editNote', id: r.id, done: true });
    if (r.of === 'habit') return api.changeDesk({ do: 'tickHabit', id: r.id, day: today, done: true });
    if (r.of === 'pill') { const [id, at] = r.id.split(' '); const now = new Date(); return api.changeDesk({ do: 'takePill', id, at, when: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` }); }
    const plan = (await api.desk()).plan[today] ?? [];
    return api.changeDesk({ do: 'planDay', day: today, blocks: plan.map((b) => (b.at === r.id && b.text === r.text ? { ...b, done: true as const } : b)) });
  };
  const act = async (r: Rang, change: Promise<Desk | null>) => {
    const desk = await change;
    if (!desk) return void (said.textContent = R.full);
    sfx('click');
    list = list.filter((x) => !same(x, r));
    if (desk.timers.some((t) => t.name === nameOf(r))) again.set(nameOf(r), r);
    draw();
    synced(desk);
  };
  const draw = () => {
    said.textContent = '';
    box.hidden = !list.length;
    rows.replaceChildren(...list.map((r) => el('li', {}, el('span', {}, r.text),
      el('button.link', { type: 'button', 'aria-label': `${r.text} ${R.done}`, onclick: () => void act(r, done(r)) }, R.done),
      el('button.link', { type: 'button', 'aria-label': `${r.text} ${fill(R.later, { n: String(LATER) })}`, onclick: () => void act(r, api.changeDesk({ do: 'startTimer', name: nameOf(r), minutes: LATER })) }, fill(R.later, { n: String(LATER) })))));
  };
  document.querySelector('#ui')!.append(box);
  const add = (due: readonly Rang[]) => { list = [...list.filter((x) => !due.some((d) => same(d, x))), ...due].slice(-6); draw(); };
  return {
    add,
    /** The quarter of an hour is over: back in the corner, if it is not done by now. */
    rang: (names: string) => { for (const [name, r] of again) if (names.includes(name)) { again.delete(name); add([r]); } },
    /** Those seen to somewhere else go. */
    settle: (desk: Desk) => {
      const today = localDay(new Date());
      const left = list.filter((r) => (r.of === 'note' ? desk.notes.some((n) => n.id === r.id && !n.done && (!n.due || n.due <= today)) : r.of === 'habit' ? desk.habits.some((h) => h.id === r.id && !h.done.includes(today))
        : r.of === 'pill' ? ofDay(desk.pills, today).some((x) => !x.when && `${x.pill.id} ${x.at}` === r.id)
        : (desk.plan[today] ?? []).some((b) => b.at === r.id && b.text === r.text && !b.done)));
      if (left.length !== list.length) { list = left; draw(); }
    },
  };
}
