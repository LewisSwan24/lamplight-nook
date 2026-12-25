import { blanksOf } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import type { InboxState, LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const B = strings.ui.inbox;
const MOST = [1, 3, 5, 10, 20];

/** The folder kept an eye on (plan-2.1.md K278): which one, by which saved slip its files are made, and what came of it. */
export async function showInbox(api: LamplightApi, state?: InboxState) {
  const [s, desk] = await Promise.all([state ?? api.inbox(), api.desk()]);
  // A slip with blanks has nobody to fill them in.
  const slips = desk.slips.filter((x) => !blanksOf(x.want).length);
  const change = async (c: Parameters<LamplightApi['setInbox']>[0]) => void showInbox(api, await api.setInbox(c));
  const slip = el('select', { 'aria-label': B.slip, onchange: () => void change({ slip: slip.value }) }, el('option', { value: '' }, slips.length ? B.pickSlip : B.noSlips), ...slips.map((x) => el('option', { value: x.id }, x.name))) as HTMLSelectElement;
  slip.value = slips.some((x) => x.id === s.slip) ? s.slip : '';
  const most = el('select', { 'aria-label': B.most, onchange: () => void change({ most: Number(most.value) }) }, ...MOST.map((n) => el('option', { value: n }, fill(B.mostN, { n: String(n) })))) as HTMLSelectElement;
  most.value = String(s.most);
  const ready = Boolean(s.dir && slip.value && !s.gone);
  const on = el('input', { type: 'checkbox', checked: s.on, disabled: !ready && !s.on, onchange: () => { sfx('click'); void change({ on: on.checked }); } }) as HTMLInputElement;
  replaceOpen(el('div.card.paper.inbox-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, B.title), el('p.hint', {}, B.about),
    el('div.card-scroll', {},
      el('div', {}, el('b', {}, B.folder), ' ', el('span', {}, s.dir || B.noFolder), ' ', el('button.link', { type: 'button', onclick: async () => void showInbox(api, await api.chooseInbox()) }, s.dir ? B.other : B.choose)),
      s.gone ? el('div.hint.warn', {}, B.gone) : s.clash ? el('div.hint.warn', { role: 'alert' }, B.clash) : null,
      el('label', {}, B.slip, slip), el('label', {}, B.most, most),
      el('label.toggle', {}, on, B.on), el('div.hint', { role: 'status' }, s.on ? fill(B.running, { left: String(s.left) }) : ready ? B.ready : B.notReady),
      s.done.length ? el('details', {}, el('summary', {}, B.done), el('ul', {}, ...[...s.done].reverse().map((d) => el('li', {}, d.name, el('span.hint', {}, ` ${d.day}`))))) : null)));
}
