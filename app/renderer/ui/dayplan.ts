import { BLOCK_CHARS, clashing, later, longOf, nowOn, fitIn, readBlocks, type Block } from '../../shared/dayplan';
import { nextItems, threeOn, type Desk, type DeskNote } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { takeLines } from './eachline';
import { fixedOn, withFixed } from '../../shared/weekly';
import { minutesWords } from './focus';
import { FOCUS_MAX, FOCUS_MIN } from '../../shared/focus';
import { planTabs } from './weekahead';
import { printDay } from './dayprint';
import { closeButton, closePanel, replaceOpen } from './panels';

const D = strings.ui.dayPlan;
const dayBy = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', weekday: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const timeNow = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const blockWords = (b: Block) => fill(D.line, { at: b.at, to: b.to, text: b.text });

/** A day hour by hour (plan-2.1.md K143): what is on stands out, two at the same time are marked, another day's can be taken over. */
export async function showDayPlan(api: LamplightApi, today: string, day = today) {
  let desk: Desk = await api.desk();
  const away = new Set((await api.projectBoard()).filter((p) => p.archived).map((p) => p.id));
  let editing: Block | null = null;
  const said = el('p.hint', { role: 'status' });
  const list = el('ul.hours-list');
  const blocks = () => desk.plan[day] ?? [];
  const keep = async (next: Block[]) => {
    const got = await api.changeDesk({ do: 'planDay', day, blocks: next });
    said.textContent = got ? '' : D.full;
    if (got) { desk = got; draw(); }
    return got;
  };
  const noted = (n: DeskNote) => el('li.hours-note', {}, el('input', { type: 'checkbox', 'aria-label': n.text, onchange: async () => { const got = await api.changeDesk({ do: 'editNote', id: n.id, done: true }); if (got) { desk = got; draw(); } } }), el('span.plan-time', {}, n.at!),
    el('div', {}, el('span', {}, n.text), el('span.hint', {}, strings.ui.notes.title)));
  const row = (b: Block, clash: boolean, on: boolean) => {
    const box = el('input', { type: 'checkbox', 'aria-label': b.text, onchange: () => void keep(blocks().map((x) => { if (x !== b) return x; const { done: _, ...rest } = x; return box.checked ? { ...rest, done: true as const } : rest; })) }) as HTMLInputElement;
    box.checked = Boolean(b.done);
    return el(`li${b.done ? '.done' : ''}${on ? '.on' : ''}`, {}, box, el('span.plan-time', {}, `${b.at}\u2013${b.to}`),
      el('div', {}, el('span', {}, b.text), el('span.hint', {}, [minutesWords(longOf(b)), b.ring ? D.rings : '', clash ? D.clash : '', on ? D.now : ''].filter(Boolean).join(' \u00B7 '))),
      day === today && !b.done && !desk.clock ? el('button.link', { type: 'button', title: D.focusHint, 'aria-label': `${D.focus} ${b.text}`, onclick: async () => { const got = await api.changeDesk({ do: 'startClock', minutes: Math.min(FOCUS_MAX, Math.max(FOCUS_MIN, longOf(b))), what: b.text, note: desk.notes.find((n) => !n.done && n.text === b.text)?.id }); if (got) closePanel(); } }, D.focus) : null,
      el('button.link', { type: 'button', 'aria-label': fill(D.editOne, { text: b.text }), onclick: () => edit(b) }, D.edit),
      el('button.link', { type: 'button', 'aria-label': fill(D.dropOne, { text: b.text }), onclick: () => void keep(blocks().filter((x) => x !== b)) }, D.drop));
  };
  const draw = () => {
    const all = blocks();
    const clash = clashing(all);
    const { now } = day === today ? nowOn(all, timeNow()) : {};
    // The nearest day before with a plan, to begin from.
    const before = Object.keys(desk.plan).filter((d) => d < day).sort().at(-1);
    // A note with an hour stands at its hour among the rest (plan-2.1.md K436); it is ticked here and stays a note.
    const timed = desk.notes.filter((n) => !n.done && n.at && n.due === day);
    const rows = [...all.map((b) => ({ at: b.at, li: () => row(b, clash.has(b), b === now) })), ...timed.map((n) => ({ at: n.at!, li: () => noted(n) }))].sort((a, b) => a.at.localeCompare(b.at));
    list.replaceChildren(...(rows.length ? rows.map((r) => r.li()) : [el('li.hint', {}, D.none, before ? el('button', { type: 'button', onclick: () => void keep(desk.plan[before].map(({ done: _, ...b }) => b)) }, fill(D.copy, { day: dayName(before) })) : null)]));
    // On another day, what comes every week is shown before the day itself has come (plan-2.1.md K363).
    const fixed = day > today ? withFixed(all, desk.weekly.list, day).length - all.length : 0;
    if (fixed) list.append(el('li.hint', {}, fill(strings.ui.weekly.here, { list: fixedOn(desk.weekly.list, day).map(blockWords).join(strings.app.listSeparator) }), el('button', { type: 'button', onclick: () => void keep(withFixed(all, desk.weekly.list, day)) }, strings.ui.weekly.putIn)));
    // What is to do that day and has no hour yet: one by one, or all of it into the gaps (plan-2.1.md K420).
    const has = new Set(all.map((b) => b.text));
    const loose = [...new Set([...(day === today ? threeOn(desk.three, today).items.filter((t) => t.text && !t.done).map((t) => t.text) : []), ...desk.notes.filter((n) => !n.done && n.due && !n.at && (day === today ? n.due <= day : n.due === day)).map((n) => [...n.text].slice(0, BLOCK_CHARS).join(''))])].filter((t) => !has.has(t)).slice(0, 12);
    const next = later(`${timeNow().slice(0, 2)}:00`, timeNow().slice(3) < '30' ? 30 : 60);
    // A project's next thing can be picked, but is not put in with the rest: nobody said it is for today.
    const more = day === today ? nextItems(desk, away).map((t) => [...t].slice(0, BLOCK_CHARS).join('')).filter((t) => !has.has(t) && !loose.includes(t)) : [];
    waiting.replaceChildren(...(loose.length || more.length ? [el('span.hint', {}, D.loose), ...[...loose, ...more].map((t) => el('button.try-chip', { type: 'button', onclick: () => { text.value = t; from.focus(); } }, t)),
      !loose.length ? '' : el('button.link', { type: 'button', onclick: async () => { const kept = timed.map((n) => ({ at: n.at!, to: later(n.at!, 30), text: n.text })); const made = fitIn([...all, ...kept], loose, day === today ? next : '09:00', 30).filter((b) => !kept.includes(b)); const n = made.length - all.length; if (n && await keep(made)) ready(); said.textContent = n === loose.length ? fill(D.fitted, { n: String(n) }) : fill(D.fittedSome, { n: String(n), left: String(loose.length - n) }); } }, D.fit)] : []));
    known.replaceChildren(...[...new Set([...(day === today ? threeOn(desk.three, today).items.filter((t) => t.text && !t.done).map((t) => t.text) : []), ...desk.notes.filter((n) => !n.done).map((n) => n.text), ...Object.values(desk.plan).flat().map((b) => b.text)])].slice(0, 60).map((v) => el('option', { value: v })));
  };
  const known = el('datalist', { id: 'plan-known' });
  const waiting = el('div.try-row');
  const from = el('input', { type: 'time', required: true, 'aria-label': D.from }) as HTMLInputElement;
  const to = el('input', { type: 'time', required: true, 'aria-label': D.to }) as HTMLInputElement;
  const text = el('input', { type: 'text', maxlength: BLOCK_CHARS, required: true, placeholder: D.what, 'aria-label': D.what, list: 'plan-known' }) as HTMLInputElement;
  const ring = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const add = el('button.default', { type: 'submit' }, D.add);
  /** The next one starts where the last ends; the first at the coming half hour, or at nine on another day. */
  const ready = () => {
    editing = null;
    const end = blocks().at(-1)?.to;
    const half = timeNow();
    from.value = end ?? (day === today ? later(`${half.slice(0, 2)}:00`, half.slice(3) < '30' ? 30 : 60) : '09:00');
    to.value = later(from.value, 60);
    text.value = '';
    add.textContent = D.add;
  };
  const edit = (b: Block) => { editing = b; from.value = b.at; to.value = b.to; text.value = b.text; ring.checked = Boolean(b.ring); add.textContent = D.keep; text.focus(); };
  let was = '';
  from.addEventListener('focus', () => (was = from.value));
  // Moving the start moves the end with it.
  from.addEventListener('change', () => { if (from.value && was && to.value > was) to.value = later(from.value, longOf({ at: was, to: to.value, text: '' })); was = from.value; });
  const form = el('form.plan-form', {}, from, el('span', {}, '\u2013'), to, text, known, el('label.toggle', {}, ring, D.ring), add);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = { at: from.value, to: to.value, text: text.value, ...(ring.checked ? { ring: true as const } : {}), ...(editing?.done ? { done: true as const } : {}) };
    if (!readBlocks([b]).length) return void (said.textContent = D.backwards);
    if (!await keep([...blocks().filter((x) => x !== editing), b])) return;
    ready();
    text.focus();
  });
  const go = (by: number) => void showDayPlan(api, today, dayBy(day, by));
  draw();
  ready();
  replaceOpen(el('div.card.paper.plan-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, D.title), planTabs(api, today, () => day, 'one'),
    el('div.peek-turn', {}, el('button.peek-step', { type: 'button', 'aria-label': D.before, onclick: () => go(-1) }, '\u2190'), el('b', {}, day === today ? fill(D.today, { day: dayName(day) }) : dayName(day)), el('button.peek-step', { type: 'button', 'aria-label': D.after, onclick: () => go(1) }, '\u2192')),
    el('div.card-scroll', {}, list, waiting, form, takeLines(api, text, 'plan', today, async (c) => { const got = await api.changeDesk(c); if (got) { desk = got; draw(); ready(); } return got; }, () => day)), said,
    el('div.actions', {}, el('button.link', { type: 'button', onclick: async () => { if (await printDay(api, day)) said.textContent = strings.ui.picture.saved; } }, D.print))));
  text.focus();
}
