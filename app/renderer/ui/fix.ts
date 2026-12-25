import { fill, strings } from '../../shared/i18n';
import { el } from './dom';

const F = strings.ui.fix;
export type FixField = { key: string; label: string; value: string | number | boolean | number[]; /** What it is written in; text when not said. */ in?: 'text' | 'number' | 'date' | 'check' | 'area' | 'days'; max?: number; must?: boolean };

/**
 * "Change" on a line of a list (plan-2.1.md K409): the line turns into its own boxes, and back again. `save` answers whether it was taken;
 * the list is drawn anew by the card then.
 */
export function fixLink(name: string, fields: () => FixField[], save: (v: Record<string, unknown>) => Promise<unknown>): HTMLElement {
  const link = el('button.link', { type: 'button', 'aria-label': fill(F.of, { name }), onclick: () => {
    const li = link.closest('li')!;
    const was = Array.from(li.childNodes);
    const back = () => { li.replaceChildren(...was); link.focus(); };
    const got: Record<string, () => unknown> = {};
    const boxes = fields().map((f) => {
      if (f.in === 'days') {
        const on = new Set(f.value as number[]);
        got[f.key] = () => [...on].sort();
        return el('div.kind-chips', { role: 'group', 'aria-label': f.label }, ...strings.ui.habits.week.map((w, d) => { const b = el('button.kind-chip', { type: 'button', 'aria-pressed': String(on.has(d)), onclick: () => { if (on.has(d) ? on.size > 1 && on.delete(d) : on.add(d)) b.setAttribute('aria-pressed', String(on.has(d))); } }, w); return b; }));
      }
      const box = (f.in === 'area' ? el('textarea', { rows: 4, maxlength: f.max, 'aria-label': f.label }) : el('input', { type: f.in === 'check' ? 'checkbox' : f.in ?? 'text', maxlength: f.max, step: f.in === 'number' ? 'any' : undefined, required: f.must !== false && f.in !== 'check', 'aria-label': f.label })) as HTMLInputElement;
      if (f.in === 'check') box.checked = !!f.value; else box.value = String(f.value);
      got[f.key] = () => (f.in === 'check' ? box.checked : f.in === 'number' ? box.valueAsNumber : box.value.trim());
      return f.in === 'check' ? el('label.toggle', {}, box, f.label) : el('label.fix-box', {}, el('span.hint', {}, f.label), box);
    });
    const form = el('form.fix-form', { onkeydown: (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); back(); } } }, ...boxes, el('div.actions', {}, el('button', { type: 'button', onclick: back }, F.cancel), el('button.default', { type: 'submit' }, F.keep)));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      // Not taken, the boxes stay as they are and the card says why.
      await save(Object.fromEntries(Object.entries(got).map(([k, v]) => [k, v()])));
    });
    li.replaceChildren(form);
    form.querySelector<HTMLElement>('input, textarea, button')?.focus();
  } }, F.one);
  return link;
}
