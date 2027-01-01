import type { Desk } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { minesFound, minesOf, type Mine } from '../../shared/mine';
import { openOwn } from './bench';
import { el } from './dom';

const R = strings.ui.related;
const gathered = new WeakMap<Desk, { m: Mine; low: string }[]>();

/**
 * Everything of one's own that speaks of somebody or something (plan-2.1.md K416): what was lent, the notes, the accounts, the days. Each
 * line opens where it is kept; nothing at all when there is none.
 */
export function related(desk: Desk, name: string, skip: (m: Mine) => boolean): HTMLElement | null {
  if (name.trim().length < 1) return null;
  // A list asks for one name after another: what is on the desk is gathered once.
  const mines = gathered.get(desk) ?? minesOf(desk).map((m) => ({ m, low: m.text.toLowerCase() }));
  gathered.set(desk, mines);
  const low = name.toLowerCase();
  const all = minesFound(mines.filter((x) => x.low.includes(low) && !skip(x.m)).map((x) => x.m), name, 24);
  return all.length ? el('details.person-given', {}, el('summary', {}, fill(R.title, { n: String(all.length) })), el('ul', {}, ...all.map((m) => el('li', {}, el('span.hint', {}, `${strings.ui.finder.mine[m.where]} `), el('button.link', { type: 'button', onclick: () => openOwn(m, name) }, m.shown))))) : null;
}
