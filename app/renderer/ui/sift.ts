import { fill, strings } from '../../shared/i18n';
import { el } from './dom';

/** The lists of one's own things that only grow. A card with a search of its own keeps that one. */
const LISTS = '.people-list, .dues-list, .booking-list, .stock-list, .pill-all, .homework-list, .reading-list, .given, .later-list, .counts, .aim-list, .notes-board, .projects, .remembered, .schedules, .buy-list, .queue-list, .weekly-days ul';
const MANY = 12;

/** A box over a list that has grown long (plan-2.1.md K427): it comes by itself with the thirteenth line, and what is typed leaves only the lines that say it. */
export function siftLists(card: HTMLElement) {
  if (card.querySelector("input[type='search']")) return;
  const lines = () => Array.from(card.querySelectorAll<HTMLElement>(LISTS)).flatMap((l) => Array.from(l.children).filter((c): c is HTMLElement => c.tagName === 'LI' && !c.classList.contains('hint')));
  const box = el('input', { type: 'search', maxlength: 40, placeholder: strings.ui.sift.hint, 'aria-label': strings.ui.sift.hint, oninput: () => look() }) as HTMLInputElement;
  const count = el('span.hint', { role: 'status' });
  const row = el('div.sift-row', {}, box, count);
  const look = () => {
    const all = lines();
    if (!row.isConnected) {
      if (all.length <= MANY) return;
      const first = card.querySelector<HTMLElement>(LISTS)!;
      (first.closest('.card-scroll') ?? first).before(row);
    }
    row.hidden = all.length <= MANY && !box.value;
    const words = box.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let left = 0;
    for (const li of all) {
      const out = words.some((w) => !(li.textContent ?? '').toLowerCase().includes(w));
      li.classList.toggle('sifted', out);
      if (!out) left++;
    }
    const said = words.length ? fill(strings.ui.sift.left, { n: String(left) }) : '';
    if (count.textContent !== said) count.textContent = said;
  };
  // The list is drawn anew with every change, so what is typed is held against it again.
  const seen = new MutationObserver(look);
  seen.observe(card, { childList: true, subtree: true });
  card.addEventListener('panel-closed', () => seen.disconnect());
  look();
}
