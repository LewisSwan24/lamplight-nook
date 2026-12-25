import type { Desk, DeskChange } from '../../shared/desk';
import { nextItems, notesInOrder, threeOn } from '../../shared/desk';
import { nowOn } from '../../shared/dayplan';
import { FOCUS_CHARS, FOCUS_MAX, FOCUS_MIN, FOCUS_MINUTES, focusByDay, leftMs, type FocusClock, type FocusEntry } from '../../shared/focus';
import { FOCUS_GOALS, RESTS, ROUND_COUNTS, streaks } from '../../shared/focus';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el, layer } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

const F = strings.ui.focus;
const DAYS = 7;
const clockWords = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const minutesWords = (m: number) => (m < 60 ? fill(F.minutes, { n: String(m) }) : m % 60 ? fill(F.hoursMinutes, { h: String(Math.floor(m / 60)), n: String(m % 60) }) : fill(F.hours, { h: String(m / 60) }));

/** The last seven days as bars, today's last, each with its minutes in words for whoever cannot see it. */
const week = (list: readonly FocusEntry[], today: string) => focusBars(focusByDay(list, today, DAYS), today);
export function focusBars(days: { day: string; minutes: number }[], today: string): HTMLElement {
  const most = Math.max(60, ...days.map((d) => d.minutes));
  const name = (day: string) => { const [y, m, d] = day.split('-').map(Number); return new Intl.DateTimeFormat(locale(), { weekday: 'narrow' }).format(new Date(y, m - 1, d)); };
  return el('div.focus-week', { role: 'img', 'aria-label': days.map((d) => `${d.day} ${minutesWords(d.minutes)}`).join(', ') },
    ...days.map((d) => el(`div.focus-day${d.day === today ? '.today' : ''}`, { title: minutesWords(d.minutes) },
      el('span.focus-bar', { style: `height:${Math.round((d.minutes / most) * 64)}px` }), el('span', {}, name(d.day)))));
}

/**
 * The focus clock's card (plan-2.1.md K11): how long and for what, or, while one runs, how much is left and stopping
 * early; under it this week's minutes and today's stretches.
 */
