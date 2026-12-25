import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, Work } from '../../shared/types';
import { el } from './dom';
import { byHand, checkedLines, closeButton, replaceOpen } from './panels';
import { showPeek } from './peek';
import { handIn } from './picks';
import { withPortrait } from './portraits';
import { workIconEl } from './shelf';

const S = strings.ui.shelfCheck;

/** Every work on the shelf looked over by the shop itself (plan-2.1.md K247): the ones with something to put right, each a click from a round. */
export async function showShelfCheck(api: LamplightApi, works: Work[], back: () => void) {
  const body = el('div.card-scroll', { 'aria-live': 'polite' }, el('p.hint', {}, S.looking));
  replaceOpen(el('div.card.paper.shelf-check-card', { role: 'dialog', 'aria-label': S.title }, closeButton(),
    withPortrait('laoshi', 'calm', el('div.card-title', {}, S.title), el('div', {}, S.about)), body,
    el('div.actions', {}, el('button', { type: 'button', onclick: back }, S.back))));
  const found = await api.checkShelf();
  if (!body.isConnected) return;
  const rows = found.flatMap((f) => { const w = works.find((x) => x.id === f.id); const lines = checkedLines(f.checked.filter((c) => c.kind !== 'big')); return w && lines.length ? [{ w, lines, own: byHand(f.checked) }] : []; });
  if (!rows.length) return body.replaceChildren(el('p', {}, S.fine));
  body.replaceChildren(el('p', {}, fill(S.some, { n: String(rows.length) })), el('ul.shelf-check', {}, ...rows.map(({ w, lines, own }) => el('li', {},
    el('div', {}, workIconEl(w.icon), ' ', el('b', {}, w.title), ' ', el('span.hint', {}, w.date)),
    el('ul', {}, ...lines.map((l) => el('li', {}, l))),
    el('button.link', { type: 'button', onclick: () => void api.openWork(w.id) }, strings.ui.shelf.open), ' ',
    ...(own ? [el('button.link', { type: 'button', onclick: () => void showPeek(api, [w], 0, () => void showShelfCheck(api, works, back)) }, strings.ui.checkup.own), ' '] : []),
    el('button.link', { type: 'button', onclick: () => handIn(w.id, w.title, `${strings.ui.checkup.ask}\n${lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`, () => {}) }, strings.ui.checkup.go)))));
}
