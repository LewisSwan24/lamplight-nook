import type { Desk, DeskChange } from '../../shared/desk';
import { wordsIn } from '../../shared/decoded';
import { fill, locale, strings } from '../../shared/i18n';
import { birthdayIn, EVERY, overdue, peopleNow, PERSON_CHARS, PERSON_NOTE, type Person } from '../../shared/people';
import type { LamplightApi } from '../../shared/types';
import { cardsIn, cardsOut, listedPeople, type Card } from '../../shared/vcard';
import { el } from './dom';
import { leave } from './bench';
import { showGreeting } from './greeting';
import { closeButton, replaceOpen } from './panels';
import { related } from './related';

const P = strings.ui.people;
const monthDay = (d: string) => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`2000-${d}T00:00:00Z`));
export const birthdayWords = (p: Person, left: number) => fill(left === 0 ? P.bornToday : left === 1 ? P.bornTomorrow : P.bornIn, { name: p.name, n: String(left) });

/** The people to keep up with (plan-2.1.md K136): a birthday coming or a long while gone at the top. */
export async function showPeople(api: LamplightApi, today: string) {
  let desk: Desk = await api.desk();
  let editing: Person | null = null;
  const said = el('p.hint', { role: 'status' });
  const list = el('ul.people-list');
  const change = async (c: DeskChange) => {
    const next = await api.changeDesk(c);
    said.textContent = next ? '' : P.full;
    if (next) { desk = next; draw(); }
    return next;
  };
  const lastWords = (p: Person) => {
    if (!p.last) return P.never;
    const n = Math.round((Date.parse(today) - Date.parse(p.last)) / 86_400_000);
    return n <= 0 ? P.lastToday : fill(P.lastAgo, { n: String(n) });
  };
  const row = (p: Person) => {
    const born = birthdayIn(p, today);
    const late = overdue(p, today);
    return el(`li${(born !== null && born <= 7) || (late !== null && late >= 0) ? '.now' : ''}`, {},
      el('div', {}, el('b', {}, p.name), el('span.hint', {}, [lastWords(p), p.born ? (born !== null && born <= 7 ? birthdayWords(p, born) : fill(P.bornOn, { day: monthDay(p.born) })) : '', late !== null && late >= 0 ? P.due : ''].filter(Boolean).join(' \u00B7 ')), p.note ? el('p', {}, p.note) : null),
      // What they have from you (plan-2.1.md K268).
      desk.given.some((g) => g.person === p.id) ? el('details.person-given', {}, el('summary', {}, fill(strings.ui.given.has, { n: String(desk.given.filter((g) => g.person === p.id).length) })),
        el('ul', {}, ...desk.given.filter((g) => g.person === p.id).reverse().map((g) => el('li', {}, el('button.link', { type: 'button', onclick: () => void api.openWork(g.work) }, g.title), el('span.hint', {}, ` ${g.day}`))))) : null,
      // A birthday soon: a card for it. One further off: a word a week before (plan-2.1.md K434).
      born === null ? null : born <= 7 ? el('button', { type: 'button', 'aria-label': fill(P.cardFor, { name: p.name }), onclick: async () => { const { name } = await api.getSettings(); leave(); showGreeting(api, { to: p.name, from: name, words: strings.ui.greeting.starts[0], pattern: 'balloons' }); } }, strings.ui.greeting.title)
        : desk.notes.some((n) => !n.done && n.text === fill(P.giftNote, { name: p.name })) ? null
          : el('button.link', { type: 'button', 'aria-label': `${p.name} ${P.giftAsk}`, onclick: async () => { const day = new Date(Date.parse(`${today}T00:00:00Z`) + (born - 7) * 86_400_000).toISOString().slice(0, 10); if (await change({ do: 'addNote', text: fill(P.giftNote, { name: p.name }), due: day })) said.textContent = fill(P.giftOn, { day: monthDay(day.slice(5)) }); } }, P.giftAsk),
      related(desk, p.name, (m) => m.where === 'people'),
      p.last === today ? null : el('button', { type: 'button', 'aria-label': fill(P.spokeTo, { name: p.name }), onclick: () => void change({ do: 'sawPerson', id: p.id }) }, P.spoke),
      el('button.link', { type: 'button', 'aria-label': fill(P.editOne, { name: p.name }), onclick: () => edit(p) }, P.edit),
      el('button.link', { type: 'button', 'aria-label': fill(P.dropOne, { name: p.name }), onclick: () => void change({ do: 'dropPerson', id: p.id }) }, P.drop));
  };
  const draw = () => list.replaceChildren(...(desk.people.length ? peopleNow(desk.people, today, locale()).map(row) : [el('li.hint', {}, P.none)]));

  const name = el('input', { type: 'text', maxlength: PERSON_CHARS, required: true, placeholder: P.name, 'aria-label': P.name }) as HTMLInputElement;
  const pick = (label: string, names: [string, string][]) => el('select', { 'aria-label': label }, ...names.map(([v, n]) => el('option', { value: v }, n))) as HTMLSelectElement;
  const month = pick(P.bornMonth, [['', P.noBorn], ...Array.from({ length: 12 }, (_, i): [string, string] => [String(i + 1).padStart(2, '0'), new Intl.DateTimeFormat(locale(), { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, i, 1)))])]);
  const day = pick(P.bornDay, Array.from({ length: 31 }, (_, i): [string, string] => [String(i + 1).padStart(2, '0'), String(i + 1)]));
  // Only the days the month has; the year is nobody's business.
  const days = () => { day.hidden = !month.value; Array.from(day.options).forEach((o, i) => (o.hidden = o.disabled = i >= new Date(Date.UTC(2000, Number(month.value || 1), 0)).getUTCDate())); if (day.selectedOptions[0]?.disabled) day.value = '01'; };
  month.addEventListener('change', days);
  const every = pick(P.every, EVERY.map((e, i): [string, string] => [String(e), P.everyOf[i]]));
  const note = el('input', { type: 'text', maxlength: PERSON_NOTE, placeholder: P.note, 'aria-label': P.note }) as HTMLInputElement;
  const add = el('button.default', { type: 'submit' }, P.add);
  const form = el('form.people-form', {}, name, el('label', {}, P.born, month, day), el('label', {}, P.every, every), note, add);
  const clear = () => { editing = null; name.value = note.value = month.value = ''; every.value = '0'; add.textContent = P.add; days(); };
  const edit = (p: Person) => { editing = p; name.value = p.name; note.value = p.note ?? ''; month.value = p.born?.slice(0, 2) ?? ''; day.value = p.born?.slice(3) ?? '01'; every.value = String(p.every); add.textContent = P.keep; days(); name.focus(); };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!await change({ do: 'keepPerson', id: editing?.id, name: name.value, born: month.value ? `${month.value}-${day.value}` : undefined, every: Number(every.value), note: note.value })) return;
    clear();
    name.focus();
  });
  // Names and birthdays out of a phone's address book (plan-2.1.md K336): read here, and only those ticked are kept.
  const file = el('input', { type: 'file', accept: '.vcf,text/vcard', hidden: true }) as HTMLInputElement;
  const found = el('div.people-found', { 'aria-live': 'polite' });
  file.addEventListener('change', async () => {
    const from = file.files?.[0];
    if (!from) return;
    const has = new Set(desk.people.map((p) => p.name));
    const cards = from.size > 20_000_000 ? [] : cardsIn(await wordsIn(from)).filter((c) => !has.has(c.name));
    file.value = '';
    said.textContent = cards.length ? '' : P.cardsNone;
    if (!cards.length) return found.replaceChildren();
    offer(cards, P.cardsFound, (c) => !!c.born);
  });
  /** People found somewhere, to be ticked and taken. */
  function offer(cards: readonly Card[], words: string, on: (c: Card) => boolean) {
    const ticks = cards.map((c) => el('input', { type: 'checkbox', checked: on(c) }) as HTMLInputElement);
    found.replaceChildren(el('p.hint', {}, fill(words, { n: String(cards.length) })),
      el('div.tick-list.people-cards', {}, ...cards.map((c, i) => el('label.toggle', {}, ticks[i], c.name, c.born || c.note ? el('span.hint', {}, ` ${[c.born ? monthDay(c.born) : '', [...(c.note ?? '')].slice(0, 40).join('')].filter(Boolean).join(' \u00B7 ')}`) : null))),
      el('button', { type: 'button', onclick: async () => {
        let n = 0;
        for (const [i, c] of cards.entries()) {
          if (!ticks[i].checked) continue;
          if (!await change({ do: 'keepPerson', name: c.name, born: c.born, every: 0, note: c.note })) break;
          n++;
        }
        found.replaceChildren();
        if (n) said.textContent = fill(P.cardsTaken, { n: String(n) });
      } }, P.cardsTake), ' ', el('button.link', { type: 'button', onclick: () => found.replaceChildren() }, P.cardsLeave));
  }
  // A list of names and birthdays pasted where one name goes (plan-2.1.md K524).
  name.addEventListener('paste', (e) => {
    const text = e.clipboardData?.getData('text') ?? '';
    if (editing || !text.trim().includes('\n')) return;
    const all = listedPeople(text);
    if (all.length < 2) return;
    e.preventDefault();
    const has = new Set(desk.people.map((p) => p.name));
    const fresh = all.filter((c) => !has.has(c.name));
    said.textContent = fresh.length ? '' : P.listNone;
    if (fresh.length) offer(fresh, P.listFound, () => true); else found.replaceChildren();
  });
  const cards = el('div.people-files', {}, el('button.link', { type: 'button', onclick: () => file.click() }, P.cardsIn), ' ',
    el('button.link', { type: 'button', onclick: async () => { if (!desk.people.length) said.textContent = P.none; else if (await api.saveText(cardsOut(desk.people), P.title, 'vcf')) said.textContent = strings.ui.picture.saved; } }, P.cardsOut), file);
  clear();
  draw();
  replaceOpen(el('div.card.paper.people-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title), el('div.card-scroll', {}, list, found), form, cards, said));
}
