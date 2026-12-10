import { fill, locale, strings } from '../../shared/i18n';
import type { GuestId } from '../../shared/types';
import type { MapShop, MapStreet } from '../game/townmap';
import type { ShopId } from '../game/town';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

/**
 * The town map card (plan-2.0.md J16): the first street, the bridge and the river street, each shop a tile with who
 * is in it and who is at its door. A shop's name closes the card and walks the view there (`go`).
 */
export function showTownMap(streets: MapStreet[], go: (id: ShopId) => void, old?: () => void, hours: (id: ShopId) => string | null = () => null) {
  const M = strings.ui.map;
  const list = new Intl.ListFormat(locale(), { style: 'short', type: 'conjunction' });
  const names = (ids: string[]) => list.format(ids.map(nameOf));
  const tile = (s: MapShop) => el(`div.map-shop${s.here ? '.here' : ''}`, { 'data-shop': s.id },
    el('button.map-go', { type: 'button', onclick: () => { closePanel(); go(s.id); } }, strings.ui.town.shops[s.id]),
    ...(s.here ? [el('span.map-here', {}, M.here)] : []),
    // At lunch, closed or on its day off (plan-2.0.md J18).
    ...(hours(s.id) ? [el('span.map-hours', {}, hours(s.id)!)] : []),
    el(`div.map-inside${s.inside.length ? '' : '.empty'}`, {}, s.inside.length ? names(s.inside) : M.nobody),
    ...(s.door.length ? [el('div.map-door', {}, fill(M.door, { names: names(s.door) }))] : []));
  const street = (st: MapStreet) => el('section.map-street', { 'data-street': st.id },
    el('h4.map-street-name', {}, M.streets[st.id]),
    el('div.map-shops', {}, ...st.shops.map(tile)),
    ...(st.dock.length ? [el('div.map-dock', {}, fill(M.dock, { names: names(st.dock) }))] : []));
  const [main, river] = streets;
  const bridge = el('div.map-bridge', {}, main.bridge.length ? fill(M.bridge, { names: names(main.bridge) }) : M.bridgeName);
  replaceOpen(el('div.card.paper.map-card', {},
    closeButton(),
    el('div.card-scroll', {},
      el('div.card-title', {}, M.title),
      el('p.map-hint', {}, M.hint),
      street(main), bridge, street(river),
      // Once Uncle Page's old map is put together, the town as it was (plan-2.0.md J29).
      ...(old ? [el('button.map-old', { type: 'button', onclick: old }, strings.ui.oldmap.show)] : []))));
}

/** Someone on the map: one of the staff, a neighbour, or the old angler on the dock (plan-2.0.md J15). */
function nameOf(who: string): string {
  if (who === 'angler') return strings.ui.map.angler;
  return (strings.actors as Record<string, string>)[who] ?? strings.guests[who as GuestId] ?? who;
}
