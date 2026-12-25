import { strings } from '../../shared/i18n';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

const L = strings.ui.lightUp;

/** The old angler holds out the matches (plan-2.1.md K250): would you light the lamps this evening? */
export function showLightUp(yes: () => void) {
  replaceOpen(el('div.card.paper.light-up-card', { role: 'dialog', 'aria-label': L.title }, closeButton(), el('div.card-title', {}, L.title),
    ...L.lines.map((l) => el('p', {}, l)),
    el('div.actions', {}, el('button', { type: 'button', onclick: () => closePanel() }, L.no), el('button.default', { type: 'button', onclick: () => { closePanel(); yes(); } }, L.yes))));
}
