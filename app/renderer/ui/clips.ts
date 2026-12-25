import { CLIP_CHARS, clipsFound, type Clip } from '../../shared/clips';
import type { Desk, DeskChange } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { DECK_NAME } from '../../shared/decks';
import { el } from './dom';
import { fixLink } from './fix';
import { closeButton, replaceOpen } from './panels';

const C = strings.ui.clips;
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** The scrapbook (plan-2.1.md K57): find, copy, throw away, write one in, and take the ticked ones to a new slip. */
export async function showClips(api: LamplightApi, order: (want: string) => void) {
  let desk = await api.desk();
  const picked = new Set<string>();
  const said = el('p.hint', { role: 'status' });
  const list = el('ul.clips', { tabindex: 0 });
  const change = async (c: DeskChange) => {
    const next: Desk | null = await api.changeDesk(c);
    if (next) desk = next;
    said.textContent = next ? '' : C.full;
    draw();
    return !!next;
  };
  const use = el('button.default', { type: 'button', onclick: () => order(fill(C.want, { clips: desk.clips.filter((c) => picked.has(c.id)).map(quote).join('\n\n') })) }, C.use) as HTMLButtonElement;
  const row = (c: Clip) => {
    const tick = el('input', { type: 'checkbox', 'aria-label': C.pick, onchange: () => { if (tick.checked) picked.add(c.id); else picked.delete(c.id); use.disabled = !picked.size; } }) as HTMLInputElement;
    tick.checked = picked.has(c.id);
    return el('li.clip', {}, tick, el('div', {}, el('blockquote', {}, c.text), el('span.hint', {}, [c.from ? fill(C.from, { title: c.from }) : '', dayName(c.day)].filter(Boolean).join(' \u00B7 ')),
      el('div.clip-acts', {},
        el('button.link', { type: 'button', onclick: async () => { await api.copyText(c.text); said.textContent = C.copied; } }, C.copy),
        c.work ? el('button.link', { type: 'button', onclick: async () => { if (!(await api.openWork(c.work!))) said.textContent = strings.ui.shelf.gone; } }, C.open) : null,
        fixLink([...c.text].slice(0, 20).join(''), () => [{ key: 'text', label: C.write, value: c.text, in: 'area', max: CLIP_CHARS }], (patch) => change({ do: 'putRight', of: 'clips', id: c.id, patch })),
        el('button.link', { type: 'button', onclick: () => { picked.delete(c.id); void change({ do: 'dropClip', id: c.id }); } }, C.drop))));
  };
  function draw() {
    const found = clipsFound(desk.clips, search.value);
    list.replaceChildren(...(found.length ? found.map(row) : [el('li.hint', {}, desk.clips.length ? C.noMatch : C.none)]));
    use.disabled = !picked.size;
  }
  const search = el('input', { type: 'search', placeholder: C.search, 'aria-label': C.search, oninput: () => draw() }) as HTMLInputElement;
  const own = el('textarea', { rows: 2, maxlength: CLIP_CHARS, placeholder: C.write, 'aria-label': C.write }) as HTMLTextAreaElement;
  const form = el('form.clip-form', {}, own, el('button', { type: 'submit' }, C.add));
  form.addEventListener('submit', async (e) => { e.preventDefault(); if (own.value.trim() && (await change({ do: 'addClip', text: own.value }))) own.value = ''; });
  draw();
  replaceOpen(el('div.card.paper.clips-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.title), search, el('div.card-scroll', {}, list), form, said,
    el('div.actions', {}, el('button', { type: 'button', onclick: async () => { if (desk.clips.length && (await api.saveText(`# ${C.title}\n\n${clipsFound(desk.clips, search.value).map(quote).join('\n\n')}\n`, C.title))) said.textContent = C.saved; } }, C.save), use)));
  search.focus();
}
const quote = (c: Clip) => `${c.text.split('\n').map((l) => `> ${l}`).join('\n')}${c.from ? `\n> \u2014 ${c.from}` : ''}`;

/** "Cut out" beside a work's words: what is selected in `words` goes in the scrapbook. */
export function clipButton(api: LamplightApi, words: () => HTMLElement | null, from: { id: string; title: string }): HTMLElement {
  const b = el('button.link.clip-cut', { type: 'button', onpointerdown: (e: Event) => e.preventDefault(), onclick: async () => {
    const chosen = window.getSelection();
    const text = chosen && words()?.contains(chosen.anchorNode) ? chosen.toString().trim() : '';
    if (!text) return void (b.textContent = C.selectFirst);
    b.textContent = (await api.changeDesk({ do: 'addClip', text, from: from.title, work: from.id })) ? C.cutDone : C.full;
  } }, C.cut);
  // Something else selected: ready for the next.
  document.addEventListener('selectionchange', function again() { if (!b.isConnected) { if (b.dataset.shown) document.removeEventListener('selectionchange', again); return; } b.dataset.shown = '1'; b.textContent = C.cut; });
  return b;
}

/** "A word to learn" beside a text (plan-2.1.md K422): what is selected becomes a card, with the sentence it stands in on the back, in a deck called after the book. */
export function wordButton(api: LamplightApi, words: () => HTMLElement | null, title: string): HTMLElement {
  const b = el('button.link.clip-cut', { type: 'button', onpointerdown: (e: Event) => e.preventDefault(), onclick: async () => {
    const chosen = window.getSelection();
    const text = chosen && words()?.contains(chosen.anchorNode) ? chosen.toString().trim() : '';
    if (!text || [...text].length > 40) return void (b.textContent = C.wordFirst);
    const line = (chosen!.anchorNode!.parentElement?.closest('p, li, td, blockquote, h1, h2, h3') ?? words()!).textContent ?? '';
    const sentence = line.split(/(?<=[.!?\u3002\uFF01\uFF1F\u2026])/).find((s) => s.includes(text))?.trim() || line.trim();
    const desk = await api.changeDesk({ do: 'addDeck', name: [...title].slice(0, DECK_NAME).join(''), text: '', cards: [{ q: text, a: [...sentence].slice(0, 300).join('') }] });
    b.textContent = desk ? C.wordKept : C.wordFull;
    if (desk) setTimeout(() => { if (b.isConnected) b.textContent = C.word; }, 1500);
  } }, C.word);
  return b;
}
