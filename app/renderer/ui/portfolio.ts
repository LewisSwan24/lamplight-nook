import { PORTFOLIO_MAX, PORTFOLIO_TITLE, PORTFOLIO_WORDS, type Portfolio } from '../../shared/portfolio';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, Work } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { workIconEl } from './shelf';

const P = strings.ui.portfolio;

/**
 * Binding works into a book (plan-2.1.md K13): the picked ones on top in their order, each with its words, the rest below
 * to add. The first time the starred works are in it already; after that it opens as it was left.
 */
export async function showPortfolio(api: LamplightApi, back: () => void) {
  const [{ works }, desk, settings] = await Promise.all([api.shopState(), api.desk(), api.getSettings()]);
  const there = new Map(works.map((w) => [w.id, w]));
  const starred = works.filter((w) => w.star).slice(0, PORTFOLIO_MAX);
  const book: Portfolio = desk.book
    ? { ...desk.book, works: desk.book.works.filter((w) => there.has(w.id)) }
    : { title: fill(P.defaultTitle, { name: settings.name }), by: settings.name, intro: '', works: starred.map((w) => ({ id: w.id, words: w.note ?? '' })) };
  const said = el('div.hint', { role: 'status' });
  const field = (label: string, key: 'title' | 'by', max: number) => {
    const input = el('input', { type: 'text', value: book[key], maxlength: max }) as HTMLInputElement;
    input.addEventListener('input', () => { book[key] = input.value; });
    return el('label', {}, label, input);
  };
  const intro = el('textarea', { rows: 2, maxlength: PORTFOLIO_WORDS, placeholder: P.introHint }) as HTMLTextAreaElement;
  intro.value = book.intro;
  intro.addEventListener('input', () => { book.intro = intro.value; });
  const picked = el('ol.book-picked');
  const rest = el('ul.book-rest');
  const keep = () => api.changeDesk({ do: 'keepBook', book });
  const save = el('button.default', { type: 'button', onclick: async () => {
    save.setAttribute('disabled', '');
    said.textContent = P.binding;
    await keep();
    const done = await api.savePortfolio(book);
    save.removeAttribute('disabled');
    said.textContent = done === 'saved' ? P.saved : done === 'cancelled' ? '' : P.failed;
  } }, P.save);
  const move = (i: number, by: number) => {
    const [w] = book.works.splice(i, 1);
    book.works.splice(i + by, 0, w);
    draw();
    picked.children[i + by]?.querySelector<HTMLElement>(by < 0 ? '.up' : '.down')?.focus();
  };
  const pickedRow = (id: string, i: number) => {
    const w = there.get(id) as Work;
    const words = el('textarea', { rows: 1, maxlength: PORTFOLIO_WORDS, placeholder: P.wordsHint, 'aria-label': fill(P.wordsFor, { title: w.title }) }) as HTMLTextAreaElement;
    words.value = book.works[i].words;
    words.addEventListener('input', () => { book.works[i].words = words.value; });
    return el('li', { 'data-id': id }, workIconEl(w.icon), el('div.book-one', {}, el('b', {}, w.title), words),
      el('div.book-moves', {},
        el('button.link.up', { type: 'button', disabled: i === 0, 'aria-label': fill(P.up, { title: w.title }), onclick: () => move(i, -1) }, '\u2191'),
        el('button.link.down', { type: 'button', disabled: i === book.works.length - 1, 'aria-label': fill(P.down, { title: w.title }), onclick: () => move(i, 1) }, '\u2193'),
        el('button.link', { type: 'button', onclick: () => { book.works.splice(i, 1); draw(); } }, P.out)));
  };
  const count = el('h4');
  function draw() {
    const inBook = new Set(book.works.map((w) => w.id));
    count.textContent = fill(P.inBook, { n: String(book.works.length) });
    picked.replaceChildren(...book.works.map((w, i) => pickedRow(w.id, i)));
    rest.replaceChildren(...works.filter((w) => !inBook.has(w.id)).map((w) => el('li', {}, workIconEl(w.icon), el('span', {}, w.title), el('span.hint', {}, w.date),
      el('button.link', { type: 'button', disabled: book.works.length >= PORTFOLIO_MAX, onclick: () => { book.works.push({ id: w.id, words: w.note ?? '' }); draw(); } }, P.add))));
    save.toggleAttribute('disabled', !book.works.length);
  }
  draw();
  replaceOpen(el('div.card.paper.book-card', { role: 'dialog' },
    closeButton(),
    el('div.card-title', {}, P.title), el('p.hint', {}, P.about),
    el('div.card-scroll', {},
      el('div.book-front', {}, field(P.name, 'title', PORTFOLIO_TITLE), field(P.by, 'by', PORTFOLIO_TITLE), el('label.wide', {}, P.intro, intro)),
      count, picked, el('h4', {}, P.rest), rest),
    said,
    el('div.actions', {}, el('button', { type: 'button', onclick: async () => { await keep(); back(); } }, P.back), save)));
}
