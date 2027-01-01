import { SHOPS, type Shop } from '../../shared/dispatch';
import { fill, strings } from '../../shared/i18n';
import { byInitials } from '../../shared/initials';
import type { CommissionMemo } from '../../shared/types';
import { el } from './dom';

const K = strings.ui.kindRow;
type Kind = { id: string; label: string; fill: string; shop: Shop };
type Group = 'mine' | Shop;
/** How many of the ones done most stand in the first row. */
const MOST = 10;
/** Before anything has been done: a few that suit most people. */
const FIRST = ['demo', 'letter', 'document', 'slides', 'sheet', 'page', 'poster', 'travel'];

/**
 * The kinds of commission on the slip (plan-2.1.md K124), more than sixty by now: the ones done most and the starred ones
 * first, the rest under the shop that makes them, or by typing. The one picked is always in sight.
 */
export function kindRow(kinds: readonly Kind[], chips: readonly HTMLButtonElement[], star: (id: string, on: boolean) => Promise<string[] | null>) {
  let group: Group = 'mine';
  let mine = new Set(FIRST);
  let starred: string[] = [];
  let past: readonly CommissionMemo[] = [];
  let chosen: string | null = null;
  const find = el('input.kind-find', { type: 'search', placeholder: fill(K.find, { n: String(kinds.length) }), 'aria-label': fill(K.find, { n: String(kinds.length) }) }) as HTMLInputElement;
  const shops = SHOPS.filter((s) => kinds.some((k) => k.shop === s));
  const tabs = (['mine', ...shops] as Group[]).map((g) => el('button.kind-tab', { type: 'button', 'data-group': g, onclick: () => { group = g; find.value = ''; draw(); } }, g === 'mine' ? K.mine : strings.ui.shelf.shops[g]));
  const keep = el('button.link.kind-star', { type: 'button', onclick: async () => {
    if (!chosen) return;
    const next = await star(chosen, !starred.includes(chosen));
    if (next) { starred = next; count(); draw(); }
  } });
  const none = el('span.hint', {}, K.none);
  const count = () => {
    const n = new Map<string, number>();
    for (const c of past) { const id = c.form?.template; if (id) n.set(id, (n.get(id) ?? 0) + 1); }
    const most = [...n].sort((a, b) => b[1] - a[1]).map(([id]) => id).slice(0, MOST);
    mine = new Set([...starred, ...most, ...(most.length + starred.length < 5 ? FIRST : [])]);
  };
  const draw = () => {
    const q = find.value.trim().toLocaleLowerCase();
    let shown = 0;
    kinds.forEach((k, i) => {
      const on = q ? `${k.label} ${k.fill}`.toLocaleLowerCase().includes(q) || byInitials(k.label, q) > 0 : group === 'mine' ? mine.has(k.id) : k.shop === group;
      chips[i].hidden = !on && k.id !== chosen;
      if (on) shown++;
    });
    none.hidden = shown > 0;
    for (const t of tabs) t.setAttribute('aria-pressed', String(!q && t.dataset.group === group));
    // In a shop with nothing done yet, the first few are there of themselves.
    keep.hidden = !chosen || (!past.length && !starred.includes(chosen) && mine.has(chosen));
    if (chosen) keep.textContent = starred.includes(chosen) ? K.unstar : K.star;
  };
  find.addEventListener('input', draw);
  // Enter in the box picks the first one found, and does not send the slip.
  find.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); chips.find((c) => !c.hidden)?.click(); });
  draw();
  return {
    row: el('div.kind-row', {}, el('div.kind-tabs', { role: 'group', 'aria-label': K.label }, ...tabs, find), el('div.template-row', {}, ...chips, none), keep),
    pick: (id: string | null) => { chosen = id; draw(); },
    know: (works: readonly CommissionMemo[], stars: readonly string[]) => { past = works; starred = [...stars]; count(); draw(); },
  };
}
