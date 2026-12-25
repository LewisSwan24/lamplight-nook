import { strings } from '../../shared/i18n';
import type { LamplightApi, OfficeKind } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';

const O = strings.ui.toOffice;

/** What is in a work saved as another kind of file, to go on with by hand (plan-2.1.md K310). Made by the shop, at no cost. */
export function toOffice(api: LamplightApi, w: { id: string }, kinds: readonly OfficeKind[]): HTMLElement {
  const said = el('span.hint', { role: 'status' });
  const buttons = kinds.map((k) => {
    const b = el('button', { type: 'button', onclick: async () => {
      buttons.forEach((x) => (x.disabled = true));
      said.textContent = O.going;
      const r = await api.saveAsOffice(w.id, k).catch(() => 'failed' as const);
      buttons.forEach((x) => (x.disabled = false));
      if (r === 'saved') sfx('success');
      said.textContent = r === 'saved' ? O.saved : r === 'cancelled' ? '' : r === 'empty' ? O.empty : O.failed;
    } }, O.kinds[k]) as HTMLButtonElement;
    return b;
  });
  return el('details.ask-work', {}, el('summary', {}, O.title), el('p.hint', {}, O.about), ...buttons.flatMap((b) => [b, ' ']), said);
}
