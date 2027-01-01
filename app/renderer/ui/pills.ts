import type { Desk, DeskChange } from '../../shared/desk';
import { dateFormat, fill, strings } from '../../shared/i18n';
import { daysLeft, DOSE_CHARS, goesOn, ofDay, PILL_CHARS, pillWords, readPill, record, runsOut, TIMES_MOST, type Pill } from '../../shared/pills';
import { pillSheet } from '../../shared/pillsheet';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const P = strings.ui.pills;
const clock = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const dayName = (day: string) => dateFormat({ month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
/** The hours most labels mean by so many times a day; each is put right by hand. */
const HOURS: Record<number, string[]> = { 1: ['08:00'], 2: ['08:00', '20:00'], 3: ['08:00', '13:00', '19:00'], 4: ['08:00', '12:00', '16:00', '20:00'], 5: ['07:00', '11:00', '15:00', '19:00', '22:00'], 6: ['06:00', '10:00', '14:00', '18:00', '21:00', '23:00'] };
/** For the list of what waits: what is due by now and not ticked, or what is nearly gone. */
export function pillsWait(all: readonly Pill[], today: string, now = clock()): string | null {
  const due = ofDay(all, today).filter((x) => !x.when && x.at <= now);
  if (due.length) return fill(due.length > 1 ? P.waitMore : P.wait, { at: due[0].at, name: pillWords(due[0].pill), n: String(due.length) });
  const low = all.find((p) => runsOut(p, today));
  return low ? fill(P.waitLow, { name: [low.who, low.name].filter(Boolean).join(' '), n: String(daysLeft(low)) }) : null;
}

/** What is to be taken every day, copied off the label, and whether it has been (D4). */
export async function showPills(api: LamplightApi, today: string, synced: (desk: Desk) => void) {
  let all = (await api.desk()).pills;
  let editing: Pill | null = null;
  const said = el('p.hint', { role: 'status' }, P.about);
  const lists = el('div');
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); if (desk) { synced(desk); all = desk.pills; draw(); } return desk; };
  const draw = () => {
    const now = clock();
    const day = ofDay(all, today);
    lists.replaceChildren(...(day.length ? [el('h4', {}, P.today), el('ul.pill-day', {}, ...day.map(({ pill, at, when }) => el(when ? 'li.done' : at <= now ? 'li.due' : 'li', {},
      el('span.booking-at', {}, at), el('div', {}, el('b', {}, pill.who ? `${pill.who} ${pill.name}` : pill.name), pill.dose ? ` ${pill.dose}` : ''),
      when ? el('span.hint', {}, fill(P.taken, { when })) : null,
      el(when ? 'button.link' : 'button', { type: 'button', 'aria-label': fill(when ? P.untakeOne : P.takeOne, { at, name: pill.name }), onclick: async () => {
        if (await change(when ? { do: 'untakePill', id: pill.id, at } : { do: 'takePill', id: pill.id, at, when: clock() }) && !when) sfx('success');
      } }, when ? P.untake : P.take))))] : []),
    ...(all.length ? [el('h4', {}, P.all), el('ul.pill-all', {}, ...all.map((p) => {
      const days = daysLeft(p);
      return el('li', {}, el('div', {}, el('b', {}, p.who ? `${p.who} ${p.name}` : p.name), p.dose ? ` ${p.dose}` : '', el(runsOut(p, today) ? 'div.hint.low' : 'div.hint', {}, [p.at.join(' '), !goesOn(p, today) ? P.over : p.until ? fill(P.untilDay, { day: dayName(p.until) }) : '', days === null ? '' : fill(P.lasts, { left: String(p.left), n: String(days) })].filter(Boolean).join(' \u00B7 '))),
        runsOut(p, today) ? el('button', { type: 'button', 'aria-label': fill(P.buyOne, { name: p.name }), onclick: async () => { said.textContent = await change({ do: 'addBuy', texts: [p.name] }) ? fill(P.bought, { name: p.name }) : strings.ui.buying.full; } }, P.buy) : null,
        el('button.link', { type: 'button', 'aria-label': fill(P.copyOne, { name: p.name }), onclick: async () => { await api.copyText([pillWords(p), p.at.join('  '), '', ...record(p, today, 28)].join('\n')); said.textContent = P.copied; } }, P.copy),
        el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.editOne, { name: p.name }), onclick: () => edit(p) }, strings.ui.things.edit),
        el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: p.name }), onclick: () => void change({ do: 'dropPill', id: p.id }) }, strings.ui.things.drop));
    })), ...(all.some((p) => goesOn(p, today)) ? [el('div.actions', {}, el('button', { type: 'button', onclick: async () => { if (await api.printPage(pillSheet(all, today), P.sheet)) { said.textContent = P.sheetSaid; sfx('success'); } } }, P.sheetMake))] : [])] : [el('p.hint', {}, P.none)]));
  };
  const box = (type: string, label: string, more: Record<string, unknown> = {}) => el('input', { type, 'aria-label': label, placeholder: label, title: label, ...more }) as HTMLInputElement;
  const name = box('text', P.name, { maxlength: PILL_CHARS, required: true });
  const who = box('text', P.who, { maxlength: 20 });
  const dose = box('text', P.dose, { maxlength: DOSE_CHARS });
  const left = box('number', P.left, { min: 0, step: 'any' });
  const each = box('number', P.each, { min: 0, step: 'any' });
  const until = box('date', P.until);
  const times = el('select', { 'aria-label': P.times }, ...Array.from({ length: TIMES_MOST }, (_, i) => el('option', { value: i + 1 }, fill(P.timesN, { n: String(i + 1) })))) as HTMLSelectElement;
  const hours = el('span.pill-hours');
  const setHours = (at: readonly string[]) => { times.value = String(at.length); hours.replaceChildren(...at.map((v, i) => box('time', fill(P.hourN, { n: String(i + 1) }), { value: v, required: true }))); };
  times.addEventListener('change', () => setHours(HOURS[Number(times.value)]));
  const add = el('button.default', { type: 'submit' }, strings.ui.things.add);
  const put = (p: Partial<Pill>) => { name.value = p.name ?? ''; who.value = p.who ?? ''; dose.value = p.dose ?? ''; left.value = p.left === undefined ? '' : String(p.left); each.value = p.each && p.each !== 1 ? String(p.each) : ''; until.value = p.until ?? ''; setHours(p.at ?? HOURS[1]); };
  const edit = (p: Pill) => { editing = p; put(p); add.textContent = strings.ui.things.keep; name.focus(); };
  const form = el('form.plan-form.pill-form', {}, name, who, dose, el('label', {}, times, ' ', hours), left, each, el('label', {}, P.until, ' ', until), add);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const num = (b: HTMLInputElement) => (b.value === '' ? undefined : b.valueAsNumber);
    const pill = readPill({ name: name.value, who: who.value, dose: dose.value, at: Array.from(hours.querySelectorAll('input'), (i) => i.value), until: until.value, left: num(left), each: num(each) ?? 1, taken: editing?.taken ?? [] });
    if (!pill || !await change({ do: 'keepPill', pill, ...(editing ? { id: editing.id } : {}) })) return void (said.textContent = P.full);
    said.textContent = fill(P.kept, { name: pill.name });
    editing = null;
    put({});
    add.textContent = strings.ui.things.add;
    name.focus();
  });
  put({});
  draw();
  replaceOpen(el('div.card.paper.plan-card.pill-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title), said, el('div.card-scroll', {}, lists, form, el('p.hint', {}, P.notDoctor))));
  (lists.querySelector<HTMLElement>('.due button') ?? name).focus();
}
