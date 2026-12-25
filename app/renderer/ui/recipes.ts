import type { Desk, DeskChange } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { canCook, HOW_CHARS, RECIPE_NAME, scaled, timesIn, wholeRecipe, type Recipe } from '../../shared/recipes';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const R = strings.ui.recipes;

/** The recipes (plan-2.1.md K145): by name, with a word to look for. */
export async function showRecipes(api: LamplightApi, today: string) {
  const desk = await api.desk();
  const list = el('ul.recipe-list');
  const find = el('input', { type: 'search', placeholder: R.find, 'aria-label': R.find, oninput: () => draw() }) as HTMLInputElement;
  const draw = () => {
    const q = find.value.trim().toLocaleLowerCase();
    const some = [...desk.recipes].filter((r) => !q || [r.name, ...r.need].join(' ').toLocaleLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name, locale()));
    // Several things typed: what can be made of them, and what each still lacks (plan-2.1.md K538).
    const have = q.split(/[,\uff0c\u3001;\uff1b\s]+/).filter(Boolean);
    const from = have.length > 1 && !some.length ? canCook(desk.recipes, have) : [];
    if (from.length) return void list.replaceChildren(...from.map((c) => el('li', {}, el('button.link', { type: 'button', onclick: () => cook(api, today, c.recipe) }, c.recipe.name), el('span.hint', {}, c.missing.length ? fill(R.lacks, { what: c.missing.slice(0, 5).join(R.join) }) : R.all))));
    list.replaceChildren(...(some.length ? some.map((r) => el('li', {}, el('button.link', { type: 'button', onclick: () => cook(api, today, r) }, r.name), el('span.hint', {}, r.need.slice(0, 5).join(R.join)))) : [el('li.hint', {}, desk.recipes.length ? R.nothing : R.none)]));
  };
  draw();
  replaceOpen(el('div.card.paper.recipes-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, R.title), desk.recipes.length ? find : null, el('div.card-scroll', {}, list),
    el('div.actions', {}, el('button.default', { type: 'button', onclick: () => write(api, today) }, R.add))));
}

/** One to cook by: large words, things to tick off, for as many as there are. */
export function cook(api: LamplightApi, today: string, r: Recipe, serves = r.serves ?? 0, back: () => void = () => void showRecipes(api, today), backWords: string = R.back) {
  const said = el('span.hint', { role: 'status' });
  const by = r.serves ? serves / r.serves : 1;
  const change = async (c: DeskChange): Promise<Desk | null> => { const d = await api.changeDesk(c); if (!d) said.textContent = R.full; return d; };
  const need = r.need.map((n) => scaled(n, by));
  // A time in the words starts a timer called after the dish (plan-2.1.md K429).
  const how: (string | Node)[] = [];
  let done = 0;
  for (const t of timesIn(r.how)) {
    const words = r.how.slice(t.at, t.end);
    how.push(r.how.slice(done, t.at), el('button.link.recipe-time', { type: 'button', title: fill(R.timer, { time: words }), 'aria-label': fill(R.timer, { time: words }), onclick: async () => { if (await change({ do: 'startTimer', name: r.name, minutes: t.minutes })) said.textContent = fill(R.timerOn, { time: words }); } }, words));
    done = t.end;
  }
  how.push(r.how.slice(done));
  replaceOpen(el('div.card.paper.recipe-page', { role: 'dialog' }, closeButton(), el('div.card-title', {}, r.name),
    r.serves ? el('div.recipe-for', {}, el('button.peek-step', { type: 'button', 'aria-label': R.fewer, disabled: serves <= 1, onclick: () => cook(api, today, r, serves - 1, back, backWords) }, '\u2212'), el('span', {}, fill(R.serves, { n: String(serves) })), el('button.peek-step', { type: 'button', 'aria-label': R.more, disabled: serves >= 40, onclick: () => cook(api, today, r, serves + 1, back, backWords) }, '+')) : null,
    el('div.card-scroll', {}, el('ul.recipe-need', {}, ...need.map((n) => el('li', {}, el('label', {}, el('input', { type: 'checkbox' }), el('span', {}, n))))), el('p.recipe-how', {}, ...how)),
    el('div.actions', {}, said,
      el('button.link', { type: 'button', onclick: async () => { if (await change({ do: 'dropRecipe', id: r.id })) void showRecipes(api, today); } }, R.drop),
      el('button.link', { type: 'button', onclick: () => write(api, today, r) }, R.edit),
      need.length ? el('button', { type: 'button', onclick: async () => { said.textContent = await change({ do: 'addBuy', texts: need }) ? fill(strings.ui.buying.put, { n: String(need.length) }) : strings.ui.buying.full; } }, R.toNote) : null,
      el('button', { type: 'button', onclick: async () => { if (await change({ do: 'setMeal', day: today, meal: 2, words: r.name })) said.textContent = R.tonightDone; } }, R.tonight),
      el('button.default', { type: 'button', onclick: back }, backWords))));
}

function write(api: LamplightApi, today: string, r?: Recipe) {
  const said = el('span.hint', { role: 'status' });
  const name = el('input', { type: 'text', maxlength: RECIPE_NAME, required: true, value: r?.name ?? '', placeholder: R.name, 'aria-label': R.name }) as HTMLInputElement;
  const serves = el('input', { type: 'number', min: 1, max: 40, value: r?.serves ?? 2, 'aria-label': R.forHow }) as HTMLInputElement;
  const need = el('textarea', { rows: 6, placeholder: R.need, 'aria-label': R.need }) as HTMLTextAreaElement;
  const how = el('textarea', { rows: 6, maxlength: HOW_CHARS, placeholder: R.how, 'aria-label': R.how }) as HTMLTextAreaElement;
  need.value = r?.need.join('\n') ?? '';
  how.value = r?.how ?? '';
  const form = el('form.recipe-form', {}, el('div.recipe-top', {}, name, el('label', {}, R.forHow, serves)), need, how, el('div.actions', {}, said, el('button', { type: 'button', onclick: () => void showRecipes(api, today) }, R.cancel), el('button.default', { type: 'submit' }, R.keep)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const desk = await api.changeDesk({ do: 'keepRecipe', recipe: { id: r?.id, name: name.value, need: need.value.split(/\r?\n/), how: how.value, serves: Number(serves.value) } });
    if (desk) void showRecipes(api, today);
    else said.textContent = R.full;
  });
  // The whole of one copied from elsewhere goes to its places by itself, while there is nothing written yet (plan-2.1.md K464).
  form.addEventListener('paste', (ev) => {
    const e = ev as ClipboardEvent;
    const got = need.value.trim() || how.value.trim() ? null : wholeRecipe(e.clipboardData?.getData('text/plain') ?? '');
    if (!got) return;
    e.preventDefault();
    name.value ||= got.name;
    [need.value, how.value] = [got.need.join('\n'), got.how];
    if (got.serves) serves.value = String(got.serves);
    said.textContent = R.parted;
  });
  replaceOpen(el('div.card.paper.recipe-page', { role: 'dialog' }, closeButton(), el('div.card-title', {}, r ? R.edit : R.add), el('div.card-scroll', {}, form)));
  name.focus();
}
