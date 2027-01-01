import { fill, strings } from '../../shared/i18n';
import { cardName, within } from '../../shared/pages';
import { el } from './dom';
import type { FinderThing } from './finder';
import { closeButton, closePanel, replaceOpen } from './panels';

const A = strings.ui.allThings;
const G = strings.ui.pages;

/** A thing in a shop with more than one small tool in it (shared/places.ts): a drawer pulled open, with the first of them in hand. */
export function showDrawer(name: string, ids: readonly string[], acts: readonly FinderThing[]) {
  const nameOf = (id: string) => acts.find((a) => a.id === id)?.name ?? '';
  const rows = ids.flatMap((id) => {
    const act = acts.find((a) => a.id === id);
    if (!act) return [];
    const about = (A.about as Record<string, string>)[id] ?? '';
    const pages = [...(cardName(id, '') ? [id] : []), ...within(id)].map(nameOf);
    return [el('li', {}, el('button.all-thing', { type: 'button', onclick: () => { closePanel(); (act.front ?? act.go)(); } }, el('b', {}, cardName(id, act.name)),
      el('span.hint', {}, pages.length ? fill(G.with, { about, names: pages.join(strings.app.listSeparator) }) : about)))];
  });
  replaceOpen(el('div.card.paper.drawer-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, name), el('div.card-scroll', {}, el('ul.all-things', {}, ...rows))));
  document.querySelector<HTMLElement>('.drawer-card .all-thing')?.focus();
}
