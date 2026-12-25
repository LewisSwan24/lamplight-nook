import { fill, strings } from '../../shared/i18n';
import type { Work } from '../../shared/types';
import { el } from './dom';

const M = strings.ui.mergeWorks;
/** More than this and nobody could say what goes where. */
export const MERGE_MOST = 4;
let start: (works: Work[], base: Work, want: string) => void = () => {};
/** Who opens the slip, with all of them handed over. */
export const onMerge = (f: typeof start) => { start = f; };

/** Several works made into one (plan-2.1.md K275): which one it is built on, and what happens to what they both say. */
export function mergeWorks(works: Work[]): HTMLElement {
  const radio = (name: string, value: string, label: string, checked: boolean) => el('label.toggle', {}, el('input', { type: 'radio', name, value, checked }), label);
  const picked = (name: string) => form.querySelector<HTMLInputElement>(`input[name=${name}]:checked`)!.value;
  const own = el('input', { type: 'text', maxlength: 300, placeholder: M.also, 'aria-label': M.also }) as HTMLInputElement;
  const form = el('form.merge-works', {}, el('div', {}, M.base), ...works.map((w, i) => radio('merge-base', w.id, w.title, !i)),
    el('div', {}, M.clash), radio('merge-clash', 'ask', M.clashAsk, true), radio('merge-clash', 'base', M.clashBase, false), radio('merge-clash', 'new', M.clashNew, false),
    own, el('div', {}, el('button.default', { type: 'submit' }, M.go)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const base = works.find((w) => w.id === picked('merge-base'))!;
    const name = (w: Work) => fill(strings.ui.shelf.heldTitle, { title: w.title });
    start(works, base, [fill(M.want, { all: works.map(name).join(''), base: name(base) }), M.wantClash[picked('merge-clash') as 'ask' | 'base' | 'new'], own.value.trim()].filter(Boolean).join('\n'));
  });
  return form;
}
