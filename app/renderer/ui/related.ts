import type { Desk } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { minesFound, minesOf, type Mine } from '../../shared/mine';
import { openOwn } from './bench';
import { el } from './dom';

const R = strings.ui.related;

/**
 * Everything of one's own that speaks of somebody or something (plan-2.1.md K416): what was lent, the notes, the accounts, the days. Each
 * line opens where it is kept; nothing at all when there is none.
 */
export function related(desk: Desk, name: string, skip: (m: Mine) => boolean): HTMLElement | null {
  if (name.trim().length < 1) return null;
  const all = minesFound(minesOf(desk).filter((m) => !skip(m) && m.text.toLowerCase().includes(name.toLowerCase())), name, 24);
  return all.length ? el('details.person-given', {}, el('summary', {}, fill(R.title, { n: String(all.length) })), el('ul', {}, ...all.map((m) => el('li', {}, el('span.hint', {}, `${strings.ui.finder.mine[m.where]} `), el('button.link', { type: 'button', onclick: () => openOwn(m, name) }, m.shown))))) : null;
}
