import type { Desk } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { reckon, SUM_CHARS } from '../../shared/reckon';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const R = strings.ui.reckon;
const say = (n: number) => new Intl.NumberFormat(locale(), { maximumFractionDigits: 10 }).format(n);

/** The abacus and its paper tape (plan-2.1.md K86): Enter puts a sum on the tape, a click on a line brings its answer back. */
export async function showReckon(api: LamplightApi) {
  const tape = el('ol.tape', { 'aria-label': R.tape });
  const answer = el('div.tape-answer', { 'aria-live': 'polite' });
  const box = el('input', { type: 'text', maxlength: SUM_CHARS, placeholder: R.hint, 'aria-label': R.sum, autocomplete: 'off', spellcheck: false }) as HTMLInputElement;
  const said = el('span.hint', { role: 'status' });
  let desk: Desk = await api.desk();
  const live = () => { const n = reckon(box.value); answer.textContent = n === null ? '' : `= ${say(n)}`; };
  const put = (text: string) => { box.setRangeText(text, box.selectionStart ?? box.value.length, box.selectionEnd ?? box.value.length, 'end'); box.focus(); live(); };
  const draw = () => {
    tape.replaceChildren(...(desk.tape.length ? desk.tape.map((t) => el('li', {}, el('span', {}, t.q), el('button.link', { type: 'button', title: R.bring, onclick: () => put(String(t.a)) }, say(t.a)))) : [el('li.hint', {}, R.none)]));
    tape.scrollTop = tape.scrollHeight;
  };
  const keep = async () => {
    const n = reckon(box.value);
    if (n === null) { said.textContent = box.value.trim() ? R.not : ''; return; }
    const next = await api.changeDesk({ do: 'keepSum', q: box.value });
    if (next) desk = next;
    sfx('click');
    said.textContent = '';
    box.value = '';
    live();
    draw();
  };
  box.addEventListener('input', () => { said.textContent = ''; live(); });
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); void keep(); } });
  const key = (k: string, name = k) => el('button', { type: 'button', 'aria-label': name, onclick: () => put(k) }, name);
  const keys = el('div.tape-keys', {}, ...['7', '8', '9', '\u00F7', '4', '5', '6', '\u00D7', '1', '2', '3', '-', '0', '.', '%', '+', '(', ')'].map((k) => key(k)),
    el('button', { type: 'button', onclick: () => { box.value = box.value.slice(0, -1); box.focus(); live(); } }, R.back), el('button.default', { type: 'button', onclick: () => void keep() }, '='));
  draw();
  replaceOpen(el('div.card.paper.reckon-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, R.title), tape, box, answer, keys,
    el('div.actions', {}, said,
      el('button.link', { type: 'button', onclick: async () => { const next = await api.changeDesk({ do: 'tearTape' }); if (next) { desk = next; draw(); } } }, R.tear),
      el('button.link', { type: 'button', onclick: () => { if (!desk.tape.length) return; box.value = desk.tape.map((t) => (t.a < 0 ? `(${t.a})` : String(t.a))).join('+'); if (box.value.length > SUM_CHARS) { box.value = String(reckonAll(desk)); } box.focus(); live(); } }, R.all),
      el('button.link', { type: 'button', onclick: async () => { const n = reckon(box.value) ?? desk.tape.at(-1)?.a; if (n === undefined) return; await navigator.clipboard.writeText(String(n)); said.textContent = fill(R.copied, { n: say(n) }); } }, R.copy))));
  tape.scrollTop = tape.scrollHeight;
  box.focus();
}
const reckonAll = (desk: Desk) => Number(desk.tape.reduce((n, t) => n + t.a, 0).toPrecision(12));
