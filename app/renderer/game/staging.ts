import type { Teller } from '../../shared/stories';
import { TOWER_STAGES, type TowerStage } from '../../shared/tower';
import { CAMERA_W, cameraFor, RIVER } from './town';

/**
 * The tower being mended, played out on the street (plan-2.0.md J22). Each step the year's story moves the tower on gets
 * a short scene, once: the view goes over to the tower, the neighbours who did the work walk up from both ends, say their
 * piece one after another while the new part goes on, and walk off again; when it is lit the bell strikes for the first
 * time. Pure: who, where and when at any moment of it. StreetScene plays it, main.ts starts it and says the lines.
 */
export const SHOWS = TOWER_STAGES.slice(1) as Exclude<TowerStage, 'stopped'>[];
export type Show = (typeof SHOWS)[number];

/** Told once: kept with the other things told (markTold). */
export const showTold = (show: Show) => `tower_show_${show}`;

/** The scene for the tower going from `before` to `after`: the last step, if it went forward at all. */
export function showFor(before: TowerStage, after: TowerStage): Show | null {
  return TOWER_STAGES.indexOf(after) > TOWER_STAGES.indexOf(before) ? (after as Show) : null;
}

/** Who comes to each: the neighbours whose chapters did that part of the work, and everyone for the first stroke. */
export const CAST: Record<Show, readonly Teller[]> = {
  scaffold: ['mechanic', 'postman', 'student'],
  roof: ['mechanic', 'baker', 'bookseller'],
  face: ['granny', 'student', 'florist'],
  hands: ['mechanic', 'bookseller', 'granny'],
  lit: ['granny', 'mechanic', 'student', 'baker', 'postman', 'florist', 'bookseller'],
};

/** How the new part goes on: built up from the ground, laid from the left, let down from the top, or simply there. */
export const REVEAL: Record<Show, 'up' | 'left' | 'down' | 'fade'> = { scaffold: 'up', roof: 'left', face: 'down', hands: 'fade', lit: 'fade' };

/** Lines said in each, one after another (locales ui.shows.<show>). */
export const SHOW_LINES = 3;

const PAN_MS = 1500;
const ENTER_MS = 600;
const ENTER_GAP_MS = 450;
const SPEED = 48;
const LINE_MS = 3200;
const OFFSTAGE = 12;
/** The middle of the tower, and the view that has it in the middle. */
const MID = RIVER.tower.x + 28;

export type ShowPlan = {
  show: Show;
  from: number;
  camera: number;
  cast: { who: Teller; from: number; to: number; enter: number; arrive: number; leaveMs: number }[];
  /** When everyone is there and the first line is said. */
  arrived: number;
  reveal: { at: number; ms: number; how: (typeof REVEAL)[Show] };
  strike: number | null;
  leave: number;
  ms: number;
};

/** The scene for `show`, the view starting from `from` (its scrollX). */
export function showPlan(show: Show, from: number): ShowPlan {
  const camera = cameraFor(MID);
  const names = CAST[show];
  const spacing = names.length <= 3 ? 22 : 12;
  const cast = names.map((who, i) => {
    // From each end in turn, to a place in a row at the foot of the tower.
    const start = i % 2 === 0 ? camera + CAMERA_W + OFFSTAGE : camera - OFFSTAGE;
    const to = Math.round(MID + (i - (names.length - 1) / 2) * spacing);
    const walk = (Math.abs(to - start) / SPEED) * 1000;
    const enter = ENTER_MS + i * ENTER_GAP_MS;
    return { who, from: start, to, enter, arrive: enter + walk, leaveMs: walk };
  });
  const arrived = Math.round(Math.max(PAN_MS, ...cast.map((c) => c.arrive)));
  const reveal = { at: arrived + 800, ms: 2 * LINE_MS, how: REVEAL[show] };
  const leave = arrived + SHOW_LINES * LINE_MS;
  return {
    show, from, camera, cast, arrived, reveal, leave,
    strike: show === 'lit' ? reveal.at + reveal.ms : null,
    ms: Math.round(leave + Math.max(...cast.map((c) => c.leaveMs))),
  };
}

export type ShowFrame = {
  camera: number;
  people: { who: Teller; x: number; facing: 'left' | 'right' | 'up'; walking: boolean }[];
  /** How much of the new part is on, 0 to 1. */
  reveal: number;
  /** The line being said, or none. */
  line: number | null;
  struck: boolean;
  done: boolean;
};

const ease = (f: number) => (f < 0.5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2);
const clamp = (f: number) => Math.min(1, Math.max(0, f));

/** Where everything is `t` ms into the scene. */
export function showAt(plan: ShowPlan, t: number): ShowFrame {
  const done = t >= plan.ms;
  const camera = Math.round(plan.from + (plan.camera - plan.from) * ease(clamp(t / PAN_MS)));
  const people = done ? [] : plan.cast.map((c) => {
    const way = c.to > c.from ? 'right' : 'left';
    const back = way === 'right' ? 'left' : 'right';
    if (t < c.enter) return { who: c.who, x: c.from, facing: way, walking: false } as const;
    if (t < c.arrive) return { who: c.who, x: Math.round(c.from + (c.to - c.from) * ((t - c.enter) / (c.arrive - c.enter))), facing: way, walking: true } as const;
    if (t < plan.leave) return { who: c.who, x: c.to, facing: 'up', walking: false } as const;
    const f = clamp((t - plan.leave) / c.leaveMs);
    return { who: c.who, x: Math.round(c.to + (c.from - c.to) * f), facing: back, walking: f < 1 } as const;
  });
  const into = t - plan.arrived;
  return {
    camera,
    people: people.map((p) => ({ ...p })),
    reveal: clamp((t - plan.reveal.at) / plan.reveal.ms),
    line: into >= 0 && t < plan.leave ? Math.floor(into / LINE_MS) : null,
    struck: plan.strike !== null && t >= plan.strike,
    done,
  };
}
