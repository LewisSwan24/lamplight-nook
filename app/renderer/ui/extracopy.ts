import { strings } from '../../shared/i18n';
import type { ExtraCopyView, LamplightApi } from '../../shared/types';
import { el } from './dom';

const X = strings.ui.extraCopy;

/** A second copy of every finished work (plan-2.1.md K112), in the settings by the shop's own backup. */
export function extraCopyRow(api: LamplightApi): HTMLElement {
  const box = el('div.backup-row');
  const draw = (v: ExtraCopyView) => {
    const on = el('input', { type: 'checkbox', checked: v.on, disabled: !v.dir, onchange: async () => draw(await api.setExtraCopy(on.checked)) }) as HTMLInputElement;
    box.replaceChildren(el('div.hint', {}, X.about), v.dir ? el('div.backup-dir', {}, v.dir) : '',
      el('div.actions', {}, el('button.sticker', { type: 'button', onclick: async () => { const next = await api.chooseExtraFolder(); if (next) draw(next); } }, v.dir ? X.other : X.choose), el('label.toggle', {}, on, X.on)),
      el('div.hint', { role: 'status' }, v.failed ? X.failed : ''));
  };
  void api.extraCopyView().then(draw);
  return box;
}
