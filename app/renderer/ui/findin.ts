import { fill, strings } from '../../shared/i18n';
import { el } from './dom';

const F = strings.ui.findIn;

/** A box that finds a word among some lines and goes from one to the next with Enter (plan-2.1.md K274). */
export function findIn(lines: () => HTMLElement[]): HTMLElement {
  const said = el('span.hint', { role: 'status' });
  let hits: HTMLElement[] = [];
  let at = -1;
  const go = (by: number) => {
    if (!hits.length) return;
    hits[at]?.classList.remove('here');
    at = (at + by + hits.length) % hits.length;
    hits[at].classList.add('here');
    hits[at].scrollIntoView({ block: 'center' });
    said.textContent = fill(F.at, { n: String(at + 1), all: String(hits.length) });
  };
  const look = () => {
    const q = box.value.trim().toLowerCase();
    for (const l of lines()) l.classList.remove('hit', 'here');
    hits = q ? lines().filter((l) => (l.textContent ?? '').toLowerCase().includes(q)) : [];
    hits.forEach((l) => l.classList.add('hit'));
    at = -1;
    said.textContent = q && !hits.length ? F.none : '';
    go(1);
  };
  const box = el('input', { type: 'search', placeholder: F.hint, 'aria-label': F.hint, oninput: look, onkeydown: (e: KeyboardEvent) => {
    // The arrow keys turn to the next work anywhere else on the card.
    if (e.key.startsWith('Arrow')) e.stopPropagation();
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go(e.shiftKey ? -1 : 1); }
  } }) as HTMLInputElement;
  return el('div.find-in', {}, box, el('button.link', { type: 'button', 'aria-label': F.before, onclick: () => go(-1) }, '\u2191'), el('button.link', { type: 'button', 'aria-label': F.after, onclick: () => go(1) }, '\u2193'), said);
}
