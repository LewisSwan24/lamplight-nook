import { fill, strings } from '../../shared/i18n';
import { tally } from '../../shared/tally';
import { TIDY, TIDY_GROUPS, type TidyId } from '../../shared/tidy';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const T = strings.ui.tidy;
const Y = strings.ui.tally;
const time = (minutes: number) => { const s = Math.round(minutes * 60); return s < 60 ? fill(Y.seconds, { n: String(s) }) : fill(Y.minutes, { n: String(Math.floor(s / 60)), s: String(s % 60) }); };
/** Kept while the app is open, so that a card opened in between loses nothing. */
let last = '';

/** A piece of text put in order (plan-2.1.md K170), one thing at a time, and each can be taken back; and beside it how long it is (K101, joined in K405). */
export function showTidy(api: LamplightApi) {
  const box = el('textarea', { rows: 11, placeholder: T.hint, 'aria-label': T.text, oninput: () => { last = box.value; count(); } }) as HTMLTextAreaElement;
  box.value = last;
  const most = el('input', { type: 'number', min: 0, step: 50, 'aria-label': Y.limit, placeholder: Y.limit, oninput: () => count() }) as HTMLInputElement;
  const rows = el('dl.tally');
  const over = el('p.hint', { role: 'status' });
  const count = () => {
    const t = tally(box.value);
    const row = (name: string, value: string) => [el('dt', {}, name), el('dd', {}, value)];
    rows.replaceChildren(...row(Y.count, t.han && t.words ? fill(Y.both, { han: String(t.han), words: String(t.words) }) : String(t.han || t.words)), ...row(Y.signs, String(t.signs)), ...row(Y.sentences, String(t.sentences)), ...row(Y.paragraphs, String(t.paragraphs)),
      ...row(Y.read, time(t.read)), ...row(Y.aloud, time(t.aloud)), ...(t.longest ? row(Y.longest, t.longest) : []));
    const left = most.valueAsNumber - t.han - t.words;
    over.textContent = most.valueAsNumber > 0 ? fill(left < 0 ? Y.over : Y.left, { n: String(Math.abs(left)) }) : '';
    over.classList.toggle('warn', left < 0);
  };
  const before: string[] = [];
  const said = el('span.hint', { role: 'status' });
  const back = el('button', { type: 'button', disabled: true, onclick: () => { box.value = last = before.pop()!; back.disabled = !before.length; said.textContent = T.undone; count(); } }, T.undo) as HTMLButtonElement;
  const run = (id: TidyId) => {
    // Only what is picked out, if something is.
    const [from, to] = box.selectionStart < box.selectionEnd ? [box.selectionStart, box.selectionEnd] : [0, box.value.length];
    const made = TIDY[id](box.value.slice(from, to));
    if (made === box.value.slice(from, to)) { said.textContent = T.nothing; return; }
    before.push(box.value);
    box.value = last = box.value.slice(0, from) + made + box.value.slice(to);
    if (from || to < before[before.length - 1].length) box.setSelectionRange(from, from + made.length);
    back.disabled = false;
    said.textContent = fill(T.did, { what: T.does[id] });
    count();
  };
  count();
  replaceOpen(el('div.card.paper.tidy-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, T.title), el('div.tally-both', {}, box, el('div', {}, rows, most, over)),
    ...TIDY_GROUPS.map((g) => el('div.kind-chips', { role: 'group', 'aria-label': T.groups[g.id] }, el('span.hint', {}, T.groups[g.id]), ...g.of.map((id) => el('button.kind-chip', { type: 'button', onclick: () => run(id) }, T.does[id])))),
    el('div.actions', {}, said, back, el('button.default', { type: 'button', onclick: async () => { await api.copyText(box.value); said.textContent = T.copied; } }, T.copy))));
  box.focus();
}
