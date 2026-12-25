import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi, LaterWork, RunInfo } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const Q = strings.ui.queue;
const P = strings.ui.projects;
let redraw = () => {};
/** The line moved: the card catches up, if it is open. */
export const refreshQueue = () => redraw();

const why = (r: RunInfo) => (r.waits === 'money' ? P.waitMoney : r.waits === 'project' ? P.waitProject : Q.waitSlot);

/** The commissions under way and the ones waiting, in the order they will be taken; any can go first (plan-2.1.md K195). */
export function showQueue(api: LamplightApi, runs: () => readonly RunInfo[], open: () => void) {
  const under = el('ul.queue-list');
  const waiting = el('ol.queue-list');
  const later = el('ul.queue-list');
  const laterTitle = el('div.hint', { hidden: true }, Q.later);
  let laters: LaterWork[] = [];
  const none = el('p.hint', {}, Q.none);
  const draw = () => {
    const now = runs().filter((r) => r.state !== 'queued');
    const line = runs().filter((r) => r.state === 'queued');
    none.hidden = now.length + line.length + laters.length > 0;
    laterTitle.hidden = !laters.length;
    later.replaceChildren(...laters.map((w) => el('li', {}, el('span', {}, w.title), el('span.hint', {}, w.skipped ? Q.skipped : new Date(w.at).toLocaleString(locale(), { month: 'short', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' })),
      el('button.link', { type: 'button', 'aria-label': fill(Q.nowOf, { title: w.title }), onclick: async () => { await api.laterNow(w.id); void load(); } }, Q.now),
      el('button.link', { type: 'button', 'aria-label': fill(Q.dropOf, { title: w.title }), onclick: async () => { await api.removeSchedule(w.id); void load(); } }, P.cancelQueued))));
    under.replaceChildren(...now.map((r) => el('li', {}, el('span', {}, r.project.title), el('span.hint', {}, r.state === 'waiting' ? P.status.waiting : P.status.running))));
    waiting.replaceChildren(...line.map((r, i) => el('li', {}, el('span', {}, r.project.title), el('span.hint', {}, why(r)),
      i ? el('button.link', { type: 'button', 'aria-label': fill(Q.firstOf, { title: r.project.title }), onclick: () => { sfx('click'); void api.firstInLine(r.run); } }, Q.first) : null,
      el('button.link', { type: 'button', 'aria-label': fill(Q.dropOf, { title: r.project.title }), onclick: () => void api.cancelCommission(r.run) }, P.cancelQueued))));
  };
  const load = async () => { laters = await api.laterList(); draw(); };
  const card = el('div.card.paper.queue-card', {}, closeButton(), el('div.card-title', {}, Q.title), none, under, waiting, laterTitle, later,
    el('div.actions', {}, el('button', { type: 'button', onclick: open }, strings.ui.run.another)));
  redraw = () => { if (card.isConnected) void load(); };
  void load();
  replaceOpen(card);
}
