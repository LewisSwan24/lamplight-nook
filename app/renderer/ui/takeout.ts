import { splitBuy } from '../../shared/buying';
import { fill, strings } from '../../shared/i18n';
import { NEED_CHARS, NEED_MAX, RECIPE_NAME } from '../../shared/recipes';
import type { LamplightApi } from '../../shared/types';
import { whenSaid } from '../../shared/oneline';
import { sfx } from '../audio/sound';
import { openTool } from './bench';
import { el } from './dom';

const T = strings.ui.takeOut;
const MOST = 200;
/** A line without the box, the dot or the number it began with; an amount such as "3 eggs" keeps its number. */
const bare = (l: string) => l.replace(/^\s*(?:[-*\u2022\u00B7\u25CF\u25CB\u25A1\u2610\u2611\u2713]\s*|\[[ xX]?\]\s*|\d{1,2}[.\u3001)\uFF09](?!(?<=[.\uFF0E])\d)\s*)+/, '').trim();
const marked = (l: string) => bare(l) !== l.trim();

/** Lines of a work into one's own lists (plan-2.1.md K430): to buy, on the board, or as a recipe, the ticked lines being what goes in it. */
export function takeOut(api: LamplightApi, w: { id: string; title: string }, all: readonly string[]): HTMLElement {
  const said = el('span.hint', { role: 'status' });
  const box = el('details.take-out', {}, el('summary', {}, T.title)) as HTMLDetailsElement;
  // Drawn when it is opened: a long work has many lines.
  box.addEventListener('toggle', async () => {
    if (!box.open || box.childElementCount > 1) return;
    box.append(said);
    // What has a day in it comes first and is ticked (K240); without any, what stands in a list is.
    const found = (await api.datesInWork(w.id).catch(() => null)) ?? [];
    const items: { text: string; due?: string; at?: string }[] = [...found, ...[...new Set(all.map((l) => l.trim()).filter(Boolean))].filter((l) => !found.some((d) => bare(l) === bare(d.text))).map((text) => ({ text }))].slice(0, MOST);
    const listed = !found.length && items.some((x) => marked(x.text));
    const ticks = items.map((x, i) => { const t = el('input', { type: 'checkbox', onchange: () => ready() }) as HTMLInputElement; t.checked = i < found.length || (listed && marked(x.text)); return t; });
    const chosen = () => items.filter((x, i) => ticks[i].checked && bare(x.text)).map((x) => ({ ...x, text: bare(x.text) }));
    const picked = () => chosen().map((x) => x.text);
    const acts: HTMLButtonElement[] = [];
    const ready = () => { const n = picked().length; for (const a of acts) a.disabled = !n; said.textContent = n ? fill(T.picked, { n: String(n) }) : T.none; };
    const done = (words: string, tool: string) => { sfx('success'); said.replaceChildren(`${words} `, el('button.link', { type: 'button', onclick: () => openTool(tool) }, T.look)); };
    const act = (name: string, go: () => Promise<void>) => { const b = el('button', { type: 'button', onclick: () => void go() }, name) as HTMLButtonElement; acts.push(b); return b; };
    const every = (on: boolean) => { for (const t of ticks) t.checked = on; ready(); };
    box.append(el('p.hint', {}, T.about),
      el('div', {}, el('button.link', { type: 'button', onclick: () => every(true) }, T.all), ' ', el('button.link', { type: 'button', onclick: () => every(false) }, T.no)),
      el('div.tick-list.take-lines', {}, ...items.map((x, i) => el('label.toggle', {}, ticks[i], x.due ? el('b', {}, `${x.due}${x.at ? ` ${x.at}` : ''} `) : null, x.text))),
      el('div.actions', {}, said,
        act(T.buy, async () => { const list = picked().flatMap((t) => splitBuy(t, true)); if (await api.changeDesk({ do: 'addBuy', texts: list })) done(fill(strings.ui.buying.put, { n: String(list.length) }), 'buying'); }),
        act(T.notes, async () => {
          let n = 0;
          for (const x of chosen()) { if (!await api.changeDesk({ do: 'addNote', text: x.text, ...(x.due ? { due: x.due, ...(x.at ? { at: x.at } : {}) } : whenSaid(x.text, new Date(), strings.ui.mini.dayWords)), work: w.id })) break; n++; }
          if (n) done(fill(n < picked().length ? T.notesSome : T.notesDone, { n: String(n) }), 'notes'); else said.textContent = T.notesFull;
        }),
        act(T.recipe, async () => {
          const need = picked().slice(0, NEED_MAX).map((l) => [...l].slice(0, NEED_CHARS).join(''));
          const how = items.filter((x, i) => !ticks[i].checked && x.text !== w.title).map((x) => x.text).join('\n');
          if (await api.changeDesk({ do: 'keepRecipe', recipe: { name: [...w.title].slice(0, RECIPE_NAME).join(''), need, how } })) done(T.recipeDone, 'recipes'); else said.textContent = strings.ui.recipes.full;
        })));
    ready();
  });
  return box;
}
