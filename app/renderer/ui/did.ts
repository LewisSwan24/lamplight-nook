import { didAll } from '../../shared/did';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { spanTabs } from './sums3';

const D = strings.ui.did;
const SHOWN = 200;
const say = (day: string, how: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale(), { ...how, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** What was done (plan-2.1.md K110), month by month, and a box to look through it. */
export async function showDid(api: LamplightApi, today: string) {
  const [desk, { projects }] = await Promise.all([api.desk(), api.getMemory()]);
  const all = didAll(desk);
  const names = new Map(projects.map((p) => [p.id, p.title]));
  const list = el('div.card-scroll');
  const find = el('input', { type: 'search', placeholder: D.find, 'aria-label': D.find }) as HTMLInputElement;
  let most = SHOWN;
  const draw = () => {
    const q = find.value.trim().toLocaleLowerCase();
    const found = q ? all.filter((d) => `${d.text} ${names.get(d.project ?? '') ?? ''}`.toLocaleLowerCase().includes(q)) : all;
    const months = new Map<string, typeof found>();
    for (const d of found.slice(0, most)) months.set(d.day.slice(0, 7), [...(months.get(d.day.slice(0, 7)) ?? []), d]);
    list.replaceChildren(...[...months].flatMap(([month, of]) => [
      el('h4', {}, say(`${month}-01`, { year: 'numeric', month: 'long' }), ' ', el('span.hint', {}, fill(D.n, { n: String(found.filter((d) => d.day.startsWith(month)).length) }))),
      el('ul.did-list', {}, ...of.map((d) => el('li', {}, el('span.did-day', {}, say(d.day, { day: 'numeric', weekday: 'short' })), el('span', {}, d.text, d.project && names.has(d.project) ? el('span.hint', {}, ` ${names.get(d.project)}`) : null)))),
    ]), found.length > most ? el('button.link', { type: 'button', onclick: () => { most += SHOWN; draw(); } }, fill(D.more, { n: String(found.length - most) })) : '',
      found.length ? '' : el('p.hint', {}, q ? D.notFound : D.none));
  };
  find.addEventListener('input', () => { most = SHOWN; draw(); });
  draw();
  replaceOpen(el('div.card.paper.did-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, strings.ui.alsoThen.card), spanTabs(api, today, 'did', today),
    all.length ? el('p.hint', {}, fill(D.sum, { n: String(all.length), day: say(all[all.length - 1].day, { year: 'numeric', month: 'long', day: 'numeric' }) })) : null, all.length ? find : null, list));
}
