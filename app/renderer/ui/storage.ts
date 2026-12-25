import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, Room } from '../../shared/types';
import { el } from './dom';

const R = strings.ui.room;
const ORDER = ['works', 'versions', 'pictures', 'backups', 'recordings', 'previews', 'logs'] as const;
const CLEARED = ['backups', 'recordings', 'previews', 'logs'] as const;
type Cleared = (typeof CLEARED)[number];
const size = (b: number) => (b < 1000 ? '0 KB' : b < 1e6 ? `${Math.round(b / 1e3)} KB` : b < 1e9 ? `${(b / 1e6).toFixed(b < 1e7 ? 1 : 0)} MB` : `${(b / 1e9).toFixed(2)} GB`);

/** How much room the shop takes (plan-2.1.md K26), counted when asked for, and what can go. */
export function roomRow(api: LamplightApi): HTMLElement {
  const body = el('div.room-rows', {});
  const count = el('button.sticker', { type: 'button', onclick: async () => {
    count.disabled = true;
    body.replaceChildren(el('div.hint', {}, R.counting));
    draw(await api.roomTaken());
    count.disabled = false;
  } }, R.count) as HTMLButtonElement;
  const draw = (r: Room) => {
    const most = Math.max(1, ...ORDER.map((k) => r[k]));
    body.replaceChildren(...ORDER.map((k) => {
      const can = CLEARED.includes(k as Cleared) && (k === 'backups' ? r.oldBackups : r[k]) > 0;
      const clear = can ? el('button.link', { type: 'button', onclick: async () => {
        // Asked twice: there is no getting it back.
        if (!clear!.classList.contains('sure')) { clear!.classList.add('sure'); clear!.textContent = fill(R.sure, { size: size(k === 'backups' ? r.oldBackups : r[k]) }); return; }
        draw(await api.clearRoom(k as Cleared));
      } }, k === 'backups' ? R.clearOld : R.clear) : null;
      return el('div.room-row', {}, el('span.room-name', {}, el('b', {}, R.names[k]), el('span.hint', {}, R.about[k])),
        el('span.room-bar', { 'aria-hidden': 'true' }, el('span', { style: `width:${Math.max(1, Math.round((r[k] / most) * 100))}%` })), el('span.room-size', {}, size(r[k])), clear ?? el('span', {}));
    }), el('p.hint', {}, fill(R.total, { size: size(ORDER.reduce((n, k) => n + r[k], 0)) })));
  };
  return el('div', {}, el('div.hint', {}, R.text), el('div.actions', {}, count), body);
}
