import belfryData from '../../../assets/sprites/belfry.json';
import { handsMove, type TowerStage } from '../../shared/tower';
import type { Period } from './daytime';
import { CANVAS } from './layout';
import { RIDE_SKY } from './ride';
import { dayLine } from './riverside';

/**
 * Inside the old clock tower (plan-2.0.md J17). Once the scaffolding is up the door is open: three floors one above the
 * other, the door at the bottom, the clock's works in the middle and the bell at the top, each as far mended as the tower
 * is outside. Once the hands are on the gears tick round, the pendulum swings and the bell is up on its yoke; lit, it
 * swings as it strikes the hour. Pure: the floors, what is where, what each says, how the works move. The picture is
 * scripts/art/belfry.py's; game/TowerInside.ts draws it.
 */
export const FLOORS = ['ground', 'works', 'bell'] as const;
export type Floor = (typeof FLOORS)[number];

export const BELFRY_THINGS = ['stairs', 'corner', 'gears', 'pendulum', 'bell', 'face', 'window'] as const;
export type BelfryThing = (typeof BELFRY_THINGS)[number];

type Spot = { id: BelfryThing; x: number; y: number; w: number; h: number };
const DATA = belfryData as unknown as { floor: number; height: number; spots: Spot[]; scope: { x: number; y: number; w: number; h: number } };

/** Each floor is a picture high; the whole inside is three. */
export const FLOOR_H = DATA.floor;
export const INSIDE_H = DATA.height;
/** What can be clicked, where it is in the whole picture (belfry.json `spots`). */
export const SPOTS: readonly Spot[] = DATA.spots;

/** Where the view's top edge is to see the whole of `floor`: the bell at the top, the door at the bottom. */
export const floorScroll = (floor: Floor): number => (FLOORS.length - 1 - FLOORS.indexOf(floor)) * FLOOR_H;

/** Which floor a height in the picture is on. */
export const floorOf = (y: number): Floor => FLOORS[Math.max(0, Math.min(FLOORS.length - 1, FLOORS.length - 1 - Math.floor(y / FLOOR_H)))];

/** The floor in sight with the view's top edge at `scroll`. */
export const viewFloor = (scroll: number): Floor => floorOf(scroll + CANVAS.height / 2);

/** One flight up (`1`) or down (`-1`) the stairs; no further than the bell or the door. */
export const climb = (floor: Floor, way: 1 | -1): Floor => FLOORS[Math.max(0, Math.min(FLOORS.length - 1, FLOORS.indexOf(floor) + way))];

/** Which floor a thing is on. */
export const thingFloor = (id: BelfryThing): Floor => {
  const s = SPOTS.find((p) => p.id === id)!;
  return floorOf(s.y + s.h / 2);
};

/** What is under a point in the picture, if anything. */
export const insideAt = (x: number, y: number): BelfryThing | null =>
  SPOTS.find((s) => x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h)?.id ?? null;

/** The telescope on the bell floor (plan-2.0.md J46), where it can be clicked: there once the tower is lit. */
export const SCOPE = DATA.scope;
export const scopeAt = (x: number, y: number, stage: TowerStage): boolean =>
  stage === 'lit' && x >= SCOPE.x && x < SCOPE.x + SCOPE.w && y >= SCOPE.y && y < SCOPE.y + SCOPE.h;

/** The door is boarded up until the scaffolding goes up. */
export const canEnter = (stage: TowerStage): boolean => stage !== 'stopped';

/** The works go, as the hands outside do, from the fifth look. */
export const works = (stage: TowerStage): boolean => handsMove(stage);
/** The bell is up on its yoke from the same look; before that it waits on the boards. */
export const bellHung = (stage: TowerStage): boolean => handsMove(stage);
/** The string of bulbs is on once the tower is lit, after dark. */
export const lightsOn = (stage: TowerStage, period: Period): boolean => stage === 'lit' && (period === 'dusk' || period === 'night');
/** How the stone takes the evening and the night; at dawn and by day it is as drawn. */
const STONE_TINT: Record<Period, number> = { dawn: 0xffffff, day: 0xffffff, dusk: 0xc8b8c8, night: 0x8a88b0 };
/** The tower inside at an hour: the sky through the openings, the tint on the stone and the works, and the bulbs. */
export const insideLook = (stage: TowerStage, period: Period) => ({ sky: RIDE_SKY[period], tint: STONE_TINT[period], lights: lightsOn(stage, period) });

/** The pendulum's beat: one swing each way every two seconds, and the gears move on a quarter of a tooth each beat. */
export const BEAT_MS = 1000;
const SWING_DEG = 10;
/** Which of a gear's four turns shows at `time`, turning `dir` (1 one way, -1 the other); still while stopped. */
export const gearFrame = (time: number, dir: 1 | -1, going: boolean): number =>
  going ? (((Math.floor(time / BEAT_MS) * dir) % 4) + 4) % 4 : 0;
/** How far the pendulum is from straight down at `time`, in degrees; straight down while stopped. */
export const pendulumAngle = (time: number, going: boolean): number => (going ? SWING_DEG * Math.sin((time / (BEAT_MS * 2)) * 2 * Math.PI) : 0);
/** One swing of the bell for each stroke, as long as the sound waits between strokes (audio/sound.ts). */
export const BELL_SWING_MS = 1800;

type Mended = Exclude<TowerStage, 'stopped'>;
/** The words inside (`ui.belfry`): the card at the door, the strip's buttons, and what each floor and thing says. */
export type BelfryStrings = {
  offer: string; go: string; no: string; up: string; down: string; out: string; rang: string; quiet: string;
  names: Record<Floor, string>;
  floors: Record<Floor, Record<Mended, string>>;
  things: Record<BelfryThing, { plain: string[] } & Record<Mended, string>>;
};

/** What a floor looks like as you come up (or down) to it, in this look. */
export const floorLine = (floor: Floor, stage: TowerStage, B: BelfryStrings): string => B.floors[floor][stage as Mended];

/** A thing's line for a click: the one for this look first, then the plain ones, going round with `turn`. */
export const insideLine = (id: BelfryThing, stage: TowerStage, turn: number, B: BelfryStrings): string =>
  dayLine(B.things[id] as unknown as Record<string, string | string[]>, [stage], turn);
