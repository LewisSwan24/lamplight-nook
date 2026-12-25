import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import type { Season } from '../game/weather';
import { el } from './dom';

const B = strings.ui.farBank;
type Spot = keyof typeof B.spots;
/** Only then: the rest are there all the year. */
const WHEN: Partial<Record<Spot, Season[]>> = { yard: ['autumn'], persimmon: ['autumn', 'winter'], melons: ['summer'], stove: ['winter', 'spring'] };
const EACH = 3;
/** Come this often, one is known there. */
const KNOWN = 4;
const mixed = <T>(list: readonly T[]) => list.map((x) => ({ x, r: Math.random() })).sort((a, b) => a.r - b.r).map((o) => o.x);

/** A walk on the far bank before the boat goes back (plan-2.1.md K303): three places at a time, and what there is to see in each. */
export function farBank(api: LamplightApi, season: Season, home: () => void): HTMLElement {
  const said = el('div.ferry-said', { 'aria-live': 'polite' });
  const spots = mixed((Object.keys(B.spots) as Spot[]).filter((s) => WHEN[s]?.includes(season) ?? true)).slice(0, EACH);
  const go = async (s: Spot, b: HTMLButtonElement) => {
    b.disabled = true;
    sfx('click');
    const n = (await api.changeDesk({ do: 'walkFar', spot: s }))?.farBank[s] ?? 1;
    const place = B.spots[s];
    // Once known there, the word for a friend; after that the others come round again.
    said.append(el('p', {}, el('b', {}, place.name), ' ', n === KNOWN ? place.known : place.lines[(n > KNOWN ? n - 2 : n - 1) % place.lines.length]));
    said.lastElementChild!.scrollIntoView({ block: 'nearest' });
    if (buttons.every((x) => x.disabled)) left.textContent = B.late;
  };
  const buttons = spots.map((s) => { const b: HTMLButtonElement = el('button', { type: 'button', onclick: () => void go(s, b) }, B.spots[s].name) as HTMLButtonElement; return b; });
  const left = el('p.hint', { role: 'status' }, fill(B.time, { n: String(spots.length) }));
  return el('div.far-bank', {}, left, el('div.kind-chips', {}, ...buttons), said, el('div.actions', {}, el('button.default', { type: 'button', onclick: home }, B.home)));
}
