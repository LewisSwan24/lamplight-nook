import type { RoomId } from '../../shared/scenes';
import { streetOf, STREETS, type StreetId } from '../../shared/town';
import { DOCK_AT } from './riverside';
import { FRONTS, RIVER, streetAt, type ShopId } from './town';

/**
 * The map of the town on a card (plan-2.0.md J16): the two streets, the first above the river street, each shop on them
 * in its order along the street, who is in it and who stands by its door, and where you are. Pure: the shop's main.ts
 * says who is where, ui/townmap.ts draws it.
 */

/** Who is where: in each room (as many as are known), out on the street at a town x, and what you are looking at. */
export type MapInput = {
  inside: Partial<Record<RoomId, string[]>>;
  out: { who: string; x: number }[];
  here: { room: RoomId } | { x: number };
};
export type MapShop = { id: ShopId; inside: string[]; door: string[]; here: boolean };
export type MapStreet = { id: StreetId; shops: MapShop[]; bridge: string[]; dock: string[] };

/** How far either way of the dock's planks someone still counts as on it. */
const DOCK = { left: RIVER.x + DOCK_AT.x - 8, right: RIVER.x + DOCK_AT.x + 48 };

/** The door nearest x on the street x is on. */
const nearestDoor = (x: number): ShopId => {
  const street = streetAt(x);
  return FRONTS.filter((f) => streetOf(f.id) === street).reduce((a, b) => (Math.abs(b.door - x) < Math.abs(a.door - x) ? b : a)).id;
};

export function townMap(input: MapInput): MapStreet[] {
  const here = 'room' in input.here ? input.here.room : nearestDoor(input.here.x);
  const streets: MapStreet[] = STREETS.map((id) => ({
    id,
    shops: FRONTS.filter((f) => streetOf(f.id) === id).sort((a, b) => a.x - b.x)
      .map((f) => ({ id: f.id, inside: [...(input.inside[f.id] ?? [])], door: [], here: f.id === here })),
    bridge: [],
    dock: [],
  }));
  const [main, river] = streets;
  for (const { who, x } of input.out) {
    if (x >= RIVER.bridge.x && x < RIVER.bridge.x + RIVER.bridge.w) main.bridge.push(who);
    else if (x >= DOCK.left && x < DOCK.right && who === 'angler') river.dock.push(who);
    else streets.flatMap((s) => s.shops).find((s) => s.id === nearestDoor(x))!.door.push(who);
  }
  return streets;
}

/** How long the view takes to walk along the street from one x to another: quick when near, two seconds at most. */
export const travelMs = (from: number, to: number): number => (from === to ? 0 : Math.min(2000, Math.max(250, Math.abs(to - from) * 2)));
