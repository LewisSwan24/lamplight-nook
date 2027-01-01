import { findThings, type Findable } from '../../shared/find';
import type { WorkIcon } from '../../shared/growth';
import { fill, strings } from '../../shared/i18n';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';
import { workIconEl } from './shelf';

export type FinderThing = Findable & { icon?: WorkIcon; go: () => void; /** Opened from the list of all things, where that is another page than its own (D45). */ front?: () => void; /** One of several it may be: none of them is picked beforehand, so Enter alone writes nothing down (D34). */ ask?: boolean };

/**
 * Find anything by typing (plan-2.1.md K3): Ctrl+K, or the glass on the toolbar. The arrow keys go down the list and
 * Enter goes there; the card closes first, so what opens takes its place.
 */
export function showFinder(things: FinderThing[], first: FinderThing[], inside: (typed: string) => Promise<FinderThing[]> = async () => [], all?: () => void, use: (typed: string) => FinderThing[] = () => [], own: readonly string[] = []) {
  const F = strings.ui.finder;
  let found: FinderThing[] = [];
  /** Works found by the words in their files (K18), for what is typed now: they come after the rest. */
  let deeper: { typed: string; things: FinderThing[] } = { typed: '', things: [] };
  let waiting: ReturnType<typeof setTimeout> | undefined;
  let at = 0;
  const list = el('ul.finder-list', { role: 'listbox', id: 'finder-list', 'aria-label': F.title });
  const said = el('div.hint.finder-said', { role: 'status' });
  const go = (t: FinderThing) => { closePanel(); t.go(); };
  const mark = (to: number) => {
    at = Math.max(0, Math.min(to, found.length - 1));
    Array.from(list.children).forEach((row, i) => row.setAttribute('aria-selected', String(i === at)));
    const row = list.children[at];
    row?.scrollIntoView({ block: 'nearest' });
    if (row) box.setAttribute('aria-activedescendant', row.id);
    else box.removeAttribute('aria-activedescendant');
  };
  const draw = () => {
    const typed = box.value.trim();
    tries.hidden = !!typed;
    found = typed ? findThings(things, typed) : first;
    if (typed && deeper.typed === typed) found = [...found, ...deeper.things.filter((t) => !found.some((f) => f.kind === t.kind && f.id === t.id))];
    else if (typed.length > 1) {
      clearTimeout(waiting);
      waiting = setTimeout(async () => {
        const got = await inside(typed);
        if (!got.length || box.value.trim() !== typed || !list.isConnected) return;
        deeper = { typed, things: got };
        const kept = at;
        draw();
        if (kept >= 0) mark(kept);
      }, 250);
    }
    // The words themselves can be put to use (plan-2.1.md K123): a commission, a note, one of today's three. Last, so that Enter still goes to what was found.
    // One that says what it is, such as money or a number of the day, comes before what was found.
    const uses = typed.length > 1 ? use(typed) : [];
    const plain = (u: FinderThing) => u.id.startsWith('mean-');
    // A thing typed by its whole name is meant itself.
    const named = found.filter((t) => t.name.toLowerCase() === typed.toLowerCase());
    found = [...named, ...uses.filter(plain), ...found.filter((t) => !named.includes(t)), ...uses.filter((u) => !plain(u))];
    list.replaceChildren(...found.map((t, i) => el('li.finder-row', {
      role: 'option', id: `finder-${i}`, 'data-kind': t.kind, onclick: () => go(t), onpointermove: () => { if (at !== i) mark(i); },
    }, t.icon ? workIconEl(t.icon) : null, el('span.finder-name', {}, t.name), t.note ? el('span.finder-note', {}, t.note) : null, el('span.finder-kind', {}, F.kinds[t.kind]))));
    said.textContent = !typed ? F.hint : found.some((t) => t.kind !== 'use') ? fill(F.found, { n: String(found.filter((t) => t.kind !== 'use').length) }) : uses.some(plain) ? F.hint : F.none;
    mark(0);
    if (!found[0]?.ask) return;
    said.textContent = strings.ui.oneLine.which;
    at = -1;
    list.firstElementChild!.setAttribute('aria-selected', 'false');
    box.removeAttribute('aria-activedescendant');
  };
  const box = el('input.finder-box', {
    type: 'search', placeholder: F.placeholder, 'aria-label': F.placeholder, spellcheck: 'false', autocomplete: 'off',
    role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'finder-list',
    oninput: (e: InputEvent) => { if (!e.isComposing) draw(); },
    oncompositionend: () => draw(),
    onkeydown: (e: KeyboardEvent) => {
      if (e.isComposing) return;
      const step = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[e.key];
      if (step) {
        e.preventDefault();
        // Past either end, round to the other; a page stops there.
        if (at < 0 && step < 0) at = 0;
        mark(Math.abs(step) > 1 || !found.length ? at + step : (at + step + found.length) % found.length);
      } else if (e.key === 'Enter' && found[at]) {
        e.preventDefault();
        go(found[at]);
      }
    },
  }) as HTMLInputElement;
  // What else can be written in it (plan-2.1.md K413), three at a time and others tomorrow.
  // The first of them with a name the user wrote down, so that it can be asked as it stands (K501).
  const day = Math.floor(Date.now() / 86_400_000);
  const mine = own.length ? [own[day % own.length]] : [];
  const tries = el('div.try-row', {}, el('span.hint', {}, F.try), ...[...mine, ...[0, 1, 2].map((i) => F.tries[(day * 3 + i) % F.tries.length])].slice(0, 3).map((t) => { return el('button.try-chip', { type: 'button', onclick: () => { box.value = t; draw(); box.focus(); } }, t); }));
  replaceOpen(el('div.card.paper.finder', { role: 'dialog', 'aria-label': F.title }, closeButton(), el('div.card-title', {}, F.title), box, tries, said, list,
    // Nothing in mind to type: everything there is (plan-2.1.md K91).
    all ? el('button.link.finder-all', { type: 'button', onclick: all }, strings.ui.allThings.open) : null));
  draw();
  box.focus();
}
