import { sorted, type LooseFolder, type SortBy } from '../../shared/folders';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { movedWords } from './renamefiles';

const S = strings.ui.sortFolder;
const BY = ['sort', 'month', 'year'] as const satisfies readonly SortBy[];
const NAMES = 6;

/** A folder full of loose files sorted into smaller ones (plan-2.1.md K342): how it will be is shown first, and it can all be put back. */
export function showSortFolder(api: LamplightApi) {
  let at: LooseFolder | null = null;
  let by: SortBy = 'sort';
  const said = el('p.hint', { role: 'status' }, S.about);
  const list = el('ul.rename-list');
  const chips = BY.map((b) => el('button.kind-chip', { type: 'button', onclick: () => { by = b; draw(); } }, S.by[b]));
  const how = el('div.kind-chips', { role: 'group', 'aria-label': S.how, hidden: true }, ...chips);
  const draw = () => {
    chips.forEach((c, i) => c.setAttribute('aria-pressed', String(BY[i] === by)));
    how.hidden = !at?.files.length;
    go.disabled = !at?.files.length;
    list.replaceChildren(...(at?.files.length ? sorted(at.files, by, S.sorts) : []).map((g) => el('li', {}, el('b', {}, g.folder), ` ${fill(S.n, { n: String(g.files.length) })} `,
      el('span.hint', {}, g.files.slice(0, NAMES).join(strings.app.listSeparator) + (g.files.length > NAMES ? '\u2026' : '')))));
  };
  const putBack = () => el('button.link', { type: 'button', onclick: async () => {
    const b = await api.sortFolderBack();
    said.textContent = fill(b.stayed ? S.backSome : S.back, { n: String(b.went), left: String(b.stayed) });
  } }, strings.ui.renameFiles.undo);
  const go = el('button.default', { type: 'button', disabled: true, onclick: async () => {
    const r = await api.sortFolder(by);
    at = null;
    draw();
    sfx('success');
    said.replaceChildren(fill(r.stayed ? S.some : S.done, { n: String(r.went), left: String(r.stayed) }), ' ', r.went ? putBack() : '');
  } }, S.go) as HTMLButtonElement;
  // The last time, even if the shop was closed since (plan-2.1.md K451).
  void api.movedLast().then(({ sort }) => { if (sort && !at) said.append(' ', movedWords(sort), ' ', putBack()); });
  const pick = el('button', { type: 'button', onclick: async () => {
    const r = await api.folderToSort();
    if (!r) return;
    at = r === 'broad' ? null : r;
    said.textContent = r === 'broad' ? S.broad : r.files.length ? fill(S.now, { name: r.name, n: String(r.files.length) }) : S.nothing;
    draw();
  } }, S.pick);
  replaceOpen(el('div.card.paper.rename-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), pick, said, how, el('div.card-scroll', {}, list), el('div.actions', {}, go)));
}
