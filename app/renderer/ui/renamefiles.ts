import { fill, strings } from '../../shared/i18n';
import { clashes, newNames, type NamedFile } from '../../shared/newnames';
import type { LamplightApi, MovedLast } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const R = strings.ui.renameFiles;

/** The last time files were moved or renamed (plan-2.1.md K451). */
export const movedWords = (m: MovedLast) => fill(R.last, { day: m.day, folder: m.folder, n: String(m.n) });

/** A pile of files given new names (plan-2.1.md K300): every one shown first, and put back with a click. */
export function showRenameFiles(api: LamplightApi) {
  let files: NamedFile[] = [];
  const text = (label: string, hint = '') => el('input', { type: 'text', maxlength: 60, placeholder: hint, 'aria-label': label, oninput: () => draw() }) as HTMLInputElement;
  const tick = () => el('input', { type: 'checkbox', onchange: () => draw() }) as HTMLInputElement;
  const [find, to, front] = [text(R.find, R.findHint), text(R.to, R.toHint), text(R.front, R.frontHint)];
  const [date, number] = [tick(), tick()];
  const start = el('input', { type: 'number', min: 0, max: 9999, value: 1, 'aria-label': R.start, oninput: () => draw() }) as HTMLInputElement;
  const list = el('ul.rename-list');
  const said = el('p.hint', { role: 'status' }, R.about);
  const names = () => newNames(files, { find: find.value, to: to.value, front: front.value, date: date.checked, number: number.checked, start: Math.max(0, Math.round(Number(start.value)) || 0) });
  const draw = () => {
    const now = names();
    const same = clashes(now);
    const n = now.filter((x, i) => x !== files[i].name).length;
    list.replaceChildren(...now.map((x, i) => el(same.has(i) ? 'li.clash' : x === files[i].name ? 'li.hint' : 'li', {}, x === files[i].name ? x : el('span', {}, el('span.hint', {}, files[i].name), ' \u2192 ', el('b', {}, x)))));
    go.disabled = !n || !!same.size;
    how.hidden = !files.length;
    if (files.length) said.textContent = same.size ? R.clash : n ? fill(R.now, { n: String(n), all: String(files.length) }) : R.nothing;
  };
  const putBack = () => el('button.link', { type: 'button', onclick: async () => {
    const back = await api.renameBack();
    if (back !== 'done') return void (said.textContent = R[back]);
    files = [];
    draw();
    said.textContent = R.wentBack;
  } }, R.undo);
  void api.movedLast().then(({ rename }) => { if (rename && !files.length) said.append(' ', movedWords(rename), ' ', putBack()); });
  const go = el('button.default', { type: 'button', disabled: true, onclick: async () => {
    const now = names();
    const r = await api.renameFiles(now);
    if (r !== 'done') return void (said.textContent = R[r]);
    sfx('success');
    files = files.map((f, i) => ({ ...f, name: now[i] }));
    find.value = to.value = front.value = '';
    date.checked = number.checked = false;
    draw();
    said.replaceChildren(fill(R.done, { n: String(files.length) }), ' ', putBack());
  } }, R.go) as HTMLButtonElement;
  const how = el('div', { hidden: true }, el('label.slip-blank', {}, el('span', {}, R.find), find), el('label.slip-blank', {}, el('span', {}, R.to), to), el('label.slip-blank', {}, el('span', {}, R.front), front),
    el('label.toggle', {}, date, R.date), el('label.toggle', {}, number, R.number, ' ', start));
  replaceOpen(el('div.card.paper.rename-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, R.title),
    el('button', { type: 'button', onclick: async () => { const got = await api.pickToRename(); if (got) { files = got; draw(); } } }, R.pick), said, how, el('div.card-scroll', {}, list), el('div.actions', {}, go)));
}
