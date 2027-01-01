import { dateFormat, fill, strings } from '../../shared/i18n';
import { formatUsd } from '../../shared/money';
import { projectColor } from '../../shared/project-colors';
import type { LamplightApi, ProjectBrief, ProjectRow, Schedule, ScheduleEvery, TimelineRow } from '../../shared/types';
import { daysTo, ITEM_CHARS, type DeskChange, type ListItem } from '../../shared/desk';
import { localDay } from '../../shared/localday';
import { ROUND_NOTE_CHARS } from '../../shared/roundmarks';
import { BRIEF_LAST_ROUND_CHARS, BRIEF_PREF_CHARS, BRIEF_PREFS_MAX } from '../../shared/types';
import { comesBack, el, layer } from './dom';
import { fixLink } from './fix';
import { offerLines } from './lines';
import { duration } from './notebook';
import { showCompare } from './compare';
import { related } from './related';
import { closeButton, closePanel, replaceOpen } from './panels';
import { withPortrait } from './portraits';

const P = strings.ui.projects;
/** Project cards pinned on the blackboard at most; the rest are on the board card. */
const PINS = 6;

export const plain = (s: string) => s.replace(/[*#`]+/g, '').replace(/\s+/g, ' ').trim();
const roundCount = (n: number) => (n === 1 ? P.roundsOne : fill(P.rounds, { n: String(n) }));
const swatch = (color: number) => el('span.project-swatch', { 'aria-hidden': 'true', style: `background:${projectColor(color)}` });

/** "Call a meeting" on a project at work (B9): the page holds it, about that project's round. */
let meet: (p: ProjectRow) => void = () => {};
export const onProjectMeet = (cb: (p: ProjectRow) => void) => { meet = cb; };

/** One project on the board: what it is called, when it was last touched, its rounds and spending, and where it stands. */
/** How long a project has until its day (plan-2.1.md K97). */
export function dueWords(day: string): string {
  const left = daysTo(localDay(new Date()), day);
  const D = strings.ui.projectDue;
  return left > 1 ? fill(D.left, { n: String(left) }) : left === 1 ? D.tomorrow : left === 0 ? D.today : fill(D.over, { n: String(-left) });
}
function boardRow(api: LamplightApi, p: ProjectRow, due?: string, final?: number, list: readonly ListItem[] = []): HTMLElement {
  // What comes next on its list, ticked off here as well (plan-2.1.md K440).
  const next = list.find((i) => !i.done);
  const todo = next && !p.archived ? el('label.toggle.project-next', {}, el('input', { type: 'checkbox', onchange: async () => { if (await api.changeDesk({ do: 'tickItem', project: p.id, id: next.id, done: true })) void showProjects(api); } }), next.text, el('span.hint', {}, ` ${fill(P.list.count, { done: String(list.filter((i) => i.done).length), n: String(list.length) })}`)) : null;
  const q = p.queue;
  // A new commission waiting in the queue has no project yet, so nothing to open; any queued round can be called off.
  const name = p.fresh ? el('span.project-name', {}, p.title) : el('button.link.project-open', { type: 'button', onclick: () => void showTimeline(api, p.id) }, p.title);
  const why = q ? el('div.hint.project-waits', {}, q.waits === 'money' ? P.waitMoney : q.waits === 'project' ? P.waitProject : fill(P.waitSlot, { list: q.behind.join(strings.app.listSeparator) })) : null;
  const callOff = q ? el('button.link.project-call-off', { type: 'button', onclick: async () => { await api.cancelCommission(q.run); void showProjects(api, P.calledOff); } }, P.cancelQueued) : null;
  const meeting = p.status === 'running' ? el('button.link.project-meet', { type: 'button', onclick: () => meet(p) }, P.meet) : null;
  // "Do it regularly" (B6): a project has a folder to carry on in, so a new commission still at work has none.
  const regular = p.fresh ? null : el('button.link.project-regular', { type: 'button', onclick: () => void showSchedule(api, p) }, S.button);
  return el('li.project-row', {},
    swatch(p.color),
    el('div.project-text', {},
      name, due ? el(`span.project-due${daysTo(localDay(new Date()), due) <= 1 ? '.soon' : ''}`, { title: due }, dueWords(due)) : null,
      final ? el('span.round-final', {}, fill(P.versions.finalOf, { n: String(final) })) : null,
      el('div.hint', {}, p.fresh ? fill(P.touched, { date: p.touched }) : [fill(P.touched, { date: p.touched }), roundCount(p.rounds), fill(P.spent, { usd: formatUsd(p.usd) })].join(' · ')),
      todo,
      ...(p.schedules ?? []).map((sc) => el('div.hint.project-schedule', {}, ...scheduleLines(sc).map((line) => el('div', {}, line)))),
      why, el('div.project-actions', {}, callOff, meeting, regular)),
    el(`span.project-status.${p.status}`, {}, P.status[p.status]));
}

/** The project board (road-to-1.2.md B2): one row per project, latest touched first, the ones put away folded up. */
export async function showProjects(api: LamplightApi, said = '') {
  const [rows, settings, { dues, rounds: marked, lists }] = await Promise.all([api.projectBoard(), api.getSettings(), api.desk()]);
  const out = rows.filter((p) => !p.archived);
  const away = rows.filter((p) => p.archived);
  renderPins(rows);
  // Scheduled commissions only run while the shop is open, in the tray at least (B6).
  const scheduled = rows.some((p) => p.schedules?.some((sc) => sc.enabled));
  const warn = scheduled ? [settings.schedulesPaused ? S.paused : null, settings.openAtLogin ? null : S.closedNote].filter((x): x is string => x !== null) : [];
  replaceOpen(el('div.card.paper.project-card', { role: 'dialog' },
    closeButton(),
    withPortrait('adeng', 'happy', el('div.card-title', {}, P.title), el('div', {}, rows.length ? P.text : P.empty)),
    said ? el('div.hint.projects-note', { role: 'status' }, said) : null,
    ...warn.map((w) => el('div.hint.projects-schedule-note', { role: 'note' }, w)),
    rows.length ? el('div.project-list', { tabindex: 0 },
      el('ul.projects', {}, ...out.map((p) => boardRow(api, p, dues[p.id], marked[p.id]?.final, lists[p.id]))),
      away.length ? el('details.projects-away', {}, el('summary', {}, fill(P.archived, { n: String(away.length) })),
        el('ul.projects', {}, ...away.map((p) => boardRow(api, p, undefined, marked[p.id]?.final)))) : null) : null,
  ));
}

const B = P.brief;
const S = P.schedule;

/** A due time as the user reads it: the local date and time, without the year. */
const stamp = (iso: string) => dateFormat({ month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso));
const everyText = (e: ScheduleEvery) => (e.kind === 'weekly' ? fill(S.lineWeekly, { weekday: S.weekdays[e.weekday], time: e.time })
  : e.kind === 'workdays' ? fill(S.lineWorkdays, { time: e.time }) : e.kind === 'monthly' ? fill(e.day === 31 ? S.lineMonthEnd : S.lineMonthly, { day: String(e.day), time: e.time })
  : e.kind === 'daily' ? fill(S.lineDaily, { time: e.time }) : fill(S.lineOnce, { at: stamp(e.at) }));
/** A schedule on the board: when it comes round and is next due, how the last time went, and a time it missed. */
export function scheduleLines(sc: Schedule): string[] {
  const last = sc.last && fill(sc.last.result === 'done' ? S.done : sc.last.result === 'failed' ? S.failed : S.skipped, { at: stamp(sc.last.at) });
  return [
    sc.enabled ? fill(S.line, { every: everyText(sc.every), next: stamp(sc.next) }) : sc.every.kind === 'once' ? everyText(sc.every) : fill(S.restLine, { every: everyText(sc.every) }),
    ...(last ? [last] : []),
    ...(sc.missed ? [fill(S.missed, { at: stamp(sc.missed) })] : []),
  ];
}

/** Local YYYY-MM-DDTHH:MM, as a date-and-time field takes it. */
const localInput = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

/**
 * "Do it regularly" on a project (road-to-1.2.md B6): what to do each time, and every week, every day or once. What is
 * scheduled already is listed, each can be stopped.
 */
export async function showSchedule(api: LamplightApi, p: ProjectRow, said = '') {
  const want = el('textarea.schedule-want', { rows: 2, maxlength: 2000, placeholder: S.wantPlaceholder, 'aria-label': S.want }) as HTMLTextAreaElement;
  const kind = el('select.schedule-kind', { 'aria-label': S.every },
    ...(['weekly', 'workdays', 'daily', 'monthly', 'once'] as const).map((k) => el('option', { value: k }, S[k]))) as HTMLSelectElement;
  const weekday = el('select.schedule-weekday', { 'aria-label': S.weekday },
    ...S.weekdays.map((d, i) => el('option', { value: i, selected: i === 1 }, d))) as HTMLSelectElement;
  const time = el('input.schedule-time', { type: 'time', value: '09:00', 'aria-label': S.time }) as HTMLInputElement;
  const tomorrow = new Date(Date.now() + 86_400_000);
  tomorrow.setHours(9, 0, 0, 0);
  const at = el('input.schedule-at', { type: 'datetime-local', value: localInput(tomorrow), 'aria-label': S.at }) as HTMLInputElement;
  const field = (label: string, input: HTMLElement) => el('label.schedule-field', {}, el('span.schedule-label', {}, label), input);
  const dayField = field(S.weekday, weekday);
  const monthDay = el('select.schedule-month-day', { 'aria-label': S.monthDay }, ...Array.from({ length: 28 }, (_, i) => el('option', { value: i + 1 }, String(i + 1))), el('option', { value: 31 }, S.monthEnd)) as HTMLSelectElement;
  const monthField = field(S.monthDay, monthDay);
  const timeField = field(S.time, time);
  const atField = field(S.at, at);
  const shape = () => {
    dayField.hidden = kind.value !== 'weekly';
    monthField.hidden = kind.value !== 'monthly';
    timeField.hidden = kind.value === 'once';
    atField.hidden = kind.value !== 'once';
  };
  kind.addEventListener('change', shape);
  shape();
  const note = el('div.hint.schedule-note', { role: 'status' }, said);
  const save = async (e: Event) => {
    e.preventDefault();
    if (!want.value.trim()) return void (note.textContent = S.empty);
    const every: ScheduleEvery = kind.value === 'weekly' ? { kind: 'weekly', weekday: Number(weekday.value), time: time.value }
      : kind.value === 'workdays' ? { kind: 'workdays', time: time.value } : kind.value === 'monthly' ? { kind: 'monthly', day: Number(monthDay.value), time: time.value }
      : kind.value === 'daily' ? { kind: 'daily', time: time.value } : { kind: 'once', at: at.value };
    const made = changing ? await api.changeSchedule(changing, { want: want.value, every }) : await api.saveSchedule(p.id, want.value, every);
    if (!made) return void (note.textContent = S.past);
    void showProjects(api, S.saved);
  };
  /** The one being changed, in the fields a new one is written in (plan-2.1.md K223). */
  let changing: string | null = null;
  const again = async (words: string) => {
    const row = (await api.projectBoard()).find((r) => r.id === p.id);
    if (row) void showSchedule(api, row, words);
  };
  const change = (sc: Schedule) => {
    changing = sc.id;
    want.value = sc.form.want;
    kind.value = sc.every.kind;
    if (sc.every.kind === 'weekly') weekday.value = String(sc.every.weekday);
    if (sc.every.kind === 'monthly') monthDay.value = String(sc.every.day);
    if (sc.every.kind === 'once') at.value = sc.every.at; else time.value = sc.every.time;
    shape();
    document.querySelector('.schedule-save')!.textContent = S.saveChange;
    want.focus();
  };
  const list = (p.schedules ?? []).map((sc) => el('li.schedule-item', {},
    el('div.schedule-what', {}, plain(sc.form.want)),
    el('div.hint', {}, ...scheduleLines(sc).map((line) => el('div', {}, line))),
    el('button.link', { type: 'button', onclick: () => change(sc) }, S.change), ' ',
    el('button.link', { type: 'button', onclick: async () => { await api.changeSchedule(sc.id, { now: true }); closePanel(); } }, S.now), ' ',
    ...(sc.enabled && sc.every.kind !== 'once' ? [el('button.link', { type: 'button', onclick: async () => { await api.changeSchedule(sc.id, { skip: true }); void again(S.skippedNext); } }, S.skipNext), ' '] : []),
    ...(sc.enabled || sc.every.kind !== 'once' ? [el('button.link', { type: 'button', onclick: async () => { await api.changeSchedule(sc.id, { enabled: !sc.enabled }); void again(sc.enabled ? S.rested : S.resumed); } }, sc.enabled ? S.rest : S.resume), ' '] : []),
    el('button.link.schedule-remove', { type: 'button', onclick: async () => {
      await api.removeSchedule(sc.id);
      const row = (await api.projectBoard()).find((r) => r.id === p.id);
      if (row) void showSchedule(api, row, S.removed);
    } }, S.remove)));
  replaceOpen(el('form.card.paper.project-card.schedule-card', { role: 'dialog', onsubmit: save },
    closeButton(),
    el('div.card-title', {}, swatch(p.color), ' ', fill(S.title, { title: p.title })),
    el('div.hint', {}, S.text),
    el('div.schedule-body', {},
      list.length ? el('section.schedule-list', {}, el('b', {}, S.list), el('ul.schedules', {}, ...list)) : null,
      field(S.want, want),
      el('div.schedule-when', {}, field(S.every, kind), dayField, monthField, timeField, atField)),
    note,
    el('div.actions', {},
      el('button.schedule-back', { type: 'button', onclick: () => void showProjects(api) }, S.back),
      el('button.default.schedule-save', { type: 'submit' }, S.save)),
  ));
  want.focus();
}

/**
 * "What the staff remember" at the top of a timeline (road-to-1.2.md B3): what the project is for, the preferences, where
 * the last round left off and when the user last changed it. It can be changed (each item rewritten, a preference removed
 * or added), and the project forgotten, which is asked twice. `again` draws the timeline afresh with a note.
 */
function briefBlock(api: LamplightApi, id: string, brief: ProjectBrief, again: (said: string) => void): HTMLElement {
  const box = el('section.brief', { 'aria-label': B.title });
  const item = (label: string, ...body: (Node | string)[]) => el('div.brief-item', {}, el('div.brief-label', {}, label), ...body);
  const text = (s: string | undefined) => el('div.brief-text', {}, s ? plain(s) : el('span.hint', {}, B.nothing));
  const view = () => {
    const note = el('div.hint.brief-note', { role: 'status' });
    const forget = el('button.link.brief-forget', { type: 'button' }, B.forget) as HTMLButtonElement;
    forget.addEventListener('click', comesBack(async () => {
      if (!forget.classList.contains('sure')) {
        forget.classList.add('sure');
        forget.textContent = B.forgetSure;
        note.textContent = B.forgetAsk;
        return;
      }
      forget.disabled = true;
      if (await api.forgetProject(id)) again(B.forgot);
      else note.textContent = P.failed;
    }));
    box.replaceChildren(
      el('div.brief-head', {}, el('b', {}, B.title), brief.edited ? el('span.hint', {}, ` · ${fill(B.edited, { date: brief.edited })}`) : null),
      el('div.hint', {}, B.text),
      item(B.purpose, text(brief.purpose)),
      item(B.prefs, brief.prefs.length ? el('ul.brief-prefs', {}, ...brief.prefs.map((p) => el('li', {}, p))) : text('')),
      item(B.lastRound, text(brief.lastRound)),
      el('div.brief-actions', {}, el('button.link.brief-edit', { type: 'button', onclick: edit }, B.edit), forget),
      note);
  };
  const edit = () => {
    const purpose = el('textarea.brief-purpose', { rows: 2, 'aria-label': B.purpose }) as HTMLTextAreaElement;
    purpose.value = brief.purpose;
    const prefs = el('ul.brief-prefs.editing');
    const addPref = (value: string) => {
      const input = el('input.brief-pref', { type: 'text', maxlength: BRIEF_PREF_CHARS, 'aria-label': B.prefs }) as HTMLInputElement;
      input.value = value;
      const li = el('li', {}, input, el('button.link.brief-remove', { type: 'button', onclick: () => { li.remove(); more.disabled = false; } }, B.removePref));
      prefs.append(li);
      more.disabled = prefs.children.length >= BRIEF_PREFS_MAX;
      return input;
    };
    const more = el('button.link.brief-add', { type: 'button', onclick: () => addPref('').focus() }, B.addPref) as HTMLButtonElement;
    for (const p of brief.prefs) addPref(p);
    const last = el('textarea.brief-last', { rows: 2, maxlength: BRIEF_LAST_ROUND_CHARS, 'aria-label': B.lastRound }) as HTMLTextAreaElement;
    last.value = brief.lastRound ?? '';
    const note = el('div.hint.brief-note', { role: 'status' });
    const save = async (e: Event) => {
      e.preventDefault();
      const kept = Array.from(prefs.querySelectorAll<HTMLInputElement>('input.brief-pref'), (i) => i.value);
      if (await api.saveBrief(id, { purpose: purpose.value, prefs: kept, lastRound: last.value })) again(B.saved);
      else note.textContent = P.failed;
    };
    box.replaceChildren(el('form.brief-form', { onsubmit: save },
      el('div.brief-head', {}, el('b', {}, B.title)),
      item(B.purpose, purpose),
      item(B.prefs, prefs, el('div.brief-more', {}, more, el('span.hint', {}, fill(B.prefLimit, { n: String(BRIEF_PREFS_MAX), chars: String(BRIEF_PREF_CHARS) })))),
      item(B.lastRound, last),
      el('div.actions.brief-save-row', {},
        el('button.default.brief-save', { type: 'submit' }, B.save),
        el('button.brief-cancel', { type: 'button', onclick: view }, B.cancel)),
      note));
    purpose.focus();
  };
  view();
  return box;
}

/** "Give this to the staff" on a project's list (plan-2.1.md K33): the page asks for the round; `then` once it has gone in. */
let handItem: (commission: string, title: string, text: string, then: () => void) => void = () => {};
export const onProjectItem = (cb: typeof handItem) => { handItem = cb; };

/** What is still to do on a project (plan-2.1.md K33): written here, ticked off, moved up, or handed over as the next round. */
function listBlock(api: LamplightApi, id: string, title: string, commission: string | undefined): HTMLElement {
  const L = P.list;
  const box = el('section.brief.project-todo', { 'aria-label': L.title });
  const rows = el('ul.todo-rows', {});
  const said = el('div.hint', { role: 'status' });
  const head = el('span.hint', {});
  const change = async (c: DeskChange) => {
    const desk = await api.changeDesk(c);
    said.textContent = desk ? '' : L.full;
    if (desk) draw(desk.lists[id] ?? []);
    return Boolean(desk);
  };
  const row = (i: ListItem, first: boolean) => {
    const tick = el('input', { type: 'checkbox', onchange: () => void change({ do: 'tickItem', project: id, id: i.id, done: tick.checked }) }) as HTMLInputElement;
    tick.checked = Boolean(i.done);
    return el(`li${i.done ? '.done' : ''}`, {}, el('label', {}, tick, el('span', {}, i.text)),
      el('span.todo-acts', {},
        commission && !i.done ? el('button.link', { type: 'button', onclick: () => handItem(commission, title, i.text, () => void change({ do: 'tickItem', project: id, id: i.id, done: true })) }, L.hand) : null,
        i.done ? null : fixLink(i.text, () => [{ key: 'text', label: L.add, value: i.text, max: ITEM_CHARS }], (patch) => change({ do: 'putRight', of: 'lists', project: id, id: i.id, patch })),
        first ? null : el('button.link', { type: 'button', 'aria-label': fill(L.raise, { text: i.text }), title: fill(L.raise, { text: i.text }), onclick: () => void change({ do: 'raiseItem', project: id, id: i.id }) }, '\u2191'),
        el('button.link', { type: 'button', 'aria-label': fill(L.drop, { text: i.text }), title: fill(L.drop, { text: i.text }), onclick: () => void change({ do: 'dropItem', project: id, id: i.id }) }, '\u00D7')));
  };
  const draw = (items: ListItem[]) => {
    head.textContent = items.length ? ` \u00B7 ${fill(L.count, { done: String(items.filter((i) => i.done).length), n: String(items.length) })}` : '';
    rows.replaceChildren(...items.map((i, at) => row(i, !at)));
  };
  const words = el('input', { type: 'text', maxlength: ITEM_CHARS, placeholder: L.placeholder, 'aria-label': L.placeholder }) as HTMLInputElement;
  const add = el('form.todo-add', {}, words, el('button.sticker', { type: 'submit' }, L.add));
  add.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (words.value.trim() && await change({ do: 'addItem', project: id, text: words.value })) words.value = '';
    words.focus();
  });
  // A list to begin from (plan-2.1.md K109): its lines go in under what is there, and what is there already does not go in twice.
  type Start = keyof typeof L.starts;
  const start = el('select', { 'aria-label': L.start }, el('option', { value: '' }, L.start), ...(Object.keys(L.starts) as Start[]).map((k) => el('option', { value: k }, L.starts[k].name))) as HTMLSelectElement;
  start.addEventListener('change', async () => {
    const picked = L.starts[start.value as Start];
    start.value = '';
    if (!picked) return;
    const has = new Set(((await api.desk()).lists[id] ?? []).map((i) => i.text));
    const texts = picked.items.filter((t) => !has.has(t));
    if (texts.length) await change({ do: 'addItems', project: id, texts });
  });
  const ask = offerLines(words, (lines) => change({ do: 'addItems', project: id, texts: lines }), async () => ((await api.desk()).lists[id] ?? []).length);
  void api.desk().then((desk) => draw(desk.lists[id] ?? []));
  box.append(el('div.brief-head', {}, el('b', {}, L.title), head), rows, add, el('div.todo-start', {}, start), ask, said);
  return box;
}

