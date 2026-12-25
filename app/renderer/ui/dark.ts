import { DARK_CARDS, PAPERS } from '../../shared/comfort';
import { strings } from '../../shared/i18n';
import type { LamplightApi, Settings } from '../../shared/types';
import { el } from './dom';

/** The paper the cards are on (plan-2.1.md K129). */
export function paperRow(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  const C = strings.ui.comfort;
  const buttons = PAPERS.map((p) => el('button', { type: 'button', 'aria-pressed': String(p === settings.paper), onclick: async () => {
    changed(await api.saveSettings({ paper: p }));
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(PAPERS[i] === p)));
  } }, el('i.paper-swatch', { 'data-tone': p, 'aria-hidden': 'true' }), C.papers[p]));
  return el('section', {}, el('h4', {}, C.paper), el('div.pick-row', { role: 'group', 'aria-label': C.paper }, ...buttons));
}

/** Cards on dark paper (plan-2.1.md K73), in the settings. */
export function darkRow(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  const C = strings.ui.comfort;
  const buttons = DARK_CARDS.map((d) => el('button', { type: 'button', 'aria-pressed': String(d === settings.darkCards), onclick: async () => {
    changed(await api.saveSettings({ darkCards: d }));
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(DARK_CARDS[i] === d)));
  } }, C.darks[d]));
  return el('section', {}, el('h4', {}, C.dark), el('div.pick-row', { role: 'group', 'aria-label': C.dark }, ...buttons), settings.contrast ? el('div.hint', {}, C.darkContrast) : null);
}
