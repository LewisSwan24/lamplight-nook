import { fill, locale, strings } from '../../shared/i18n';
import { CELL_MM, GRIDS, PRACTICE_CHARS, practicePage, type Sheet } from '../../shared/practice';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const P = strings.ui.practice;
const TRACES = [0, 1, 3, 6] as const;
/** As it was last set, while the app is open. */
let at: Sheet = { grid: locale().startsWith('zh') ? 'tian' : 'four', mm: 15, text: '', rows: true, trace: 3, pages: 1 };

/** Paper to practise writing on (plan-2.1.md K176), as a PDF to print. */
export function showPractice(api: LamplightApi) {
  const said = el('span.hint', { role: 'status' });
  const look = el('iframe.practice-look', { title: P.look, sandbox: '' }) as HTMLIFrameElement;
  const page = () => practicePage(at, P.title, locale());
  let soon = 0;
  const draw = () => { clearTimeout(soon); soon = window.setTimeout(() => { look.srcdoc = page(); }, 200); };
  const chips = <T,>(list: readonly T[], names: readonly string[], label: string, on: () => T, pick: (v: T) => void) => {
    const all = list.map((v, i) => el('button.kind-chip', { type: 'button', onclick: () => { pick(v); mark(); draw(); } }, names[i]));
    const mark = () => all.forEach((b, i) => b.setAttribute('aria-pressed', String(list[i] === on())));
    mark();
    return el('div.kind-chips', { role: 'group', 'aria-label': label }, el('span.hint', {}, label), ...all);
  };
  const words = el('textarea', { rows: 3, maxlength: PRACTICE_CHARS, placeholder: P.hint, 'aria-label': P.words, oninput: () => { at.text = words.value; draw(); } }) as HTMLTextAreaElement;
  words.value = at.text;
  const traces = chips(TRACES, P.traces, P.trace, () => at.trace as 0, (v) => (at.trace = v));
  const body = el('div.practice', {}, el('div', {}, words, chips(GRIDS, GRIDS.map((g) => P.grids[g]), P.grid, () => at.grid, (v) => (at.grid = v)), chips(CELL_MM, CELL_MM.map((m) => fill(P.mm, { n: String(m) })), P.size, () => at.mm as 15, (v) => (at.mm = v)),
    chips([true, false], [P.byRow, P.runOn], P.how, () => at.rows, (v) => (at.rows = v)), traces), look);
  draw();
  replaceOpen(el('div.card.paper.practice-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title), el('div.card-scroll', {}, body),
    el('div.actions', {}, said, el('button.default', { type: 'button', onclick: async () => { if (await api.printPage(page(), at.text.trim() ? fill(P.file, { words: [...at.text.trim()].slice(0, 8).join('') }) : P.title)) said.textContent = strings.ui.picture.saved; } }, P.save))));
  words.focus();
}
