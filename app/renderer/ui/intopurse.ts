import { fill, strings } from '../../shared/i18n';
import { OUT_KINDS, PURSE_CHARS, type PurseKind } from '../../shared/purse';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { money } from './purse';

const I = strings.ui.intoPurse;

/** Money come out of another tool, put into the accounts in one go (plan-2.1.md K401): the sum and the kind can still be changed. */
export function intoPurse(api: LamplightApi, today: string, from: { sum: number; kind: PurseKind; note: string; label: string }): HTMLElement {
  const sum = el('input.gauge-num', { type: 'number', min: 0.01, step: '0.01', required: true, value: from.sum ? (from.sum / 100).toFixed(2) : '', placeholder: strings.ui.purse.sum, 'aria-label': strings.ui.purse.sum }) as HTMLInputElement;
  const kinds = OUT_KINDS.includes(from.kind as (typeof OUT_KINDS)[number]) ? OUT_KINDS : [from.kind];
  const kind = el('select', { 'aria-label': strings.ui.purse.kind }, ...kinds.map((k) => el('option', { value: k, selected: k === from.kind }, strings.ui.purse.kinds[k]))) as HTMLSelectElement;
  const form = el('form.plan-form', { 'aria-label': from.label }, el('span', {}, from.label), sum, kind, el('button', { type: 'submit' }, strings.ui.purse.add));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const n = Math.round(sum.valueAsNumber * 100);
    if (!await api.changeDesk({ do: 'keepLine', line: { day: today, sum: n, kind: kind.value as PurseKind, note: [...from.note].slice(0, PURSE_CHARS).join('') } })) return void form.append(el('span.hint', { role: 'status' }, strings.ui.purse.full));
    sfx('success');
    form.replaceChildren(el('span.hint', { role: 'status' }, fill(I.done, { sum: money(n) })));
  });
  return form;
}
