import rideData from '../../../assets/sprites/ride.json';
import type { Period } from './daytime';
import { CANVAS } from './layout';
import { riverOut } from './riverlife';
import type { Outside } from './streetdecor';

/**
 * A boat ride up the river (plan-2.0.md J30). The old angler rows from the dock past the backs of both streets to the
 * cafe's: the far bank (scripts/art/ride.py) goes by behind the boat, and as each shop's back comes level with it he
 * says a word, the dawn one or the evening one. The festival's lanterns or dragon boat are out on the water when they
 * are. Pure: where the bank is at each point of the way, and what is said where.
 */
export const RIDE_STOPS = ['dock', 'bookshop', 'tower', 'flowershop', 'bridge', 'post', 'bakery', 'workshop', 'studio', 'print', 'study', 'cafe'] as const;
export type RideStop = (typeof RIDE_STOPS)[number];

const DATA = rideData as unknown as { frames: Record<string, number[]>; stops: Record<RideStop, [number, number]> };
export const BANK_W = DATA.frames.bank[2];
/** Each stop's left edge and width along the bank. */
export const STOP_SPANS = DATA.stops;
/** The boat sits in the middle of the picture; what is level with it is what he talks about. */
export const LOOK_X = CANVAS.width / 2;
/** The whole way, dock to cafe. */
export const RIDE_MS = 70_000;
/** With less motion asked for, the bank does not slide: it stops at each in turn for this long. */
export const CALM_STOP_MS = 6000;

const centre = (id: RideStop) => STOP_SPANS[id][0] + STOP_SPANS[id][1] / 2;
const clampScroll = (s: number) => Math.round(Math.min(Math.max(s, 0), BANK_W - CANVAS.width));

/** The bank's left edge in view at `p` of the way (0 at the dock, 1 at the cafe), eased in and out at the ends. */
export function rideScroll(p: number): number {
  const t = Math.min(Math.max(p, 0), 1);
  const eased = t * t * (3 - 2 * t);
  const from = centre('dock') - LOOK_X;
  const to = centre('cafe') - LOOK_X;
  return clampScroll(from + (to - from) * eased);
}

/** With less motion: the bank's left edge while stopped at the `i`th stop. */
export const calmScroll = (i: number): number => clampScroll(centre(RIDE_STOPS[Math.min(i, RIDE_STOPS.length - 1)]) - LOOK_X);

/** The stop at this point of the bank, if any. */
export const stopAt = (x: number): RideStop | null => RIDE_STOPS.find((id) => x >= STOP_SPANS[id][0] && x < STOP_SPANS[id][0] + STOP_SPANS[id][1]) ?? null;

/** What is on the water today worth a word as you set off: the lanterns, the moon lanterns or the dragon boat. */
export function rideOpening(outside: Outside, period: Period): 'lantern' | 'moon' | 'dragon' | null {
  const out = riverOut(outside, period);
  if (out.lanterns) return out.lanterns === 'lotus' ? 'lantern' : 'moon';
  return out.dragonBoat ? 'dragon' : null;
}

/** His word at a stop: the first of its two at dawn, the second toward evening. */
export const rideLine = (id: RideStop, period: Period, lines: Record<RideStop, readonly string[]>): string =>
  lines[id][period === 'dusk' || period === 'night' ? 1 : 0];

/** The sky and the water behind it all, by the hour. */
export const RIDE_SKY: Record<Period, { top: number; low: number; water: number; shine: number }> = {
  dawn: { top: 0x8fa6c8, low: 0xf2c6a0, water: 0x6f8fa6, shine: 0xf6d8b8 },
  day: { top: 0x7fb0dc, low: 0xcfe4f0, water: 0x5f8fae, shine: 0xdcecf4 },
  dusk: { top: 0x4a4a7a, low: 0xe8946a, water: 0x45587a, shine: 0xf0a878 },
  night: { top: 0x1c2240, low: 0x3a3c66, water: 0x1c2a44, shine: 0x6a74a8 },
};
