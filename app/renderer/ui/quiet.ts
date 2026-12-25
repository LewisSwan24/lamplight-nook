import { HOURS } from '../../shared/comfort';
import { strings } from '../../shared/i18n';
import type { LamplightApi, Settings } from '../../shared/types';
import { el } from './dom';

/** Quiet hours in the settings (plan-2.1.md K56): from an hour to an hour, the same one twice for never. */
export function quietRow(api: LamplightApi, settings: Settings, changed: (s: Settings) => void): HTMLElement {
  const Q = strings.ui.comfort;
  const pick = (label: string, at: number, save: (h: number) => Promise<Settings>) => {
    const box = el('select', { 'aria-label': `${Q.quiet} ${label}` }, ...HOURS.map((h) => el('option', { value: h, selected: h === at }, `${h}:00`))) as HTMLSelectElement;
    box.addEventListener('change', async () => changed(await save(Number(box.value))));
    return el('label', {}, label, ' ', box);
  };
  return el('section', {}, el('h4', {}, Q.quiet), el('div.quiet-row', {},
    pick(Q.quietFrom, settings.quietFrom, (quietFrom) => api.saveSettings({ quietFrom })),
    pick(Q.quietTo, settings.quietTo, (quietTo) => api.saveSettings({ quietTo }))),
  el('div.hint', {}, Q.quietHint));
}
