import { strings } from '../../shared/i18n';
import { KITES, type KiteId } from '../game/kites';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

/** A kite's words (locales ui.kites). */
export type KiteWords = {
  title: string; ask: string; no: string; names: Record<KiteId, string>; strip: string; up: string; down: string; in: string;
  flying: string; higher: string; lower: string; top: string; bottom: string; taken: string; grounded: string; first: string; again: string;
};
export const kiteWords = () => (strings.ui as unknown as { kites: KiteWords }).kites;

/** On the bridge on a spring day (plan-2.0.md J44): which of the three kites to fly. `pick` is called with it. */
export function showKiteOffer(pick: (kite: KiteId) => void) {
  const K = kiteWords();
  replaceOpen(el('div.card.paper.kite-offer', {},
    closeButton(),
    el('div.card-title', {}, K.title),
    el('p.ride-say', {}, K.ask),
    el('div.ride-buttons', {},
      ...KITES.map((kite) => el(`button.kite-pick.kite-${kite}`, { type: 'button', 'data-kite': kite, onclick: () => { closePanel(); pick(kite); } }, K.names[kite])),
      el('button.kite-no', { type: 'button', onclick: () => closePanel() }, K.no))));
}

/** The strip under the picture while a kite is up: its name, higher, lower and take it in. */
export function kiteStrip(on: { up: () => void; down: () => void; take: () => void }) {
  const name = el('span.kite-name', {});
  const up = el('button.kite-up', { type: 'button', onclick: on.up });
  const down = el('button.kite-down', { type: 'button', onclick: on.down });
  const take = el('button.kite-in', { type: 'button', onclick: on.take });
  const strip = el('div.kite-strip.paper', { hidden: true }, name, up, down, take);
  return {
    strip,
    show(kite: KiteId) {
      const K = kiteWords();
      name.textContent = `${K.strip} · ${K.names[kite]}`;
      up.textContent = K.up;
      down.textContent = K.down;
      take.textContent = K.in;
      strip.hidden = false;
    },
    hide() {
      strip.hidden = true;
    },
  };
}
