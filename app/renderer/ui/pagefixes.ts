import { fill, strings } from '../../shared/i18n';
import type { BarePicture, HandChange, LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';

/** Small things a page may lack, put right on the spot and at no cost (plan-2.1.md K304 to K306). */
type Work = { id: string; title: string };

/** Words for the pictures that have none (K304). */
export function sayPictures(api: LamplightApi, w: Work, list: readonly BarePicture[], done: () => void): HTMLElement {
  const A = strings.ui.pictureWords;
  const boxes = list.map((p) => el('input', { type: 'text', maxlength: 200, placeholder: A.hint, 'aria-label': fill(A.one, { n: String(p.i + 1) }) }) as HTMLInputElement);
  const plain = list.map(() => el('input', { type: 'checkbox' }) as HTMLInputElement);
  plain.forEach((t, i) => t.addEventListener('change', () => { boxes[i].disabled = t.checked; }));
  const said = el('span.hint', { role: 'status' });
  const form = el('form', { onkeydown: (e: KeyboardEvent) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); } },
    ...list.map((p, i) => el('div.picture-words', {}, p.look ? el('img', { src: p.look, alt: '' }) : el('span.hint', {}, fill(A.one, { n: String(p.i + 1) })), el('div', {}, boxes[i], el('label.toggle', {}, plain[i], A.plain)))),
    el('button', { type: 'submit' }, A.go), ' ', said);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const words = list.flatMap((p, i) => (plain[i].checked ? [{ i: p.i, text: '' }] : boxes[i].value.trim() ? [{ i: p.i, text: boxes[i].value.trim() }] : []));
    if (!words.length) return boxes[0].focus();
    tell(await api.sayPictures(w.id, words), said, done);
  });
  return el('details.ask-work', {}, el('summary', {}, fill(A.title, { n: String(list.length) })), el('p.hint', {}, A.about), form);
}

/** What it fetches from the web brought into its folder (K305). */
export function bringHome(api: LamplightApi, w: Work, n: number, done: () => void): HTMLElement {
  const O = strings.ui.offline;
  const said = el('div.hint', { role: 'status' });
  const go = el('button', { type: 'button', onclick: async () => {
    go.disabled = true;
    said.textContent = O.going;
    const r = await api.bringHome(w.id);
    if (r.how === 'done' && !r.missed.length) return tell('done', said, done);
    said.replaceChildren(r.how !== 'done' && r.got ? strings.ui.ownWords[r.how] : fill(r.got ? O.some : O.none, { got: String(r.got) }), ...(r.missed.length ? [el('ul', {}, ...r.missed.map((u) => el('li', {}, u)))] : []));
    go.disabled = false;
  } }, O.go) as HTMLButtonElement;
  return el('details.ask-work', {}, el('summary', {}, fill(O.title, { n: String(n) })), el('p.hint', {}, O.about), go, said);
}

/** A list of its headings at the top (K306). */
export function addContents(api: LamplightApi, w: Work, n: number, done: () => void): HTMLElement {
  const C = strings.ui.contentsList;
  const said = el('span.hint', { role: 'status' });
  return el('details.ask-work', {}, el('summary', {}, C.title), el('p.hint', {}, fill(C.about, { n: String(n) })),
    el('button', { type: 'button', onclick: async () => tell(await api.addContents(w.id), said, done) }, C.go), ' ', said);
}

function tell(r: HandChange, said: HTMLElement, done: () => void) {
  if (r === 'done') { sfx('success'); return done(); }
  said.textContent = strings.ui.ownWords[r];
}
