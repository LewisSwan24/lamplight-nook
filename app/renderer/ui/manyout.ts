import { fill, strings } from '../../shared/i18n';
import { headed, MANY_MOST, MANY_WORDS, manyRows, placesIn, putIn } from '../../shared/manyout';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { comesBack, el } from './dom';
import { closeButton, replaceOpen } from './panels';

const M = strings.ui.manyOut;

/** One work saved as many (plan-2.1.md K286): the words in it that change, a list pasted in, and what the first copy will say. No staff, no cost. */
export function manyOutOf(api: LamplightApi, w: { id: string }, lines: readonly string[]): HTMLElement {
  // The arrow keys turn to the next work anywhere else on the card.
  return el('details.many-out', { onkeydown: (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); } }, el('summary', {}, M.title), el('p.hint', {}, M.about), ...form(api, w.id, lines));
}
/** The same for a file of the user's own (D7): a certificate or a letter made long ago, and the list it is for. */
export function showManyOwn(api: LamplightApi) {
  const O = strings.ui.manyOwn;
  const said = el('p.hint', { role: 'status' }, O.about);
  const body = el('div.many-out');
  const pick = el('button.default', { type: 'button', onclick: comesBack(async () => {
    const r = await api.pickOwnTemplate();
    if (!r) return;
    if ('problem' in r) return void (said.textContent = strings.ui.manuscript.problems[r.problem]);
    pick.textContent = O.another;
    pick.className = '';
    said.textContent = fill(O.chosen, { name: r.name });
    const places = [...placesIn(r.lines).keys()];
    body.replaceChildren(el('p.hint', {}, places.length ? fill(O.places, { list: places.slice(0, 12).join(strings.app.listSeparator) }) : O.noPlaces), ...form(api, null, r.lines));
    body.querySelector<HTMLElement>(places.length ? 'textarea' : 'input')?.focus();
  }) }, O.pick) as HTMLButtonElement;
  replaceOpen(el('div.card.paper.plan-card.many-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, O.title), said, el('div.card-scroll', {}, el('div.actions', {}, pick), body)));
  pick.focus();
}
function form(api: LamplightApi, id: string | null, lines: readonly string[]): HTMLElement[] {
  const words = el('div');
  const list = el('textarea', { rows: 5, placeholder: M.listHint, 'aria-label': M.list }) as HTMLTextAreaElement;
  const look = el('div.hint', { role: 'status' });
  const go = el('button.default', { type: 'button', disabled: true }) as HTMLButtonElement;
  const more = el('button.link', { type: 'button', onclick: () => { add(); words.querySelector<HTMLInputElement>('div:last-child input')?.focus(); } }, M.more) as HTMLButtonElement;
  let now: { used: string[]; rows: string[][] } = { used: [], rows: [] };
  const finds = () => Array.from(words.querySelectorAll('input')).map((i) => i.value.trim());
  const draw = () => {
    const given = finds();
    // A list with the names of the marked places on top needs nothing else said.
    const top = headed(list.value, lines);
    words.hidden = !!top;
    const used = top?.finds ?? given.filter(Boolean);
    const rows = top?.rows ?? manyRows(list.value, used.length);
    now = { used, rows };
    const missing = used.filter((f) => !lines.some((l) => l.includes(f)));
    const short = rows.findIndex((r) => r.length < used.length || r.slice(0, used.length).some((c) => !c));
    go.disabled = !used.length || new Set(used).size < used.length || missing.length > 0 || !rows.length;
    go.textContent = fill(M.go, { n: String(rows.length || 0) });
    const line = used.length && rows.length && !missing.length ? lines.find((l) => l.includes(used[0])) : undefined;
    look.replaceChildren(...[top ? fill(M.headed, { list: top.names.join(strings.app.listSeparator) }) : '', top?.left.length ? fill(M.unfilled, { list: top.left.slice(0, 8).join(strings.app.listSeparator) }) : '', missing.length ? fill(M.missing, { words: missing.map((m) => fill(M.quote, { word: m })).join('') }) : '',
      line ? fill(M.first, { line: putIn(line, used, rows[0]).slice(0, 80) }) : '', short >= 0 && used.length ? fill(M.short, { n: String(short + 1) }) : '', rows.length === MANY_MOST ? fill(M.most, { n: String(MANY_MOST) }) : ''].filter(Boolean).map((t) => el('div', {}, t)));
    more.hidden = !!top || given.length >= MANY_WORDS;
  };
  const add = () => {
    const n = words.childElementCount + 1;
    words.append(el('div', {}, el('label', {}, fill(M.word, { n: String(n) }), ' ', el('input', { type: 'text', maxlength: 100, placeholder: n === 1 ? M.wordHint : '', oninput: draw }))));
    draw();
  };
  list.addEventListener('input', draw);
  go.addEventListener('click', comesBack(async () => {
    go.disabled = true;
    const n = await api.manyOut(id, now.used, now.rows);
    draw();
    if (n === null) return;
    sfx('click');
    look.append(el('div', {}, fill(M.done, { n: String(n) })));
  }));
  add();
  return [words, more, list, look, go];
}
