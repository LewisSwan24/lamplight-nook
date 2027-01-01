import type { Desk, DeskChange } from '../../shared/desk';
import { daysTo } from '../../shared/dues';
import { bagFor, bagIn, byDue, homeworkIn, newOnes, readHomework, toDo, type BagItem, type Homework } from '../../shared/homework';
import { dateFormat, fill, strings } from '../../shared/i18n';
import { tellHomework } from '../../shared/tell';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const H = strings.ui.homework;
const dayName = (day: string) => dateFormat({ weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const forDay = (day: string, today: string) => { const n = daysTo(day, today); return n < 0 ? fill(H.missed, { day: dayName(day) }) : n === 0 ? H.forToday : n === 1 ? H.forTomorrow : fill(H.forDay, { day: dayName(day) }); };
const tomorrowOf = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** What goes in the bag every week, for tomorrow, as long as it is not on the list itself: ticked, it is put there. */
const withBag = (all: readonly Homework[], bag: readonly BagItem[], today: string): Homework[] => bagFor(bag, all, tomorrowOf(today)).map((h) => ({ id: '', ...h }));
/** For the list of what waits: what is still to be done for tomorrow, or before. */
export function homeworkWords(done: readonly Homework[], today: string, bag: readonly BagItem[] = []): string | null {
  const all = [...done, ...withBag(done, bag, today)];
  const near = toDo(all).filter((h) => daysTo(h.due, today) <= 1);
  const work = near.filter((h) => !h.bring);
  return work.length ? fill(H.wait, { n: String(work.length), list: [...new Set(work.map((h) => h.subject ?? h.text))].slice(0, 4).join(strings.app.listSeparator) }) : near.length ? fill(H.waitBag, { list: near.slice(0, 4).map((h) => h.text).join(strings.app.listSeparator) }) : null;
}

/** The message from school pasted in, and ticked off a thing at a time (D5). */
export async function showHomework(api: LamplightApi, today: string, synced: (desk: Desk) => void) {
  let { homework: all, schoolBag: bag } = await api.desk();
  const said = el('p.hint', { role: 'status' }, H.about);
  const lists = el('div');
  const weekly = el('ul.booking-list');
  const kept = el('details.homework-weekly', {}, el('summary'), weekly);
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); if (desk) { synced(desk); ({ homework: all, schoolBag: bag } = desk); draw(); } return desk; };
  const row = (h: Homework) => el(h.done ? 'li.done' : 'li', { 'data-id': h.id }, el('label', {}, el('input', { type: 'checkbox', checked: !!h.done, onchange: async (e: Event) => {
    const done = (e.target as HTMLInputElement).checked;
    if (h.id) await change({ do: 'tickHomework', id: h.id, done });
    else { const { id: _, ...item } = h; await change({ do: 'addHomework', items: [item], done: true }); }
    (h.id ? lists.querySelector<HTMLElement>(`[data-id="${h.id}"] input`) : Array.from(lists.querySelectorAll<HTMLElement>('.homework-bag li.done input')).at(-1))?.focus();
    if (!done) return;
    sfx('success');
    if (![...toDo(all), ...withBag(all, bag, today)].some((x) => x.due === h.due)) said.textContent = fill(H.allDone, { when: forDay(h.due, today) });
  } }), ' ', h.who ? el('span.hint', {}, `${h.who} `) : null, h.subject && !h.bring ? el('b', {}, `${h.subject} `) : null, h.text),
  h.id ? el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: h.text }), onclick: () => void change({ do: 'dropHomework', id: h.id }) }, strings.ui.things.drop) : el('span.hint', {}, H.everyWeek));
  const draw = () => {
    const days = byDue([...all, ...withBag(all, bag, today)], today);
    weekly.replaceChildren(...bag.map((b) => el('li', {}, el('div', {}, el('b', {}, b.days.map((d) => dateFormat({ weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 0, 4 + d)))).join(strings.app.listSeparator)), ` ${[b.who, b.text].filter(Boolean).join(' ')}`), el('button.link', { type: 'button', 'aria-label': fill(strings.ui.things.dropOne, { name: b.text }), onclick: () => void change({ do: 'dropBag', id: b.id }) }, strings.ui.things.drop))));
    kept.firstElementChild!.textContent = bag.length ? fill(H.bagKept, { n: String(bag.length) }) : H.bagAdd;
    lists.replaceChildren(...(days.length ? days.map(({ due, work, bring }) => el('section', {},
      el(due < today ? 'h4.booking-day.late' : 'h4.booking-day', {}, work.length ? forDay(due, today) : fill(H.bagDay, { day: daysTo(due, today) === 1 ? H.tomorrow : dayName(due) }), work.length ? el('span.hint', {}, fill(H.count, { done: String(work.filter((h) => h.done).length), n: String(work.length) })) : null,
        el('button.link', { type: 'button', 'aria-label': fill(H.tellOne, { day: dayName(due) }), onclick: async () => { await api.copyText(tellHomework(work.length ? forDay(due, today) : dayName(due), [...work, ...bring])); said.textContent = H.told; } }, H.tell)),
      work.length ? el('ul.homework-list', {}, ...work.map(row)) : null,
      bring.length ? el('div.homework-bag', {}, work.length ? el('b', {}, H.bag) : null, el('ul.homework-list', {}, ...bring.map(row))) : null)) : [el('p.hint', {}, H.none)]));
  };
  const paste = el('textarea', { rows: 4, required: true, 'aria-label': H.paste, placeholder: H.pasteHint }) as HTMLTextAreaElement;
  const who = el('input', { type: 'text', maxlength: 12, 'aria-label': H.who, placeholder: H.who }) as HTMLInputElement;
  who.value = [...all].reverse().find((h) => h.who)?.who ?? '';
  const form = el('form.homework-form', {}, paste, el('div.plan-form', {}, who, el('button.default', { type: 'submit' }, H.take)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const read = homeworkIn(paste.value, today, who.value).filter((h) => readHomework(h));
    if (!read.length) return void (said.textContent = H.unread);
    const more = newOnes(all, read);
    if (!more.length) return void (said.textContent = H.there);
    if (!await change({ do: 'addHomework', items: more })) return void (said.textContent = H.full);
    said.textContent = fill(H.took, { n: String(more.length) });
    paste.value = '';
    lists.querySelector<HTMLElement>('li:not(.done) input')?.focus();
  });
  const line = el('input', { type: 'text', maxlength: 80, 'aria-label': H.bagLine, placeholder: H.bagHint }) as HTMLInputElement;
  const more = el('form.plan-form', {}, line, el('button', { type: 'submit' }, strings.ui.things.add));
  more.addEventListener('submit', async (e) => {
    e.preventDefault();
    const read = bagIn(line.value);
    if (!read) return void (said.textContent = H.bagUnread);
    said.textContent = await change({ do: 'keepBag', ...read, who: who.value }) ? fill(H.bagSaid, { text: read.text }) : H.there;
    line.value = '';
    line.focus();
  });
  kept.append(more);
  draw();
  replaceOpen(el('div.card.paper.plan-card.homework-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, H.title), said, el('div.card-scroll', {}, lists, form, kept)));
  (lists.querySelector<HTMLElement>('li:not(.done) input') ?? paste).focus();
}
