import { MINI_CORNERS, MINI_SIZES } from '../../shared/comfort';
import { MINI_PARTS } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, Settings } from '../../shared/types';
import { el } from './dom';

/** Which corner the little window stands in, and how big (plan-2.1.md K80), in the settings. */
export function miniPlaceRow(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  const M = strings.ui.mini;
  const pick = <T extends string | number>(label: string, list: readonly T[], name: (v: T) => string, at: T, save: (v: T) => Partial<Settings>) => {
    const box = el('select', { 'aria-label': `${M.place} ${label}` }, ...list.map((v) => el('option', { value: v, selected: v === at }, name(v)))) as HTMLSelectElement;
    box.addEventListener('change', async () => changed(await api.saveSettings(save(list[box.selectedIndex]))));
    return el('label', {}, label, ' ', box);
  };
  // What it shows (plan-2.1.md K128): kept on the desk, so the window hears of it at once.
  const parts = el('div.access-rows');
  void api.desk().then((desk) => parts.replaceChildren(...MINI_PARTS.map((p) => {
    const box = el('input', { type: 'checkbox', checked: desk.mini.includes(p), onchange: () => void api.changeDesk({ do: 'miniPart', part: p, on: box.checked }) }) as HTMLInputElement;
    return el('label.toggle', {}, box, M.parts[p]);
  })));
  return el('section', {}, el('h4', {}, M.place), el('div.quiet-row', {},
    pick(M.corner, MINI_CORNERS, (c) => M.corners[c], settings.miniCorner, (miniCorner) => ({ miniCorner })),
    pick(M.size, MINI_SIZES, (s) => fill(M.times, { n: String(s) }), settings.miniSize, (miniSize) => ({ miniSize }))), el('div.hint', {}, M.partsLabel), parts);
}
