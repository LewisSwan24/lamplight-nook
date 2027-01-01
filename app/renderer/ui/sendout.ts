import { sizeWords } from '../../shared/folders';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, OnItsWay, ShareFormat, ShareOptions } from '../../shared/types';
import { el } from './dom';

const S = strings.ui.sendOut;
/** Most mail services take no more than about this much with one letter. */
const MAIL_MOST = 25_000_000;
export type SendOut = Pick<LamplightApi, 'shareOptions' | 'prepareWork' | 'copyWork' | 'dragWork'>;

/** A finished work straight into a message (D41): copied as a file to be pasted, or dragged there. `named`: what the file is called, once that is known. */
export function sendRow(api: SendOut, id: string, options: ShareOptions, named: (file: string) => void = () => {}): HTMLElement {
  let as: ShareFormat = options.last ?? options.formats[0];
  const said = el('span.hint', { role: 'status' });
  const drag = el('span.send-drag', { title: S.dragHint }, S.drag);
  drag.setAttribute('draggable', 'true');
  /** How large it is, said before it is sent and not found out from the mail that comes back. */
  const tell = (out: OnItsWay, done: string): boolean => {
    said.textContent = out === 'gone' ? S.nothing : out === 'failed' ? S.failed : fill(done, { size: sizeWords(out.size) }) + (out.size > MAIL_MOST ? S.large : '');
    return typeof out === 'object';
  };
  /** Made as the pointer comes near, since a drag cannot wait for it. */
  const prepare = async (quiet = false) => {
    const was = as, out = await api.prepareWork(id, as);
    // Another kind was picked while this one was being made: the answer is not for it.
    if (was !== as) return false;
    if (typeof out === 'object') named(out.name);
    return quiet && typeof out === 'object' || tell(out, S.ready);
  };
  const near = () => { if (!drag.dataset.ready) { drag.dataset.ready = 'no'; void prepare(true).then((ok) => { drag.dataset.ready = ok ? 'yes' : ''; }); } };
  drag.addEventListener('pointerenter', near);
  drag.addEventListener('pointerleave', () => { if (drag.dataset.ready === 'yes') drag.dataset.ready = ''; });
  drag.addEventListener('dragstart', (e) => { e.preventDefault(); if (drag.dataset.ready !== 'yes') { said.textContent = S.wait; return; } api.dragWork(id, as); said.textContent = ''; });
  const copy = el('button.send-copy', { type: 'button', onclick: async () => {
    copy.disabled = true;
    said.textContent = S.making;
    const out = await api.copyWork(id, as);
    copy.disabled = false;
    tell(out, S.copied);
  } }, S.copy) as HTMLButtonElement;
  const pick = el('select', { 'aria-label': S.as, onchange: () => { as = pick.value as ShareFormat; drag.dataset.ready = ''; said.textContent = S.making; void prepare(); } }, ...options.formats.map((f) => el('option', { value: f, selected: f === as }, S.kinds[f]))) as HTMLSelectElement;
  return el('div.send-row', { role: 'group', 'aria-label': S.title }, el('span', {}, S.title), options.formats.length > 1 ? pick : null, copy, drag, said);
}
