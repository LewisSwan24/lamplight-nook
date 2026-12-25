import { fill, strings } from '../../shared/i18n';
import { el } from './dom';

const P = strings.ui.picks;
type Pick = { quote: string; ask: string };
/** What has been marked in each work and not handed in yet; until the shop is closed. */
const marked = new Map<string, Pick[]>();
const QUOTE_CHARS = 160;

let hand: (id: string, title: string, words: string, then: () => void, picture?: string) => void = () => {};
/** Who takes the marks on as a round of changes. */
export const onPicks = (f: typeof hand) => { hand = f; };

/** The rings drawn on a picture (plan-2.1.md K188) go the same way. */
export const handIn = (...args: Parameters<typeof hand>) => hand(...args);

/** The marks as the words of one round: each with the place it is about. */
export const picksText = (list: readonly Pick[]) => list.map((p, i) => `${i + 1}. ${p.quote ? `${fill(P.place, { quote: p.quote })} ` : ''}${p.ask}`).join('\n');

/**
 * Marking a work while looking at it (plan-2.1.md K63): select a place in its words, say what to change, go on, and hand
 * in all of it as one round.
 */
export function picksFor(work: { id: string; title: string }, words: () => HTMLElement | null): HTMLElement {
  const list = el('ol.picks');
  const go = el('button.default', { type: 'button', onclick: () => {
    const mine = (marked.get(work.id) ?? []).filter((p) => p.ask.trim());
    if (mine.length) hand(work.id, work.title, picksText(mine), () => marked.delete(work.id));
  } }, P.go) as HTMLButtonElement;
  const ready = () => { go.disabled = !(marked.get(work.id) ?? []).some((p) => p.ask.trim()); };
  const draw = () => {
    const mine = marked.get(work.id) ?? [];
    list.replaceChildren(...mine.map((p) => {
      const ask = el('input', { type: 'text', maxlength: 300, value: p.ask, placeholder: P.how, 'aria-label': p.quote ? fill(P.place, { quote: p.quote }) : P.whole }) as HTMLInputElement;
      ask.addEventListener('input', () => { p.ask = ask.value; ready(); });
      ask.addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); });
      return el('li', {}, el('span.hint', {}, p.quote ? fill(P.place, { quote: p.quote }) : P.whole), el('div', {}, ask,
        el('button.link', { type: 'button', 'aria-label': P.drop, onclick: () => { marked.set(work.id, mine.filter((x) => x !== p)); draw(); } }, '\u00D7')));
    }));
    go.hidden = !mine.length;
    ready();
  };
  const add = el('button.link.pick-add', { type: 'button', onpointerdown: (e: Event) => e.preventDefault(), onclick: () => {
    const chosen = window.getSelection();
    const text = chosen && words()?.contains(chosen.anchorNode) ? chosen.toString().replace(/\s+/g, ' ').trim() : '';
    marked.set(work.id, [...(marked.get(work.id) ?? []), { quote: [...text].length > QUOTE_CHARS ? `${[...text].slice(0, QUOTE_CHARS).join('')}\u2026` : text, ask: '' }]);
    draw();
    Array.from(list.querySelectorAll('input')).at(-1)?.focus();
  } }, P.add);
  draw();
  return el('div.picks-box', {}, el('div', {}, add, ' ', el('span.hint', {}, P.hint)), list, go);
}
