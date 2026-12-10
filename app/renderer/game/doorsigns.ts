import { HOURS_SHOPS, type HoursShop, type ShopState } from '../../shared/hours';
import { doorOf, TOWN } from './town';

/**
 * The little signs on a post by each shop's door (plan-2.0.md J18, scripts/art/doorsigns.py): open, at lunch, closed
 * or resting, in pictures. Where they stand, just past the door with their foot on the line the river street's
 * blackboards stand on, and which one a click is on. StreetScene draws them and turns them by the clock.
 */
export const SIGN = { w: 10, h: 16 } as const;

/** The pictures on door-signs.png, left to right. */
export const SIGN_FRAMES: readonly ShopState[] = ['open', 'lunch', 'closed', 'rest'];

/** The top left of the shop's sign, in town pixels. */
export const signAt = (id: HoursShop): { x: number; y: number } => ({ x: doorOf(id).x + 8, y: TOWN.kerb + 6 - SIGN.h });

/** The shop whose sign is at (x, y), if any. */
export function signHit(x: number, y: number): HoursShop | null {
  return HOURS_SHOPS.find((id) => {
    const s = signAt(id);
    return x >= s.x && x < s.x + SIGN.w && y >= s.y && y < s.y + SIGN.h;
  }) ?? null;
}
