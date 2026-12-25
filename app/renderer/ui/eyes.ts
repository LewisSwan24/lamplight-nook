import { fill, strings } from '../../shared/i18n';
import { el } from './dom';
import { closePanel, replaceOpen } from './panels';

const E = strings.ui.eyes;
const LOOK_SECS = 20;

/** Look up for a while (plan-2.1.md K114): twenty seconds go by on the card, and it closes by itself. Never over a card that is open. */
export function showEyes(minutes: number) {
  if (document.querySelector('#ui > .card, #ui > form.card, .backdrop')) return;
  let left = LOOK_SECS;
  const count = el('div.eyes-count', { role: 'timer' }, String(left));
  const card = el('div.card.paper.eyes-card', { role: 'dialog' }, el('div.card-title', {}, E.title), el('p', {}, fill(E.words, { n: String(minutes) })), count,
    el('div.actions', {}, el('button.default', { type: 'button', onclick: () => closePanel() }, E.skip)));
  const tick = setInterval(() => {
    if (!card.isConnected) return clearInterval(tick);
    count.textContent = String(--left);
    if (left > 0) return;
    clearInterval(tick);
    closePanel();
  }, 1000);
  replaceOpen(card);
}
