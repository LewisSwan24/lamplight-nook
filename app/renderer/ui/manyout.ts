import { fill, strings } from '../../shared/i18n';
import { MANY_MOST, MANY_WORDS, manyRows, putIn } from '../../shared/manyout';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { comesBack, el } from './dom';

const M = strings.ui.manyOut;

/** One work saved as many (plan-2.1.md K286): the words in it that change, a list pasted in, and what the first copy will say. No staff, no cost. */
export function manyOutOf(api: LamplightApi, w: { id: string }, lines: readonly string[]): HTMLElement {
  const words = el('div');
  const list = el('textarea', { rows: 5, placeholder: M.listHint, 'aria-label': M.list }) as HTMLTextAreaElement;
  const look = el('div.hint', { role: 'status' });
  const go = el('button.default', { type: 'button', disabled: true }) as HTMLButtonElement;
  const more = el('button.link', { type: 'button', onclick: () => { add(); words.querySelector<HTMLInputElement>('div:last-child input')?.focus(); } }, M.more) as HTMLButtonElement;
  const finds = () => Array.from(words.querySelectorAll('input')).map((i) => i.value.trim());
  const draw = () => {
    const given = finds();
    const used = given.filter(Boolean);
    const rows = manyRows(list.value, used.length);
    const missing = used.filter((f) => !lines.some((l) => l.includes(f)));
    const short = rows.findIndex((r) => r.length < used.length || r.slice(0, used.length).some((c) => !c));
    go.disabled = !used.length || new Set(used).size < used.length || missing.length > 0 || !rows.length;
    go.textContent = fill(M.go, { n: String(rows.length || 0) });
    const line = used.length && rows.length && !missing.length ? lines.find((l) => l.includes(used[0])) : undefined;
    look.replaceChildren(...[missing.length ? fill(M.missing, { words: missing.map((m) => fill(M.quote, { word: m })).join('') }) : '',
      line ? fill(M.first, { line: putIn(line, used, rows[0]).slice(0, 80) }) : '', short >= 0 && used.length ? fill(M.short, { n: String(short + 1) }) : '', rows.length === MANY_MOST ? fill(M.most, { n: String(MANY_MOST) }) : ''].filter(Boolean).map((t) => el('div', {}, t)));
    more.hidden = given.length >= MANY_WORDS;
  };
  const add = () => {
    const n = words.childElementCount + 1;
    words.append(el('div', {}, el('label', {}, fill(M.word, { n: String(n) }), ' ', el('input', { type: 'text', maxlength: 100, placeholder: n === 1 ? M.wordHint : '', oninput: draw }))));
    draw();
  };
  list.addEventListener('input', draw);
  go.addEventListener('click', comesBack(async () => {
    const used = finds().filter(Boolean);
    go.disabled = true;
    const n = await api.manyOut(w.id, used, manyRows(list.value, used.length));
    draw();
    if (n === null) return;
    sfx('click');
    look.append(el('div', {}, fill(M.done, { n: String(n) })));
  }));
  add();
  // The arrow keys turn to the next work anywhere else on the card.
  return el('details.many-out', { onkeydown: (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); } }, el('summary', {}, M.title), el('p.hint', {}, M.about), words, more, list, look, go);
}
