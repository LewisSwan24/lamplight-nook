import { strings } from '../../shared/i18n';
import type { LamplightApi, ShareFormat, ShareOptions } from '../../shared/types';
import { el } from './dom';

const S = strings.ui.sendOut;
export type SendOut = Pick<LamplightApi, 'shareOptions' | 'prepareWork' | 'copyWork' | 'dragWork'>;

/** A finished work straight into a message (D41): copied as a file to be pasted, or dragged there. `named`: what the file is called, once that is known. */
export function sendRow(api: SendOut, id: string, options: ShareOptions, named: (file: string) => void = () => {}): HTMLElement {
  let as = options.last ?? options.formats[0];
  const said = el('span.hint', { role: 'status' });
  const drag = el('span.send-drag', { title: S.dragHint }, S.drag);
  drag.setAttribute('draggable', 'true');
  /** Made as the pointer comes near, since a drag cannot wait for it. */
  const prepare = async () => {
    const name = await api.prepareWork(id, as);
    if (name) named(name); else said.textContent = S.nothing;
    return name;
  };
  const near = () => { if (!drag.dataset.ready) { drag.dataset.ready = 'no'; void prepare().then((name) => { drag.dataset.ready = name ? 'yes' : ''; }); } };
  drag.addEventListener('pointerenter', near);
  drag.addEventListener('pointerleave', () => { if (drag.dataset.ready === 'yes') drag.dataset.ready = ''; });
  drag.addEventListener('dragstart', (e) => { e.preventDefault(); if (drag.dataset.ready !== 'yes') { said.textContent = S.wait; return; } api.dragWork(id, as); said.textContent = ''; });
  const copy = el('button.send-copy', { type: 'button', onclick: async () => {
    copy.disabled = true;
    said.textContent = S.making;
    const done = await api.copyWork(id, as);
    copy.disabled = false;
    said.textContent = done ? S.copied : S.failed;
  } }, S.copy) as HTMLButtonElement;
  const pick = el('select', { 'aria-label': S.as, onchange: () => { as = pick.value as ShareFormat; drag.dataset.ready = ''; said.textContent = ''; void prepare(); } }, ...options.formats.map((f) => el('option', { value: f, selected: f === as }, S.kinds[f]))) as HTMLSelectElement;
  return el('div.send-row', { role: 'group', 'aria-label': S.title }, el('span', {}, S.title), options.formats.length > 1 ? pick : null, copy, drag, said);
}
