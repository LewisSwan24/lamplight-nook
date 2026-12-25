import { COUNT_CHARS } from '../../shared/counts';
import type { Desk } from '../../shared/desk';
import { wordsIn } from '../../shared/decoded';
import { fill, locale, strings } from '../../shared/i18n';
import { entriesIn, type Entry } from '../../shared/ics-in';
import { readFixedTimes, type Fixed } from '../../shared/weekly';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const I = strings.ui.icsIn;
const FILE_MOST = 20_000_000;
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

const same = (a: Fixed, b: Fixed) => a.at === b.at && a.days.join() === b.days.join() && a.text === readFixedTimes([b])[0]?.text;
const weekName = (d: number) => new Intl.DateTimeFormat(locale(), { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + d)));
/** "Mon, Wed 9:00-10:30, until 5 June, in the weekly times". */
const weeklyWords = (f: Fixed) => [`${f.days.map(weekName).join(strings.app.listSeparator)} ${f.at}\u2013${f.to}`, f.until ? fill(strings.ui.weekly.untilDay, { day: f.until }) : '', I.weekly];

/** The dates of the shop saved as a calendar file (`save`), and one from elsewhere, read here and nowhere else (plan-2.1.md K137): tick what to take, as notes or as days counted down to. */
export function showIcsIn(api: LamplightApi, today: string, changed: (desk: Desk) => void, save: () => void) {
  const said = el('p.hint', { role: 'status' });
  const list = el('ul.ics-list');
  const file = el('input', { type: 'file', accept: '.ics,text/calendar', 'aria-label': I.pick }) as HTMLInputElement;
  let ticks: { e: Entry; box: HTMLInputElement }[] = [];
  const mark = () => { const n = ticks.filter((t) => t.box.checked).length; for (const b of [notes, counts]) b.disabled = !n; };
  const take = async (as: 'notes' | 'counts') => {
    let n = 0;
    let desk: Desk | null = null;
    const chosen = ticks.filter((t) => t.box.checked);
    for (const { e, box } of chosen) {
      const next = await api.changeDesk(as === 'notes' && e.weekly ? { do: 'setWeekly', list: [...(await api.desk()).weekly.list, e.weekly] } : as === 'notes'
        ? { do: 'addNote', text: e.title, due: e.day, ...(e.at ? { at: e.at } : {}), ...(e.every ? { every: e.every } : {}) }
        : { do: 'addCount', name: [...e.title].slice(0, COUNT_CHARS).join(''), day: e.day, yearly: e.every === 'year' });
      if (!next || (as === 'notes' && e.weekly && !next.weekly.list.some((f) => same(f, e.weekly!)))) break;
      desk = next;
      n++;
      box.checked = false;
      box.disabled = true;
    }
    if (desk) changed(desk);
    said.textContent = fill(n < chosen.length ? I.some : I.done, { n: String(n), left: String(chosen.length - n) });
    mark();
  };
  const notes = el('button.default', { type: 'button', disabled: true, onclick: () => void take('notes') }, I.toNotes) as HTMLButtonElement;
  const counts = el('button', { type: 'button', disabled: true, onclick: () => void take('counts') }, I.toCounts) as HTMLButtonElement;
  file.addEventListener('change', async () => {
    const from = file.files?.[0];
    if (!from) return;
    const [text, desk] = [from.size > FILE_MOST ? '' : await wordsIn(from), await api.desk()];
    const all = /BEGIN:VCALENDAR/i.test(text) ? entriesIn(text, today) : null;
    // What is on the board or counted down to already is not offered twice.
    const has = new Set([...desk.notes.map((n) => `${n.text} ${n.due}`), ...desk.counts.map((c) => `${c.name} ${c.day}`)]);
    ticks = (all ?? []).map((e) => ({ e, box: el('input', { type: 'checkbox', disabled: e.weekly ? desk.weekly.list.some((f) => same(f, e.weekly!)) : has.has(`${e.title} ${e.day}`), onchange: mark }) as HTMLInputElement }));
    list.replaceChildren(...ticks.map(({ e, box }) => el('li', {}, el('label', {}, box, el('span', {}, e.title), el('span.hint', {}, [...(e.weekly ? weeklyWords(e.weekly) : [dayName(e.day), e.at, e.every ? strings.ui.icsIn.every[e.every] : '']), box.disabled ? I.has : ''].filter(Boolean).join(' \u00B7 '))))));
    said.textContent = all ? fill(all.length ? I.found : I.nothing, { n: String(all.length) }) : I.notOne;
    mark();
  });
  const every = (on: boolean) => { for (const t of ticks) if (!t.box.disabled) t.box.checked = on; mark(); };
  replaceOpen(el('div.card.paper.ics-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, I.title), el('div.actions', {}, el('button', { type: 'button', onclick: save }, strings.ui.calendarFile.save)), el('h4', {}, I.take), el('p.hint', {}, I.about), file, said, el('div.card-scroll', {}, list),
    el('div.actions', {}, el('button.link', { type: 'button', onclick: () => every(true) }, I.all), el('button.link', { type: 'button', onclick: () => every(false) }, I.none), counts, notes)));
  file.focus();
}