export async function showFocus(api: LamplightApi, today: string, changed: (desk: Desk) => void) {
  const [desk, settings] = await Promise.all([api.desk(), api.getSettings()]);
  const away = new Set((await api.projectBoard()).filter((p) => p.archived).map((p) => p.id));
  const change = async (c: DeskChange) => {
    const next = await api.changeDesk(c);
    if (next) changed(next);
    return next;
  };
  const hold = el('input', { type: 'checkbox', checked: settings.focusHold, onchange: () => void api.saveSettings({ focusHold: hold.checked }) }) as HTMLInputElement;
  const holdRow = el('label.toggle', {}, hold, F.hold);
  const running = (c: FocusClock) => {
    const left = el('div.focus-left', { role: 'timer' }, clockWords(leftMs(c, Date.now())));
    const tick = setInterval(() => {
      if (!left.isConnected) return clearInterval(tick);
      left.textContent = clockWords(leftMs(c, Date.now()));
    }, 500);
    return el('div', {}, left, c.resting ? el('p', {}, F.resting) : null, c.rounds ? el('p.hint', {}, fill(F.roundsLeft, { n: String(c.rounds.left) })) : null, c.what ? el('p.focus-what', {}, c.what) : null, el('p.hint', {}, F.hush), holdRow,
      el('div.actions', {},
        el('button', { type: 'button', onclick: async () => { await change({ do: 'endClock', keep: false }); closePanel(); } }, F.drop),
        el('button', { type: 'button', onclick: async () => { await change({ do: 'endClock', keep: true }); closePanel(); } }, F.stop),
        el('button.default', { type: 'button', onclick: () => closePanel() }, F.goOn)));
  };
  const setting = () => {
    let minutes = 25;
    const other = el('input.focus-other', { type: 'number', min: FOCUS_MIN, max: FOCUS_MAX, 'aria-label': F.other, placeholder: F.other }) as HTMLInputElement;
    const picks = FOCUS_MINUTES.map((m) => el('button', { type: 'button', 'aria-pressed': String(m === minutes), onclick: () => { minutes = m; other.value = ''; press(); } }, minutesWords(m)));
    const press = () => FOCUS_MINUTES.forEach((m, i) => picks[i].setAttribute('aria-pressed', String(!other.value && m === minutes)));
    other.addEventListener('input', press);
    const open = notesInOrder(desk.notes).filter((n) => !n.done);
    // What the plan has now stands ready, and the rest of the day is offered with the notes (plan-2.1.md K421).
    const plan = (desk.plan[today] ?? []).filter((b) => !b.done);
    const now = nowOn(plan, new Date().toTimeString().slice(0, 5)).now;
    const offered = [...new Set([...plan.map((b) => b.text), ...threeOn(desk.three, today).items.filter((t) => t.text && !t.done).map((t) => t.text), ...open.map((n) => n.text), ...nextItems(desk, away)].map((t) => [...t].slice(0, FOCUS_CHARS).join('')))];
    const what = el('input.focus-for', { type: 'text', maxlength: FOCUS_CHARS, placeholder: F.whatHint, 'aria-label': F.what, list: 'focus-notes' }) as HTMLInputElement;
    what.value = now?.text.slice(0, FOCUS_CHARS) ?? '';
    // In rounds (plan-2.1.md K102): so many, with a rest between them.
    const count = el('select', { 'aria-label': F.rounds }, ...ROUND_COUNTS.map((n) => el('option', { value: n }, fill(F.roundsN, { n: String(n) })))) as HTMLSelectElement;
    const rest = el('select', { 'aria-label': F.restFor }, ...RESTS.map((n) => el('option', { value: n }, minutesWords(n)))) as HTMLSelectElement;
    const restRow = el('label', { hidden: true }, F.restFor, ' ', rest);
    count.addEventListener('change', () => { restRow.hidden = count.value === '1'; });
    const form = el('form', {}, el('label', {}, F.what), what, el('datalist', { id: 'focus-notes' }, ...offered.map((t) => el('option', { value: t }))),
      el('label', {}, F.long), el('div.pick-row', { role: 'group', 'aria-label': F.long }, ...picks, other), el('div.quiet-row', {}, el('label', {}, F.rounds, ' ', count), restRow), holdRow, el('p.hint', {}, F.about),
      el('div.actions', {}, el('button.default', { type: 'submit' }, F.start)));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const words = what.value.trim();
      const note = open.find((n) => [...n.text].slice(0, FOCUS_CHARS).join('') === words)?.id;
      if (await change({ do: 'startClock', minutes: Number(other.value) || minutes, what: words, note, count: Number(count.value), rest: Number(rest.value) })) closePanel();
    });
    return form;
  };
  const list = desk.focus.filter((e) => e.day === today);
  const total = list.reduce((n, e) => n + e.minutes, 0);
  // The day's goal (plan-2.1.md K68): how far along today is, and how many days in a row.
  const goalBox = el('div.focus-goal');
  const paintGoal = (goal: number) => {
    const s = streaks(desk.focus, goal, today);
    const pick = el('select', { 'aria-label': F.goal }, ...FOCUS_GOALS.map((g) => el('option', { value: g, selected: g === goal }, g ? minutesWords(g) : F.goalNone))) as HTMLSelectElement;
    pick.addEventListener('change', async () => { const next = await change({ do: 'setGoal', minutes: Number(pick.value) }); if (next) paintGoal(next.goal); });
    goalBox.replaceChildren(el('label', {}, F.goal, ' ', pick), ...(goal ? [
      el('div.focus-goal-line', { role: 'img', 'aria-label': fill(F.goalAt, { done: minutesWords(total), goal: minutesWords(goal) }) }, el('i', { style: `width:${Math.min(100, Math.round((total / goal) * 100))}%` })),
      el('span', {}, total >= goal ? F.goalDone : fill(F.goalLeft, { time: minutesWords(goal - total) })),
      el('span.hint', {}, s.now ? fill(F.streak, { n: String(s.now), best: String(s.best) }) : s.best ? fill(F.streakNone, { best: String(s.best) }) : F.streakFirst)] : []));
  };
  paintGoal(desk.goal);
  replaceOpen(el('div.card.paper.focus-card', { role: 'dialog' },
    closeButton(), el('div.card-title', {}, F.title),
    el('div.card-scroll', {},
      desk.clock ? running(desk.clock) : setting(),
      goalBox,
      el('h4', {}, F.week), week(desk.focus, today),
      el('h4', {}, total ? fill(F.today, { time: minutesWords(total) }) : F.todayNone),
      el('ul.focus-list', {}, ...list.reverse().map((e) => el('li', {}, el('span.focus-at', {}, e.at), el('span', {}, e.what ?? F.untitled), el('span.focus-min', {}, minutesWords(e.minutes))))))));
}

/** It is over: what it came to, whether the note it was for is done, and another or a rest. */
export function showFocusOver(entry: FocusEntry, note: string | undefined, act: { tick: () => void; again: () => void }) {
  const done = note ? el('label.toggle', {}, el('input', { type: 'checkbox', onchange: (e: Event) => { if ((e.target as HTMLInputElement).checked) act.tick(); } }), F.tickNote) : null;
  replaceOpen(el('div.card.paper.focus-over', { role: 'dialog' },
    closeButton(), el('div.card-title', {}, F.over),
    el('p', {}, entry.what ? fill(F.did, { time: minutesWords(entry.minutes), what: entry.what }) : fill(F.didPlain, { time: minutesWords(entry.minutes) })),
    done, el('p.hint', {}, F.rest),
    el('div.actions', {}, el('button', { type: 'button', onclick: act.again }, F.again), el('button.default', { type: 'button', onclick: () => closePanel() }, F.done))));
}

/** The time left, always in the corner while a clock runs; a click opens its card. */
export function focusPill(open: () => void) {
  const time = el('span.focus-pill-time');
  const pill = el('button.focus-pill', { type: 'button', hidden: true, onclick: open }, el('span.focus-dot', { 'aria-hidden': 'true' }), time);
  layer().append(pill);
  return (clock: FocusClock | undefined, now: number) => {
    pill.hidden = !clock;
    pill.classList.toggle('resting', !!clock?.resting);
    if (!clock) return;
    const words = clockWords(leftMs(clock, now));
    if (time.textContent !== words) time.textContent = words;
    pill.setAttribute('aria-label', fill(F.pill, { time: minutesWords(Math.max(1, Math.ceil(leftMs(clock, now) / 60_000))) }));
    pill.title = clock.resting ? F.resting : clock.what ?? F.title;
  };
}
