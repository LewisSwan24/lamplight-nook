import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, WordChange } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';

const W = strings.ui.ownWords;

/** The words of a work to be changed line by line (plan-2.1.md K208), at no cost. `back` shows the work again; `done` after a change. */
export function ownWords(api: LamplightApi, id: string, lines: readonly string[], back: () => void, done: () => void): HTMLElement {
  const said = el('span.hint', { role: 'status' }, W.about);
  const save = el('button.default', { type: 'button', disabled: true, onclick: () => void keep() }, W.save) as HTMLButtonElement;
  const rows = lines.map((line) => el('p', { contenteditable: 'plaintext-only', spellcheck: 'false', role: 'textbox', oninput: () => count(), onkeydown: (e: KeyboardEvent) => {
    // The arrows stay in the line, and a line stays one line.
    e.stopPropagation();
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); (rows[rows.indexOf(e.currentTarget as HTMLParagraphElement) + 1] ?? save).focus(); }
  } }, line));
  const changes = (): WordChange[] => rows.flatMap((p, i) => { const now = (p.textContent ?? '').replace(/\u00A0/g, lines[i].includes('\u00A0') ? '\u00A0' : ' ').trimEnd(); return now === lines[i] ? [] : [{ i, was: lines[i], now }]; });
  const count = () => {
    const n = changes().length;
    rows.forEach((p, i) => p.classList.toggle('changed', p.textContent !== lines[i]));
    save.disabled = !n;
    said.textContent = n ? fill(W.changed, { n: String(n) }) : W.about;
  };
  const keep = async () => {
    save.disabled = true;
    const r = await api.changeWords(id, changes());
    if (r === 'done') { sfx('success'); return done(); }
    said.textContent = W[r];
    save.disabled = false;
  };
  return el('div.own-words', {}, el('div.markup-head', {}, said, el('span', {}, el('button.link', { type: 'button', onclick: back }, W.back), ' ', save)), ...rows);
}
