import { guestbookPages, type GuestbookEntry } from '../../shared/guestbook';
import type { Holiday } from '../../shared/holidays';
import { fill, locale, strings } from '../../shared/i18n';
import type { GuestId } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

type GuestbookWords = { title: string; label: string; empty: string; prev: string; next: string; page: string; more: string; lines: Record<GuestId, string[]>; holidays: Record<Holiday, string[]> };
const words = () => (strings.ui as unknown as { guestbook: GuestbookWords }).guestbook;

/** The line a neighbour wrote, in the reader's language: one of their own, or the festival's. */
export const guestbookLine = (e: Pick<GuestbookEntry, 'who' | 'n' | 'holiday'>) => (e.holiday ? words().holidays[e.holiday][e.n] : words().lines[e.who][e.n]);

const dayOf = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }).format(new Date(y, m - 1, d));
};

/** One line in the book: what was written, in the hand, and who wrote it under it. */
export const guestbookEntry = (e: Pick<GuestbookEntry, 'who' | 'n' | 'holiday'>) =>
  el('div.guestbook-entry', { 'data-who': e.who, ...(e.holiday ? { 'data-holiday': e.holiday } : {}) },
    el('p.guestbook-line', {}, guestbookLine(e)), el('span.guestbook-who', {}, `— ${strings.guests[e.who]}`));

/**
 * The guestbook on the home shop's counter (plan-2.0.md J47): a paper card, a day to a page, opening at the latest day;
 * each line in the hand it was written in, with who wrote it.
 */
export function showGuestbook(book: readonly GuestbookEntry[], page?: number) {
  const G = words();
  const pages = guestbookPages(book);
  const at = Math.max(0, Math.min(page ?? pages.length - 1, pages.length - 1));
  const day = pages[at];
  const turn = (to: number) => () => showGuestbook(book, to);
  const card = el('div.card.paper.guestbook-card', day ? { 'data-day': day.day } : {},
    closeButton(),
    el('div.card-scroll', {},
      el('div.card-title', {}, G.title),
      day ? el('h4.guestbook-day', {}, dayOf(day.day)) : el('p.guestbook-empty', {}, G.empty),
      ...(day ? day.entries.map(guestbookEntry) : [])),
    pages.length > 1 ? el('div.guestbook-turn', {},
      el('button.guestbook-prev', { type: 'button', disabled: at === 0, onclick: turn(at - 1) }, G.prev),
      el('span.guestbook-page', {}, fill(G.page, { n: at + 1, all: pages.length })),
      el('button.guestbook-next', { type: 'button', disabled: at === pages.length - 1, onclick: turn(at + 1) }, G.next)) : null);
  replaceOpen(card);
}
