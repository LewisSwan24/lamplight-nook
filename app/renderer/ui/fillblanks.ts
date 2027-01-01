import { blanksIn, filled } from '../../shared/blanks';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { comesBack, el } from './dom';

const F = strings.ui.fillBlanks;

/** The places left open in a work, asked for one by one and written in (plan-2.1.md K297), at no cost. Null when there are none. */
export function fillIn(api: LamplightApi, id: string, lines: readonly string[], done: () => void): HTMLElement | null {
  const blanks = blanksIn(lines);
  if (!blanks.length) return null;
  const boxes = blanks.map((b) => el('input', { type: 'text', maxlength: 300, placeholder: b.text }) as HTMLInputElement);
  const said = el('span.hint', { role: 'status' });
  const go = el('button', { type: 'submit' }, F.go) as HTMLButtonElement;
  const form = el('form', { onkeydown: (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); } },
    ...blanks.map((b, i) => el('label.slip-blank', {}, el('span', {}, `${b.ask || F.unnamed}${b.at.length > 1 ? fill(F.times, { n: String(b.at.length) }) : ''}`), boxes[i])), go, ' ', said);
  form.addEventListener('submit', comesBack(async (e) => {
    e.preventDefault();
    const changes = filled(lines, blanks, boxes.map((b) => b.value));
    if (!changes.length) return boxes[0].focus();
    go.disabled = true;
    const r = await api.changeWords(id, changes);
    if (r === 'done') { sfx('success'); return done(); }
    said.textContent = strings.ui.ownWords[r];
    go.disabled = false;
  }));
  return el('details.ask-work', {}, el('summary', {}, fill(F.title, { n: String(blanks.length) })), el('p.hint', {}, F.about), form);
}
