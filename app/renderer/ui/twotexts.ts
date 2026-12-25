import { diffLines, tally } from '../../shared/diff';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sheet } from './compare';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { showTwoTables } from './twotables';

const T = strings.ui.twoTexts;
/** Words or a table: the two halves of one tool (plan-2.1.md K415). */
export const twoWays = (table: boolean, other: () => void) => el('div.kind-chips', { role: 'group', 'aria-label': T.title }, ...[T.words, T.table].map((name, i) => el('button.kind-chip', { type: 'button', 'aria-pressed': String((i === 1) === table), onclick: () => { if ((i === 1) !== table) other(); } }, name)));
/** Kept while the app is open. */
const last = { before: '', after: '' };

/** Two pieces of text side by side (plan-2.1.md K171), with what was changed between them, the way two rounds of a work are compared. */
export function showTwoTexts(api: LamplightApi) {
  const box = (which: 'before' | 'after') => { const b = el('textarea', { rows: 6, placeholder: T[which], 'aria-label': T[which], oninput: () => { last[which] = b.value; draw(); } }) as HTMLTextAreaElement; b.value = last[which]; return b; };
  const said = el('p.hint', { role: 'status' });
  const body = el('div.compare-body', { tabindex: 0 });
  let soon = 0;
  const draw = () => { clearTimeout(soon); soon = window.setTimeout(show, 250); };
  const show = () => {
    if (!last.before.trim() || !last.after.trim()) { said.textContent = T.hint; body.replaceChildren(); return; }
    const rows = diffLines(last.before.split(/\r?\n/), last.after.split(/\r?\n/));
    const t = tally(rows);
    said.textContent = t.added + t.removed + t.edited ? fill(strings.ui.compare.tally, { edited: String(t.edited), added: String(t.added), removed: String(t.removed) }) : T.same;
    body.replaceChildren(sheet(rows));
  };
  const [before, after] = [box('before'), box('after')];
  show();
  replaceOpen(el('div.card.paper.compare-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, T.title), twoWays(false, () => showTwoTables(api)), el('div.two-texts', {}, before, after), said, body,
    el('div.actions', {}, el('button', { type: 'button', onclick: () => { [last.before, last.after] = [last.after, last.before]; before.value = last.before; after.value = last.after; show(); } }, T.swap))));
  before.focus();
}
