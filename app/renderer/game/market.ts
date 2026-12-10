import { STALLS, type StallId } from '../../shared/market';
import { RIVER, TOWN } from './town';

/**
 * Where the night market's stalls stand on the bridge (plan-2.0.md J19, shared/market.ts): four side by side from the
 * bridge's near end, short of the lamp, their foot on the line the blackboards and door signs stand on. Each keeper
 * stands behind the counter. And the spot on the bookcase at home where the thing you took home stands.
 */
export const STALL = { w: 22, h: 40 } as const;
const GAP = 1;

export const stallAt = (id: StallId): { x: number; y: number } =>
  ({ x: RIVER.bridge.x + 2 + STALLS.indexOf(id) * (STALL.w + GAP), y: TOWN.kerb + 6 - STALL.h });

/** The stall at (x, y), if any. */
export function stallHit(x: number, y: number): StallId | null {
  return STALLS.find((id) => {
    const s = stallAt(id);
    return x >= s.x && x < s.x + STALL.w && y >= s.y && y < s.y + STALL.h;
  }) ?? null;
}

/** The keeper's feet, behind the middle of the counter: drawn over the stall's back and under its counter. */
export const keeperAt = (id: StallId): { x: number; y: number } => ({ x: stallAt(id).x + STALL.w / 2, y: stallAt(id).y + 30 });

/** Where each picture is on market.png: a back (poles, awning) and a front (counter, wares) per stall, then the things to take home. */
export const marketFrame = (id: StallId, part: 'back' | 'front' | 'keepsake'): [number, number, number, number] => {
  const i = STALLS.indexOf(id);
  return part === 'keepsake' ? [i * KEEPSAKE.w, STALL.h, KEEPSAKE.w, KEEPSAKE.h] : [(i * 2 + (part === 'front' ? 1 : 0)) * STALL.w, 0, STALL.w, STALL.h];
};

/** The thing taken home, on the cafe's bookcase between the card stack and the borrowed book (BookCase.lentSpot). */
export const KEEPSAKE = { w: 10, h: 12 } as const;
export const KEEPSAKE_AT = { x: 27, y: 117 - KEEPSAKE.h } as const;
