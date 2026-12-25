import { readFed, SEEDS, type Fed, type Seed } from '../../shared/birds';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

const S = strings.ui.seeds;

/** A handful for the birds (plan-2.1.md K126): one kind a day, and what it brings. */
export async function showSeeds(api: LamplightApi, today: string, put: (fed: Fed) => void) {
  const fed = readFed((await api.shopState()).town?.fed);
  const now = fed?.day === today ? fed : null;
  replaceOpen(el('div.card.paper', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title), el('p', {}, now ? fill(S.out, { seed: S.names[now.seed] }) : S.about),
    now ? null : el('div.birthday-presents', {}, ...(Object.keys(SEEDS) as Seed[]).map((s) => el('button', { type: 'button', onclick: async () => {
      const next = await api.feedBirds(s);
      if (!next) return;
      put(next);
      closePanel();
    } }, el('b', {}, S.names[s]), el('span.hint', {}, S.brings[s])))),
    fed ? el('p.hint', {}, fill(S.days, { n: String(fed.n) })) : null));
}
