import type { Period } from './daytime';
import { SPOTS } from './riverside';
import { RIVER } from './town';
import type { Sky } from './weather';

/**
 * A snowman on the river street (plan-2.0.md J43). On a snowy day, by daylight, a click on the first patch of wildflowers
 * by the bench offers to build one there; each click after adds a step: the big ball, the head, coal eyes and a carrot
 * nose, the scarf. It stands while the snow lasts that day; once the sky turns or the day changes it is gone. Its
 * pictures are scripts/art/snowman.py's (snowman.png, snowman.json), drawn by SnowmanView.
 */

export const SNOWMAN_STEPS = 4;

/** The snowman today: the day it was built and how far. */
export type Snowman = { day: string; step: number };

/** The patch it stands on: the first wildflowers along the street, by the bench. */
const PATCH = SPOTS.find((p) => p.id === 'wildflowers')!;

/** Where its feet are, on the river street's own picture: the middle of the patch, on the bank. */
export const SNOWMAN_AT = { x: PATCH.x - RIVER.x + PATCH.w / 2, y: PATCH.y + PATCH.h + 1 } as const;

/** Whether a click on the wildflowers at `x` (the town's) is on the snowman's patch. */
export const snowmanSpot = (x: number): boolean => x >= PATCH.x && x < PATCH.x + PATCH.w;

/** One can be started in the snow by daylight; one begun goes on being built while it snows. */
export const canStart = (sky: Sky, period: Period): boolean => sky === 'snow' && period !== 'night';

/** The snowman as it stands now: none once the snow has stopped or on another day. */
export const standing = (s: Snowman | null, day: string, sky: Sky): Snowman | null => (s && s.day === day && sky === 'snow' ? s : null);

/** One step more, a new one from the ball; the scarf is the last. */
export const build = (s: Snowman | null, day: string): Snowman => ({ day, step: Math.min((s?.step ?? 0) + 1, SNOWMAN_STEPS) });

/** Its picture after `step` steps on snowman.png. */
export const snowmanFrame = (step: number) => `snowman-${step}`;
