import type { Desk, DeskChange } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

/**
 * The keys (plan-2.1.md K10): a letter for each thing opened most, and what the others do where. main.ts has what each
 * letter opens; this card, from ? or the settings, lists them all. Any letter can be given something else (K69): kept on
 * the desk (`desk.keys`), it goes before what the letter opened.
 */
export const LETTERS = ['n', 'w', 'b', 'p', 'f', 'j', 'm', 't', 'g', 'c', 'l', 'd', 's', 'i', 'k', 'z', 'r', 'h'] as const;
export type Letter = (typeof LETTERS)[number];
/** Something a letter can be given: what the finder can do, and the saved slips. */
export type KeyThing = { id: string; name: string };

export async function showShortcuts(own: { desk: () => Promise<Desk>; things: () => Promise<{ acts: KeyThing[]; slips: KeyThing[] }>; change: (c: DeskChange) => Promise<Desk | null> }) {
  const K = strings.ui.shortcuts;
  const [desk, { acts, slips }] = await Promise.all([own.desk(), own.things()]);
  const all = [...acts, ...slips];
  const nameOf = (id: string) => all.find((t) => t.id === id)?.name ?? K.gone;
  const row = (keys: string[], what: string | Node) => el('li', {}, el('span.keys', {}, ...keys.map((k) => el('kbd', {}, k))), el('span', {}, what));
  const set = async (key: string, to: string | null) => { if (await own.change({ do: 'setKey', key, to })) void showShortcuts(own); };
  const mine = Object.entries(desk.keys).sort(([a], [b]) => a.localeCompare(b));
  // Every letter, those with nothing on them first.
  const free = [...'abcdefghijklmnopqrstuvwxyz'].filter((l) => !desk.keys[l]).sort((a, b) => Number(LETTERS.includes(a as Letter)) - Number(LETTERS.includes(b as Letter)));
  const letter = el('select', { 'aria-label': K.which }, ...free.map((l) => el('option', { value: l }, LETTERS.includes(l as Letter) ? fill(K.instead, { key: l.toUpperCase(), what: K.letters[l as Letter] }) : l.toUpperCase()))) as HTMLSelectElement;
  const group = (label: string, list: KeyThing[]) => (list.length ? el('optgroup', { label }, ...list.map((t) => el('option', { value: t.id }, t.name))) : null);
  const thing = el('select', { 'aria-label': K.opens }, group(K.acts, acts), group(strings.ui.finder.kinds.slip, slips)) as HTMLSelectElement;
  const add = el('form.key-form', {}, letter, el('span', {}, K.opens), thing, el('button', { type: 'submit' }, K.set));
  add.addEventListener('submit', (e) => { e.preventDefault(); void set(letter.value, thing.value); });
  replaceOpen(el('div.card.paper.keys-card', { role: 'dialog' },
    closeButton(),
    el('div.card-title', {}, K.title),
    el('div.card-scroll', {},
      el('h4', {}, K.mine),
      mine.length ? el('ul', {}, ...mine.map(([l, id]) => row([l.toUpperCase()], el('span', {}, nameOf(id), ' ', el('button.link', { type: 'button', onclick: () => void set(l, null) }, K.unset))))) : el('p.hint', {}, K.mineNone),
      add,
      el('h4', {}, K.anywhere),
      el('ul', {}, row(['Ctrl', 'K'], K.find), row(['Ctrl', 'Z'], K.undo), row(['Alt', '1\u20139'], K.pinned), row(['Alt', '0'], K.last), ...LETTERS.filter((l) => !desk.keys[l]).map((l) => row([l.toUpperCase()], K.letters[l])), row(['?'], K.help), row(['Esc'], K.close), row(['Tab'], K.tab)),
      el('p.hint', {}, K.anyApp),
      el('h4', {}, K.street),
      el('ul', {}, row(['\u2190', '\u2192'], K.walk), row(['Enter'], K.enter), row(['Esc'], K.back)),
      el('h4', {}, K.tower),
      el('ul', {}, row(['\u2191', '\u2193'], K.stairs), row(['Esc'], K.back)))));
}

let open = () => {};
/** main.ts says how the card is opened, since it knows what a key can do; the settings have a button for it. */
export const onShortcuts = (f: () => void) => { open = f; };
export const openShortcutsCard = () => open();
