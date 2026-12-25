import type { Desk } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { SWAPS, swapReady, toLeave, type Swapped } from '../../shared/swapshelf';
import type { GuestId, LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { findIcon } from './finds';
import { closeButton, replaceOpen } from './panels';

const S = strings.ui.swapShelf;
const thing = strings.ui.finds.things;
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const noteOf = (h: Swapped) => fill(S.by, { who: strings.guests[S.list[h.got].who as GuestId], note: S.list[h.got].note });

/** The little shelf under the lamp (plan-2.1.md K350): something of yours on it, something else in its place, and all that came that way. */
export async function showSwapShelf(api: LamplightApi, today: string, synced: (desk: Desk) => void, just?: Swapped) {
  const [shop, desk] = await Promise.all([api.shopState(), api.desk()]);
  const shelf = desk.swapShelf;
  const change = async (c: { do: 'leaveSwap'; id: string } | { do: 'swapBack' } | { do: 'takeSwap' }) => {
    const next = await api.changeDesk(c);
    if (!next) return;
    synced(next);
    if (c.do === 'takeSwap') sfx('success');
    void showSwapShelf(api, today, synced, c.do === 'takeSwap' ? next.swapShelf.had.at(-1) : undefined);
  };
  const mine = toLeave(shop.town?.finds, shelf);
  const now = shelf.on
    ? swapReady(shelf, today)
      ? el('div.swap-now', {}, el('p', { role: 'status' }, S.ready), el('button.default', { type: 'button', onclick: () => void change({ do: 'takeSwap' }) }, S.look))
      : el('div.swap-now', {}, findIcon(shelf.on.id, 5), el('p', { role: 'status' }, fill(S.there, { what: thing[shelf.on.id].name })), el('button.link', { type: 'button', onclick: () => void change({ do: 'swapBack' }) }, S.back))
    : mine.length
      ? el('div', {}, el('h4', {}, S.pick), el('div.swap-picks', {}, ...mine.map((f) => el('button.swap-pick', { type: 'button', 'aria-label': `${S.put} ${thing[f.id].name}`, onclick: () => void change({ do: 'leaveSwap', id: f.id }) }, findIcon(f.id, 3), el('span', {}, thing[f.id].name), el('span.hint', {}, fill(S.left, { n: String(f.n) }))))))
      : el('p.hint', {}, S.none);
  const had = [...shelf.had].reverse();
  replaceOpen(el('div.card.paper.swap-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), el('p.hint', {}, S.about),
    just ? el('blockquote.swap-got', { role: 'status' }, el('b', {}, S.list[just.got].what), el('p', {}, noteOf(just))) : null, now,
    had.length ? el('div.card-scroll', {}, el('h4', {}, fill(S.mine, { n: String(had.length) })), new Set(had.map((h) => h.got)).size >= SWAPS ? el('p.hint', {}, S.full) : null,
      el('ul.week-list', {}, ...had.map((h) => el('li', { title: noteOf(h) }, el('b', {}, S.list[h.got].what), el('span.hint', {}, ` ${dayName(h.day)} \u00B7 ${fill(S.gave, { what: thing[h.gave].name })}`), el('p', {}, noteOf(h)))))) : null));
}
