import { fill, locale, strings } from '../../shared/i18n';
import type { Desk } from '../../shared/desk';
import { PERSON_CHARS } from '../../shared/people';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';

const G = strings.ui.given;
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** Who this work was given to, and when (plan-2.1.md K268). A name not among the people one keeps up with is added to them. */
export function givenTo(api: LamplightApi, w: { id: string; title: string }): HTMLElement {
  const list = el('ul.given');
  const said = el('span.hint', { role: 'status' });
  const names = el('datalist', { id: 'given-names' });
  const name = el('input', { type: 'text', maxlength: PERSON_CHARS, list: 'given-names', placeholder: G.who, 'aria-label': G.who, onkeydown: (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); } }) as HTMLInputElement;
  const title = el('summary', {}, G.open);
  const draw = (desk: Desk) => {
    const here = desk.given.filter((g) => g.work === w.id);
    title.textContent = here.length ? fill(G.openN, { n: String(here.length) }) : G.open;
    names.replaceChildren(...desk.people.map((p) => el('option', { value: p.name })));
    list.replaceChildren(...here.map((g) => {
      const who = desk.people.find((p) => p.id === g.person)?.name ?? '';
      return el('li', {}, fill(G.line, { who, day: dayName(g.day) }), ' ', el('button.link', { type: 'button', 'aria-label': fill(G.dropOne, { who }), onclick: async () => { const next = await api.changeDesk({ do: 'dropGiven', work: w.id, person: g.person }); if (next) draw(next); } }, G.drop));
    }));
  };
  const form = el('form.ask-row', {}, name, names, el('button', { type: 'submit' }, G.go));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const who = name.value.trim();
    if (!who) return name.focus();
    let desk: Desk | null = await api.desk();
    if (!desk.people.some((p) => p.name === who)) desk = await api.changeDesk({ do: 'keepPerson', name: who, every: 0 });
    const person = desk?.people.find((p) => p.name === who);
    const next = person && await api.changeDesk({ do: 'giveWork', work: w.id, title: w.title, person: person.id });
    if (!next) return void (said.textContent = strings.ui.people.full);
    sfx('success');
    name.value = '';
    draw(next);
  });
  void api.desk().then(draw);
  return el('details.ask-work', {}, title, list, form, said);
}
