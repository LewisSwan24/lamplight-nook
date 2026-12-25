import type { TemplateId } from './templates';
import type { GuestId } from './types';

/** What each neighbour would like the shop to make for them (plan-2.1.md K265), as a kind of work; the words are in `ui.neighbourOrders`. */
export const NEIGHBOUR_ORDERS: Record<GuestId, TemplateId> = {
  baker: 'labels', postman: 'timetable', mechanic: 'howto', granny: 'recipe', student: 'glossary', cook: 'menu', lodger: 'moving', florist: 'plantcare',
  organizer: 'programme', pupil: 'flashcards', bookkeeper: 'sheet', dad: 'partyplan', editor: 'newsletter', mum: 'picturebook', bookseller: 'bookmarks',
};
