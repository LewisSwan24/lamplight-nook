import { strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';

const T = strings.ui.workTools;
/** What a tool is called, without the numbers that go with one work or another. */
const nameOf = (tool: Element) => (tool.querySelector(':scope > summary')?.textContent ?? tool.textContent ?? '').replace(/[\d.,\uFF0C]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);

/**
 * The tools on a work's card kept in hand (plan-2.1.md K309): the ones opened often come first in their row, and a word typed
 * leaves only those it fits. `put` lays them in as they come.
 */
export function workTools(api: LamplightApi, groups: readonly HTMLElement[], used: Readonly<Record<string, number>>) {
  const often = (tool: Element) => used[nameOf(tool)] ?? 0;
  const tools = () => groups.flatMap((g) => Array.from(g.children).filter((c) => c.tagName !== 'H4') as HTMLElement[]);
  const none = el('p.hint', { hidden: true }, T.none);
  const sift = () => {
    const word = find.value.trim().toLowerCase();
    for (const t of tools()) t.classList.toggle('sifted', !!word && !(t.textContent ?? '').toLowerCase().includes(word));
    for (const g of groups) g.classList.toggle('sifted', !Array.from(g.children).some((c) => c.tagName !== 'H4' && !c.classList.contains('sifted')));
    none.hidden = !word || tools().some((t) => !t.classList.contains('sifted'));
  };
  const find = el('input', { type: 'search', maxlength: 30, placeholder: T.find, 'aria-label': T.find, oninput: sift, onkeydown: (e: KeyboardEvent) => {
    // The arrows go from work to work everywhere else on the card.
    if (e.key.startsWith('Arrow')) e.stopPropagation();
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const first = tools().find((t) => !t.classList.contains('sifted'));
    if (first instanceof HTMLDetailsElement) { first.open = true; first.querySelector('summary')!.focus(); } else first?.focus();
  } }) as HTMLInputElement;
  for (const g of groups) g.addEventListener('toggle', (e) => {
    const t = e.target as HTMLElement;
    if (t.parentElement === g && (t as HTMLDetailsElement).open) void api.changeDesk({ do: 'useWorkTool', name: nameOf(t) });
  }, true);
  const put = (into: HTMLElement, ...what: HTMLElement[]) => {
    for (const t of what) {
      const n = often(t);
      into.insertBefore(t, Array.from(into.children).find((c) => c.tagName !== 'H4' && often(c) < n) ?? null);
    }
    into.hidden = false;
    sift();
  };
  return { put, find: el('div.work-tools-find', {}, find, none) };
}
