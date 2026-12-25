import { fill, locale, strings } from '../../shared/i18n';
import { GLASSES_MOST, lastWeek, type Water } from '../../shared/water';
import { el } from './dom';

const W = strings.ui.water;

/** The glasses on the counter (plan-2.1.md K158), on the day's sheet: a click fills one, a click on the last full one takes it back. */
export function waterPart(water: Water, today: string, set: (of: { n?: number; goal?: number }) => void): HTMLElement[] {
  const n = water.days[today] ?? 0;
  const all = Math.min(GLASSES_MOST, Math.max(water.goal, n + 1));
  const goal = el('input', { type: 'number', min: 1, max: GLASSES_MOST, value: water.goal, 'aria-label': W.goal, 'data-at': 'goal', onchange: () => set({ goal: Number(goal.value) }) }) as HTMLInputElement;
  return [
    el('div.glasses', { role: 'group', 'aria-label': W.title }, ...Array.from({ length: all }, (_, i) => el(`button.glass${i < n ? '.full' : ''}`, { type: 'button', 'aria-pressed': String(i < n), 'aria-label': fill(W.glass, { n: String(i + 1) }), 'data-at': `w${i}`, onclick: () => set({ n: i + 1 === n ? n - 1 : i + 1 }) }, el('i')))),
    el('p', {}, n >= water.goal ? fill(W.enough, { n: String(n) }) : fill(W.count, { n: String(n), goal: String(water.goal) })),
    el('div.water-week', {}, ...lastWeek(water, today).map((d) => el('div', {}, el('b', {}, String(d.n)), el('span.hint', {}, new Intl.DateTimeFormat(locale(), { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${d.day}T00:00:00Z`)))))),
    el('label.water-goal', {}, W.goal, goal),
  ];
}
