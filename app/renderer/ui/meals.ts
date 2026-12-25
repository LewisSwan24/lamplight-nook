import type { Desk, DeskChange } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { another, eaten, MEAL_CHARS, mondayOf, weekDays } from '../../shared/meals';
import { dishesIn, shopping } from '../../shared/recipes';
import { cook } from './recipes';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

const E = strings.ui.meals;
const say = (day: string, how: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale(), { ...how, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** The week's meals (plan-2.1.md K119): a line for each, one out of what was eaten before for the asking, and the lot handed over for a shopping list. */
export async function showMeals(api: LamplightApi, today: string, shop: (want: string) => void, monday = mondayOf(today)) {
  let desk: Desk = await api.desk();
  const days = weekDays(monday);
  const change = async (c: DeskChange) => { const next = await api.changeDesk(c); if (next) desk = next; return next; };
  const go = (by: number) => void showMeals(api, today, shop, weekDays(new Date(Date.parse(`${monday}T00:00:00Z`) + by * 7 * 86_400_000).toISOString().slice(0, 10))[0]);
  const said = el('span.hint', { role: 'status' });
  const boxes = days.map((day) => E.meals.map((meal, i) => {
    const box = el('input', { type: 'text', maxlength: MEAL_CHARS, value: desk.meals[day]?.[i] ?? '', list: `meals-${i}`, 'aria-label': `${say(day, { weekday: 'long' })} ${meal}`, onchange: () => void change({ do: 'setMeal', day, meal: i, words: box.value }) }) as HTMLInputElement;
    return box;
  }));
  // The way to make what is written, beside it (plan-2.1.md K429).
  const recipesOf = (words: string) => dishesIn(desk.recipes, words).flatMap((n) => desk.recipes.find((r) => r.name.toLocaleLowerCase() === n.toLocaleLowerCase()) ?? []);
  const hows = boxes.map((of) => of.map((b) => {
    const box = el('span.meal-how');
    const draw = () => box.replaceChildren(...recipesOf(b.value).map((r) => el('button.link', { type: 'button', title: fill(E.how, { name: r.name }), 'aria-label': fill(E.how, { name: r.name }), onclick: () => cook(api, today, r, undefined, () => void showMeals(api, today, shop, monday), E.back) }, E.howShort)));
    b.addEventListener('input', draw);
    draw();
    return box;
  }));
  const pick = async (d: number, i: number) => {
    const words = another(desk.meals, i, days);
    if (!words) { said.textContent = E.noOther; return; }
    said.textContent = '';
    boxes[d][i].value = words;
    boxes[d][i].dispatchEvent(new Event('input'));
    await change({ do: 'setMeal', day: days[d], meal: i, words });
  };
  const planned = () => boxes.flatMap((of, d) => { const got = of.map((b, i) => (b.value.trim() ? `${E.meals[i]} ${b.value.trim()}` : '')).filter(Boolean); return got.length ? [`${say(days[d], { weekday: 'long' })}${E.colon}${got.join(E.join)}`] : []; });
  replaceOpen(el('div.card.paper.meals-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, E.title),
    el('div.peek-turn', {}, el('button.peek-step', { type: 'button', 'aria-label': E.before, onclick: () => go(-1) }, '\u2190'), el('b', {}, fill(E.week, { from: say(days[0], { month: 'long', day: 'numeric' }), to: say(days[6], { month: 'long', day: 'numeric' }) })), el('button.peek-step', { type: 'button', 'aria-label': E.after, onclick: () => go(1) }, '\u2192')),
    ...E.meals.map((_, i) => el('datalist', { id: `meals-${i}` }, ...[...new Set([...desk.recipes.map((r) => r.name), ...eaten(desk.meals, i).slice(0, 60)])].map((w) => el('option', { value: w })))),
    el('div.card-scroll', {}, el('div.meals', {}, el('span'), ...E.meals.map((m) => el('b', { 'aria-hidden': 'true' }, m)),
      ...days.flatMap((day, d) => [el(`span.meal-day${day === today ? '.today' : ''}`, {}, say(day, { weekday: 'short', day: 'numeric' })), ...boxes[d].map((b, i) => el('span.meal', {}, b, el('button.link', { type: 'button', title: E.another, 'aria-label': E.another, onclick: () => void pick(d, i) }, '\u21BB'), hows[d][i]))]))),
    // What the week's recipes ask for, a note for each thing (plan-2.1.md K145).
    el('div.actions', {}, said, desk.recipes.length ? el('button', { type: 'button', onclick: async () => {
      const { list, without } = shopping(desk.recipes, boxes.flat().map((b) => b.value));
      if (!list.length) return void (said.textContent = E.noRecipe);
      said.textContent = await change({ do: 'addBuy', texts: list }) ? fill(strings.ui.buying.put, { n: String(list.length) }) + (without.length ? ` ${fill(strings.ui.buying.without, { names: without.join(E.join) })}` : '') : strings.ui.buying.full;
    } }, strings.ui.buying.toList) : null, el('button.default', { type: 'button', onclick: () => {
      const list = planned();
      if (!list.length) { said.textContent = E.empty; return; }
      closePanel();
      shop(fill(E.want, { list: list.join('\n') }));
    } }, E.shop))));
}
