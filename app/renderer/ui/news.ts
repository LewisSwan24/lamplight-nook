import { strings } from '../../shared/i18n';
import { el } from './dom';
import type { FinderThing } from './finder';
import { closeButton, closePanel, replaceOpen } from './panels';

/** What this version brought (plan-2.1.md K315): a dozen things worth a look, each a click away. */
export const NEWS = '2.1';
const N = strings.ui.news;

export function showNews(acts: readonly FinderThing[], all: () => void) {
  const go = (id: string) => acts.find((a) => a.id === id);
  replaceOpen(el('div.card.paper.news-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, N.title), el('p.hint', {}, N.about),
    el('div.card-scroll', {}, el('ul.news-list', {}, ...N.items.map((x) => {
      const act = x.act ? go(x.act) : undefined;
      return el('li', {}, el('b', {}, x.title), el('p', {}, x.text), act ? el('button.link', { type: 'button', onclick: () => { closePanel(); act.go(); } }, N.go) : null);
    }))), el('div.actions', {}, el('button.default', { type: 'button', onclick: all }, N.all))));
}