/** What a round was: the change asked for, the commission itself, or going back to an earlier one. */
const roundWhat = (r: TimelineRow) => (r.own && r.ownHow ? P.ownHow[r.ownHow] : r.own ? fill(P.ownWords, { n: String(r.own) }) : r.restoredFrom ? fill(P.restoredFrom, { n: String(r.restoredFrom) }) : plain(r.what));

/** A project's timeline: one row per round, each with its version to open, go back to or branch off from. */
export async function showTimeline(api: LamplightApi, id: string, said = '') {
  const t = await api.projectTimeline(id);
  if (!t) return;
  const note = el('div.hint.timeline-note', { role: 'status' }, said);
  // The day it is due (plan-2.1.md K97), shown on the board and on the day's card.
  const dueSaid = el('span.hint');
  const due = el('input', { type: 'date', 'aria-label': strings.ui.projectDue.label, onchange: async () => {
    const next = await api.changeDesk({ do: 'projectDue', project: id, day: due.value || null });
    if (next) dueSaid.textContent = next.dues[id] ? dueWords(next.dues[id]) : '';
  } }) as HTMLInputElement;
  void api.desk().then(({ dues }) => { if (dues[id]) { due.value = dues[id]; dueSaid.textContent = dueWords(dues[id]); } });
  const again = (text: string) => {
    void showTimeline(api, id, text);
    void api.projectBoard().then(renderPins);
  };
  // What was said of each round, and the final one (plan-2.1.md K202).
  let said2 = (await api.desk()).rounds[id] ?? { notes: {} };
  const finals: (() => void)[] = [];
  // Two rounds side by side (plan-2.1.md K12).
  const compare = (from: number, to: number) => void showCompare(api, t.project, t.rounds, from, to, () => void showTimeline(api, id));
  const row = (r: TimelineRow) => {
    const rowNote = el('div.hint.round-note', { role: 'status' });
    const revert = el('button.link.round-revert', { type: 'button' }, P.revert) as HTMLButtonElement;
    // Going back changes the folder, so it is asked twice; what is there now is kept first.
    revert.addEventListener('click', comesBack(async () => {
      if (!revert.classList.contains('sure')) {
        revert.classList.add('sure');
        revert.textContent = P.revertSure;
        rowNote.textContent = fill(P.revertAsk, { n: String(r.n) });
        return;
      }
      revert.disabled = true;
      if (await api.revertProject(id, r.n)) again(fill(P.reverted, { n: String(r.n) }));
      else { rowNote.textContent = P.revertFailed; revert.disabled = false; revert.classList.remove('sure'); revert.textContent = P.revert; }
    }));
    const fork = async () => {
      const made = await api.forkProject(id, r.n);
      if (!made) return void (rowNote.textContent = P.failed);
      const forked = await api.projectTimeline(made);
      again(fill(P.forked, { title: forked!.project.title }));
    };
    // Going back costs nothing and takes no time: such a round has neither.
    const meta = r.restoredFrom || r.own ? '' : [r.usd ? fill(P.cost, { usd: formatUsd(r.usd) }) : P.noCost, r.seconds ? fill(P.took, { time: duration(r.seconds) }) : null].filter(Boolean).join(' · ');
    const before = t.rounds.filter((x) => x.kept && x.n < r.n);
    const V = P.versions;
    const words = el('span');
    const badge = el('span.round-final');
    const final = el('button.link', { type: 'button', onclick: async () => { const next = await api.changeDesk({ do: 'markRound', project: id, n: r.n, final: said2.final !== r.n }); if (next) { said2 = next.rounds[id] ?? { notes: {} }; for (const paint of finals) paint(); } } });
    const write = el('button.link', { type: 'button', onclick: () => {
      const box = el('input', { type: 'text', maxlength: ROUND_NOTE_CHARS, value: said2.notes[r.n] ?? '', placeholder: V.hint, 'aria-label': fill(V.noteOf, { n: String(r.n) }) }) as HTMLInputElement;
      const form = el('form.round-say', {}, box, el('button.link', { type: 'submit' }, V.keep));
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const next = await api.changeDesk({ do: 'markRound', project: id, n: r.n, note: box.value });
        if (next) said2 = next.rounds[id] ?? { notes: {} };
        paint();
      });
      words.replaceChildren(form);
      box.focus();
    } });
    const paint = () => {
      words.textContent = said2.notes[r.n] ?? '';
      write.textContent = said2.notes[r.n] ? V.edit : V.note;
      badge.textContent = said2.final === r.n ? V.final : '';
      final.textContent = said2.final === r.n ? V.notFinal : V.makeFinal;
    };
    finals.push(paint);
    paint();
    return el('li.round', {},
      el('div.round-head', {}, el('b', {}, fill(P.round, { n: String(r.n) })), ` · ${r.date}`, ' ', badge),
      el('div.round-what', {}, roundWhat(r)),
      r.summary ? el('div.round-summary', {}, plain(r.summary)) : null,
      el('div.hint.round-meta', {}, meta),
      el('div.round-said', {}, words, ' ', write, ' ', final),
      r.kept
        ? el('div.round-actions', {},
          el('button.link.round-open', { type: 'button', onclick: async () => { rowNote.textContent = (await api.openVersion(id, r.n)) ? P.opened : P.failed; } }, P.open),
          before.length ? el('button.link.round-compare', { type: 'button', onclick: () => compare(before.at(-1)!.n, r.n) }, P.compare) : null,
          revert,
          t.project.lent ? null : el('button.link.round-fork', { type: 'button', onclick: () => void fork() }, P.fork))
        : el('div.hint.round-gone', {}, r.gone ? P.gone : P.none),
      rowNote);
  };
  const gone = t.rounds.filter((r) => r.gone).map((r) => r.n);
  const p = t.project;
  // What was written of it elsewhere; a title of a letter or two would find anything.
  const about = [...p.title].length > 1 ? related(await api.desk(), p.title, (m) => m.where === 'lists' && m.at === id) : null;
  replaceOpen(el('div.card.paper.project-card.timeline-card', { role: 'dialog' },
    closeButton(),
    el('div.card-title', {}, swatch(p.color), ' ', p.title),
    el('div.hint', {}, [P.status[p.status], roundCount(p.rounds), fill(P.spent, { usd: formatUsd(p.usd) })].join(' · ')),
    t.from ? el('div.hint.timeline-from', {}, fill(P.from, { title: t.from.title, n: String(t.from.round) })) : null,
    p.lent ? el('div.hint.timeline-lent', {}, P.lent) : null,
    gone.length ? el('div.hint.timeline-gone', {}, fill(P.goneRounds, { list: gone.join(strings.app.listSeparator) })) : null,
    el('label.timeline-due', {}, strings.ui.projectDue.label, ' ', due, ' ', dueSaid),
    note,
    el('div.timeline-scroll', { tabindex: 0 },
      listBlock(api, id, p.title, t.rounds.at(-1)?.commission),
      briefBlock(api, id, t.brief, again),
      about,
      el('ol.timeline', {}, ...[...t.rounds].reverse().map(row))),
    el('div.actions', {},
      el('button.timeline-archive', { type: 'button', onclick: async () => { await api.archiveProject(id, !p.archived); void showProjects(api); } }, p.archived ? P.unarchive : P.archive),
      el('button.default.timeline-back', { type: 'button', onclick: () => void showProjects(api) }, P.back)),
  ));
}

/**
 * The blackboard doubles as the project board when nothing is chalked on it: a little card for each project, in its
 * colour, the latest touched first. Hidden while there is a plan on it (main.ts).
 */
export function renderPins(rows: ProjectRow[]) {
  let pins = document.getElementById('board-pins');
  if (!pins) {
    pins = el('div.board-pins', { id: 'board-pins', 'aria-hidden': 'true' });
    layer().append(pins);
  }
  pins.replaceChildren(...rows.filter((p) => !p.archived).slice(0, PINS).map((p) =>
    el('span.pin-card', { style: `background:${projectColor(p.color)}`, title: p.title }, el('span.pin-head'), el('span.pin-line'), el('span.pin-line.short'))));
}
