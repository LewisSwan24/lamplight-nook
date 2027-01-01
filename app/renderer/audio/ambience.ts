import type { RoomId } from '../../shared/scenes';
import type { Period } from '../game/daytime';
import { RIVER } from '../game/town';
import type { Sky } from '../game/weather';

/**
 * The sounds of the two streets (plan-2.0.md J20), as loops under everything else: the main street's murmur, the
 * river's water, rain, and the oars on the boat ride. How loud each is for where you are, 0 to 1, before the volume
 * (mix.ts loopVolume): on the street by how far the middle of the view is from the river, crossing over the last
 * FADE pixels before the bridge; in a room only the river street's shops hear the water, and every room the rain on its
 * windows. Pure; audio/sound.ts plays them.
 */
export const LOOPS = ['water', 'street', 'rain', 'oars'] as const;
export type Loop = (typeof LOOPS)[number];

/** Where you are: out on the street with the view's middle at town x, or in a room; the sky, the hour, on the boat. */
export type Hearing = { outside: boolean; x: number; room: RoomId; sky: Sky; period: Period; riding: boolean };

/** Over how many pixels short of the bridge the murmur gives way to the water. */
export const FADE = 320;

const STREET = 0.6;
const NIGHT = { street: 0.4, water: 0.7 } as const;
const ROOM_WATER = 0.25;
const ROOM_RAIN = 0.25;
/** The rooms along the river street, where the water is heard. */
export const RIVER_ROOMS: readonly RoomId[] = ['flowershop', 'bookshop', 'clinic', 'school', 'countinghouse'];

const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function ambience(h: Hearing): Record<Loop, number> {
  const wet = h.sky === 'rain' || h.sky === 'storm';
  const night = h.period === 'night';
  if (h.riding) return { water: 1, street: 0, rain: wet ? 1 : 0, oars: 0.8 };
  if (!h.outside) {
    return { water: RIVER_ROOMS.includes(h.room) ? ROOM_WATER : 0, street: 0, rain: wet ? ROOM_RAIN : 0, oars: 0 };
  }
  const near = clamp(1 - (RIVER.x - h.x) / FADE);
  return {
    water: near * (night ? NIGHT.water : 1),
    street: STREET * (1 - near) * (night ? NIGHT.street : 1),
    rain: wet ? 0.5 + 0.5 * near : 0,
    oars: 0,
  };
}
