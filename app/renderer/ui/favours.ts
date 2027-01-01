import { FAVOURS, favourDone, favoursFor, favourToday, readFavours, type Favour } from '../../shared/favours';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';
import { guestFigure } from './folk';

const F = strings.ui.favours;

/** The day's favour (plan-2.1.md K46): asked, agreed to, or seen to and thanked for. */
export async function showFavour(api: LamplightApi, today: string, changed: () => void, other = 0) {
  const state = await api.shopState();
  const f = favourToday(state, today, other);
  const favours = readFavours(state.town?.favours);
  const head = (x: Favour, title: string) => [el('div.card-title', {}, fill(title, { who: strings.guests[x.who] })), guestFigure(x.who, 4)];
  const card = (...body: (Node | null)[]) => replaceOpen(el('div.card.paper.favour-card', { role: 'dialog', 'data-tool': 'favour' }, closeButton(), ...body,
    favours.done.length ? el('p.hint', {}, fill(F.count, { n: String(favours.done.length) })) : null));
  if (!f) return card(el('div.card-title', {}, F.title), el('p', {}, favours.done.some((d) => d.day === today) ? F.tomorrow : F.nobody));
  const words = F.list[f.id];
  if (favours.now && favourDone(state)) {
    await api.favour('done');
    changed();
    const n = favoursFor(favours, f.who) + 1;
    return card(...head(f, F.thanksTitle), el('blockquote', {}, words.thanks), el('p.hint', {}, fill(F.nth, { who: strings.guests[f.who], n: String(n) })),
      el('div.actions', {}, el('button.default', { type: 'button', onclick: () => closePanel() }, F.welcome)));
  }
  const how = el('p.hint', {}, F.how[f.task]);
  if (favours.now) return card(...head(f, F.nowTitle), el('blockquote', {}, words.ask), how,
    el('div.actions', {}, el('button.link', { type: 'button', onclick: async () => { await api.favour('drop'); changed(); closePanel(); } }, F.drop), el('button.default', { type: 'button', onclick: () => closePanel() }, F.going)));
  return card(...head(f, F.askTitle), el('blockquote', {}, words.ask), how,
    el('div.actions', {}, el('button', { type: 'button', onclick: () => void showFavour(api, today, changed, (other + 1) % FAVOURS.length) }, F.other),
      el('button.default', { type: 'button', onclick: async () => { await api.favour('take', f.id); changed(); void showFavour(api, today, changed); } }, F.take)));
}
