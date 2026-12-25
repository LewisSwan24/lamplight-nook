import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { Answers } from './kept';
import { handIn } from './picks';
import { withPortrait } from './portraits';

const V = strings.ui.lookOver;
/** What was said of each work. */
const said = new Answers<{ good: string; changes: string[] }>('look');

/** Asking Iris how a finished work looks (plan-2.1.md K237): she sees its picture, and what she would change can be ticked and handed in as a round. */
export function lookOver(api: LamplightApi, work: { id: string; title: string }): HTMLElement {
  const box = el('div.look-over', { 'aria-live': 'polite' });
  const ask = async () => {
    box.replaceChildren(el('p.hint', {}, V.looking));
    const r = await api.lookOver(work.id).catch(() => ({ end: 'trouble' as const }));
    if ('end' in r) return box.replaceChildren(el('p.hint', {}, V.end[r.end]), open(V.again));
    said.set(work.id, r);
    draw();
  };
  const open = (label: string) => el('span', {}, el('button.link', { type: 'button', onclick: () => void ask() }, label), ' ', el('span.hint', {}, V.cost));
  const draw = () => {
    const r = said.get(work.id);
    if (!r) return box.replaceChildren(open(V.ask));
    const ticks = r.changes.map((text) => ({ text, tick: el('input', { type: 'checkbox', checked: true }) as HTMLInputElement }));
    box.replaceChildren(said.note(work.id, () => void ask()) ?? '', withPortrait('qingdai', 'calm', el('div', {}, r.good), r.changes.length ? el('div', {}, V.would) : el('div', {}, V.fine)),
      ...ticks.map((t) => el('label.toggle', {}, t.tick, t.text)),
      el('div', {}, r.changes.length ? el('button', { type: 'button', onclick: () => {
        const list = ticks.filter((t) => t.tick.checked).map((t, i) => `${i + 1}. ${t.text}`);
        if (list.length) handIn(work.id, work.title, fill(V.want, { list: list.join('\n') }), () => said.delete(work.id));
      } }, V.go) : null, ' ', open(V.again)));
  };
  draw();
  return box;
}
