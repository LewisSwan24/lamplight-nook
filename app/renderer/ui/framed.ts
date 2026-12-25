import { hangingOn } from '../../shared/framed';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

const F = strings.ui.framed;

/**
 * The picture on the wall close up (plan-2.1.md K15), and the others that take their turn: go through them, keep one up
 * for good, take one down, or open the work it is of.
 */
export async function showFramed(api: LamplightApi, today: string, changed: () => void, at?: string) {
  const list = (await api.desk()).framed;
  const now = list.find((f) => f.id === at) ?? hangingOn(list, today);
  if (!now) return closePanel();
  const i = list.indexOf(now);
  const go = (by: number) => void showFramed(api, today, changed, list[(i + by + list.length) % list.length].id);
  const act = async (change: Parameters<LamplightApi['changeDesk']>[0], next?: string) => {
    await api.changeDesk(change);
    changed();
    await showFramed(api, today, changed, next);
  };
  const img = el('img', { alt: now.title }) as HTMLImageElement;
  const said = el('div.hint', { role: 'status' });
  replaceOpen(el('div.card.paper.framed-card', { role: 'dialog' },
    closeButton(), el('div.card-title', {}, now.title),
    el('div.framed-frame', {}, img),
    el('div.framed-turn', {},
      list.length > 1 ? el('button', { type: 'button', 'aria-label': F.before, onclick: () => go(-1) }, '\u2190') : null,
      el('span', {}, list.length > 1 ? fill(F.count, { n: String(i + 1), all: String(list.length) }) : ''),
      list.length > 1 ? el('button', { type: 'button', 'aria-label': F.after, onclick: () => go(1) }, '\u2192') : null),
    el('label.toggle', {}, el('input', { type: 'checkbox', checked: Boolean(now.pinned), onchange: () => void act({ do: 'pinFramed', id: now.pinned ? null : now.id }, now.id) }), F.pin),
    said,
    el('div.actions', {},
      el('button', { type: 'button', onclick: () => void act({ do: 'dropFramed', id: now.id }) }, F.down),
      now.work ? el('button.default', { type: 'button', onclick: async () => { if (!(await api.openWork(now.work!))) said.textContent = strings.ui.shelf.gone; } }, F.open) : null)));
  const src = await api.framedPicture(now.id);
  if (src) img.src = src;
}
