import type { Holiday } from '../../shared/holidays';
import type { Period } from './daytime';
import { DRAGON_BOAT, WATER } from './riverlife';

/**
 * Small things at three festivals on the river street (plan-2.0.md J25). On the lantern festival evening the street's
 * two lamps carry riddle lanterns, and a click on one asks the riddles in turn. On the dragon boat festival, by day, a
 * click on the bridge starts a race of three boats down the river, once you have guessed which will win. At
 * mid-autumn, from dusk, the moon comes up over the trees beyond the bridge, and the bench takes a plate of mooncakes.
 */
export type Moment = 'riddles' | 'race' | 'moon';

export function momentOf(holiday: Holiday | null, period: Period): Moment | null {
  const evening = period === 'dusk' || period === 'night';
  if (holiday === 'lantern' && evening) return 'riddles';
  if (holiday === 'dragon_boat' && period !== 'night') return 'race';
  if (holiday === 'mid_autumn' && evening) return 'moon';
  return null;
}

/** How many riddles there are (locales ui.festivals.riddles.list). */
export const RIDDLES = 8;

/** The riddles in the order they are asked this festival: all of them, from a place the day picks. */
export function riddleOrder(day: string): number[] {
  const start = [...day].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) % RIDDLES;
  return Array.from({ length: RIDDLES }, (_, i) => (start + i) % RIDDLES);
}

/** Where the riddle lanterns hang on the river street: under the arm of each of its two lamps. */
export const RIDDLE_LAMPS = [{ x: 104, y: 84 }, { x: 512, y: 84 }] as const;

export const BOATS = ['red', 'yellow', 'blue'] as const;
export type Boat = (typeof BOATS)[number];

/** The race: from the bridge end to the far end, one lane each; the winner home in `WIN_MS`, the others after. */
export const RACE = { from: DRAGON_BOAT.from, to: DRAGON_BOAT.to, lanes: [WATER.top + 11, WATER.top + 18, WATER.bottom - 1], winMs: 14_000, behindMs: [700, 2200], lingerMs: 2500 } as const;
export type RacePlan = { winner: Boat; finish: Record<Boat, number>; phase: Record<Boat, number>; ms: number };

/** A race: `roll` picks the winner first, then how far behind the other two come and how each one surges. */
export function racePlan(roll: () => number): RacePlan {
  const winner = BOATS[Math.min(BOATS.length - 1, Math.floor(roll() * BOATS.length))];
  const finish = {} as Record<Boat, number>;
  const phase = {} as Record<Boat, number>;
  for (const b of BOATS) {
    finish[b] = b === winner ? RACE.winMs : RACE.winMs + RACE.behindMs[0] + roll() * (RACE.behindMs[1] - RACE.behindMs[0]);
    phase[b] = roll() * Math.PI * 2;
  }
  return { winner, finish, phase, ms: Math.max(...Object.values(finish)) };
}

/**
 * The race `t` ms after the start: each boat's place, the first one home once it is, and whether it is over. A boat's
 * pace rises and falls a little about the steady one, never so much that it goes back.
 */
export function raceAt(plan: RacePlan, t: number) {
  const span = RACE.to - RACE.from;
  const boats = BOATS.map((boat, i) => {
    const p = Math.min(1, Math.max(0, t / plan.finish[boat]));
    const surge = 0.06 * p * (1 - p) * Math.sin(p * Math.PI * 2 + plan.phase[boat]);
    return { boat, x: Math.round(RACE.from + span * Math.min(1, p + surge)), y: RACE.lanes[i] };
  });
  return { boats, first: t >= plan.finish[plan.winner] ? plan.winner : null, done: t >= plan.ms + RACE.lingerMs };
}

/** The moon over the trees beyond the bridge: up from behind them, coming clear as it rises, in `riseMs`. */
export const MOON = { x: 44, from: 86, to: 26, riseMs: 40_000 } as const;

export function moonAt(since: number, calm: boolean): { x: number; y: number; alpha: number } {
  const p = calm ? 1 : Math.min(1, Math.max(0, since / MOON.riseMs));
  const eased = 1 - (1 - p) * (1 - p);
  return { x: MOON.x, y: Math.round(MOON.from + (MOON.to - MOON.from) * eased), alpha: Math.min(1, p * 3) };
}

/** Where the plate of mooncakes sits on the bench: at its right end, clear of the cat who naps in the middle. */
export const MOONCAKES_AT = { x: 625, y: 118 } as const;
