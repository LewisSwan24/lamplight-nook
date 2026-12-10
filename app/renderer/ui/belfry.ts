import { strings } from '../../shared/i18n';
import type { BelfryStrings, Floor } from '../game/belfry';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

const words = () => (strings.ui as unknown as { belfry: BelfryStrings }).belfry;

/** The card at the clock tower's door once the scaffolding is up (plan-2.0.md J17): go in, or not now. */
export function showBelfryOffer(go: () => void) {
  const B = words();
  replaceOpen(el('div.card.paper.belfry-offer', {},
    closeButton(),
    el('p.ride-say', {}, B.offer),
    el('div.ride-buttons', {},
      el('button.primary.belfry-go', { type: 'button', onclick: () => { closePanel(); go(); } }, B.go),
      el('button.belfry-no', { type: 'button', onclick: () => closePanel() }, B.no))));
}

/**
 * The strip under the picture inside the tower: which floor, what is said, the way up, the way down and the way out.
 * The way up is gone at the bell, the way down at the door.
 */
export function belfryStrip(go: { up: () => void; down: () => void; out: () => void }) {
  const B = words();
  const where = el('span.ride-who', {});
  const line = el('span.ride-line', {});
  const up = el('button.belfry-up', { type: 'button', onclick: go.up });
  const down = el('button.belfry-down', { type: 'button', onclick: go.down });
  const out = el('button.belfry-out', { type: 'button', onclick: go.out });
  const strip = el('div.ride-strip.belfry-strip.paper', { role: 'status', hidden: true }, where, line, up, down, out);
  return {
    strip,
    show() {
      up.textContent = B.up;
      down.textContent = B.down;
      out.textContent = B.out;
      strip.hidden = false;
    },
    at(floor: Floor, text: string) {
      where.textContent = B.names[floor];
      line.textContent = text;
      up.hidden = floor === 'bell';
      down.hidden = floor === 'ground';
    },
    say(text: string) {
      line.textContent = text;
    },
    hide() {
      strip.hidden = true;
    },
    get text() {
      return line.textContent ?? '';
    },
  };
}
