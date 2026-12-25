import { strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { showDice } from './dice';
import { el } from './dom';
import { showLots } from './lots';
import { showTeams } from './teams';

/** Leaving it to chance: one of several drawn (plan-2.1.md K88), dice and a coin (K155), or names dealt into groups (K172), on one card. */
const WAYS = { lots: showLots, dice: showDice, teams: showTeams } as const;
type Way = keyof typeof WAYS;
let last: Way = 'lots';
export function luckTabs(api: LamplightApi, at: Way): HTMLElement {
  last = at;
  return el('div.kind-chips', { role: 'group', 'aria-label': strings.ui.luck.title }, ...(Object.keys(WAYS) as Way[]).map((w) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(w === at), onclick: () => openLuck(api, w) }, strings.ui[w].title)));
}
export const openLuck = (api: LamplightApi, way: Way = last) => void WAYS[way](api);
