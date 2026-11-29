import libraryCardUrl from '../../../assets/sprites/library-card.png';
import { conditionOf, dueOn, onLoan, readBooks, type BookId, type Cubby, type Loan } from '../../shared/books';
import { cardRows } from '../../shared/libcard';
import { offShelf, restockOn, type BookSale } from '../../shared/rivervisits';
import { fill, locale, strings } from '../../shared/i18n';
import { spineOf } from '../game/BookCase';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

/**
 * The bookshop's catalogue (plan-2.0.md J13): a page to each cubby of the bookcase, what it is about, the book list that
 * filled it and when, and its four books, each of which can be taken home while nothing else is out. A book a neighbour
 * has just bought (J33) says who, and when another copy will be in; it cannot be borrowed till then.
 */
export const bookName = (id: BookId): { title: string; author: string } =>
  (strings.ui.books.titles as Record<string, { title: string; author: string }>)[id];

/** A day as the reader says dates, month and day: 3月10日, or 10 March. */
const dayText = (day: string): string => {
  const [y, m, d] = day.split('-').map(Number);
  return new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric' }).format(new Date(y, m - 1, d));
};

export type CatalogueAt = {
  cubbies: Cubby[];
  loans: readonly Loan[];
  /** Who has come in for books this past week, and the day it is. */
  sales: readonly BookSale[];
  day: string;
  /** The page to open on, counted from 0: a cubby's place. */
  page?: number;
  onBorrow: (book: BookId, page: number) => void;
};

/** The cubby a book is in, if it is on the shelf. */
export const pageOf = (cubbies: Cubby[], book: BookId): number => Math.max(0, cubbies.findIndex((c) => c.books.includes(book)));

export function showCatalogue(at: CatalogueAt) {
  const B = strings.ui.books;
  const loan = onLoan(at.loans);
  const read = readBooks(at.loans);
  const gone = offShelf(at.sales, at.day);
  const soldTo = (book: BookId) => [...at.sales].reverse().find((s) => s.book === book && gone.has(book));
  let page = Math.min(Math.max(0, at.page ?? 0), Math.max(0, at.cubbies.length - 1));
  const body = el('div.catalogue-page', {});
  const count = el('span.catalogue-count', {});
  const prev = el('button.catalogue-prev', { type: 'button' }, B.prev) as HTMLButtonElement;
  const next = el('button.catalogue-next', { type: 'button' }, B.next) as HTMLButtonElement;
  const turn = el('div.catalogue-turn', {}, prev, count, next);
  // The library card (plan-2.0.md J41) in place of the shelf's pages, and back.
  const C = strings.ui.libcard;
  let onCard = false;
  const cardBtn = el('button.catalogue-libcard', { type: 'button', 'aria-pressed': 'false' }, C.open) as HTMLButtonElement;
  const libraryCard = () => {
    const rows = cardRows(at.loans);
    return el('div.libcard', {},
      el('img.libcard-picture', { src: libraryCardUrl, alt: '', width: 120, height: 78 }),
      el('h4.libcard-title', {}, C.title),
      rows.length
        ? el('ol.libcard-rows', {}, ...rows.map((r) => el('li.libcard-row', { 'data-book': r.book, ...(r.due ? { 'data-out': 'true' } : {}) },
            el('span.libcard-book', {}, bookName(r.book).title),
            el('span.libcard-day', {}, fill(C.lent, { day: dayText(r.day) })),
            el('span.libcard-day', {}, r.back ? fill(C.back, { day: dayText(r.back) }) : fill(C.due, { day: dayText(r.due!) })))))
        : el('p.libcard-empty', {}, C.empty));
  };
  cardBtn.addEventListener('click', () => {
    onCard = !onCard;
    cardBtn.textContent = onCard ? C.close : C.open;
    cardBtn.setAttribute('aria-pressed', String(onCard));
    draw();
  });

  const row = (book: BookId) => {
    const { title, author } = bookName(book);
    const out = loan?.book === book;
    const sold = soldTo(book);
    const action = out
      ? el('span.book-lent', {}, fill(B.lent, { day: dayText(dueOn(loan)) }))
      : sold
        ? el('span.book-sold', {}, fill(B.sold, { name: strings.guests[sold.who], day: dayText(restockOn(sold)) }))
        : loan
          ? null
          : el('button.book-borrow', { type: 'button', 'data-book': book }, B.borrow);
    action?.addEventListener('click', () => at.onBorrow(book, page));
    return el('li.book-row', { 'data-book': book, ...(out ? { 'data-lent': 'true' } : {}), ...(sold ? { 'data-sold': sold.who } : {}), ...(read.has(book) ? { 'data-read': 'true' } : {}) },
      el('span.book-spine', { style: `background:#${spineOf(book).color.toString(16).padStart(6, '0')}` }),
      el('span.book-text', {},
        el('span.book-title', {}, title),
        el('span.book-by', {}, `${author} · ${B.condition[conditionOf(book)]}`),
        read.has(book) ? el('span.book-read', {}, B.read) : null),
      action);
  };

  const draw = () => {
    body.replaceChildren();
    turn.hidden = onCard;
    if (onCard) {
      body.append(libraryCard());
      return;
    }
    const cubby = at.cubbies[page];
    if (!cubby) {
      body.append(el('p.catalogue-empty', {}, B.empty));
      count.textContent = '';
      prev.hidden = next.hidden = true;
      return;
    }
    body.append(
      // The books Uncle Page brought back from his round (plan-2.0.md J37) have no list behind them.
      el('h4.catalogue-cubby', {}, fill(B.cubby, { n: page + 1, topic: cubby.collected ? B.collectedTopic : B.topics[cubby.topic] })),
      el('p.catalogue-from', {}, cubby.collected ? fill(B.collected, { day: dayText(cubby.day) }) : fill(B.from, { title: cubby.title, day: dayText(cubby.day) })),
      el('ul.catalogue-books', {}, ...cubby.books.map(row)),
    );
    if (loan && !cubby.books.includes(loan.book)) body.append(el('p.catalogue-busy', {}, fill(B.busy, { title: bookName(loan.book).title })));
    count.textContent = fill(B.page, { n: page + 1, of: at.cubbies.length });
    prev.disabled = page === 0;
    next.disabled = page === at.cubbies.length - 1;
  };
  prev.addEventListener('click', () => { page = Math.max(0, page - 1); draw(); });
  next.addEventListener('click', () => { page = Math.min(at.cubbies.length - 1, page + 1); draw(); });
  draw();

  replaceOpen(el('div.card.paper.catalogue-card', {},
    closeButton(),
    el('div.card-scroll', {},
      el('div.catalogue-head', {}, el('div.card-title', {}, B.title), cardBtn),
      el('p.catalogue-intro', {}, B.intro),
      body,
      turn)));
}
