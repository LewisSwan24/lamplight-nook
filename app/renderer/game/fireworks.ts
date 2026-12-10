import type { Holiday } from '../../shared/holidays';
import type { Period } from './daytime';

/**
 * Fireworks over the river on New Year's night (plan-2.0.md J45). Now and then the town sets off a shell: a trail rises
 * from the water and bursts into sparks over the open sky beyond the river street, a round peony, a drooping gold willow
 * or a ring, and the water lights up a little under it. A click on the dock or the river sets off a round of your own.
 * Pure: when shells go up (by the wall clock, so the sight and the sound agree) and where each spark is at a moment;
 * FireworksView.ts draws it, along the river street from its left end.
 */
export const KINDS = ['peony', 'willow', 'ring'] as const;
export type Kind = (typeof KINDS)[number];

/** Red, gold, green, blue, pink and white. A willow is always gold. */
export const COLOURS = [0xff5a4a, 0xffd166, 0x7be07b, 0x6fb7ff, 0xff8ad8, 0xfff4d6] as const;

export const FIREWORKS = {
  /** At least one shell in every slot, sometimes two or three close together. */
  slotMs: 6000,
  riseMs: 1000,
  burstMs: { peony: 1700, willow: 2600, ring: 1500 } as Record<Kind, number>,
  radius: { peony: 22, willow: 20, ring: 18 } as Record<Kind, number>,
  sparks: { peony: 18, willow: 14, ring: 16 } as Record<Kind, number>,
  /** How far the sparks have dropped by the end. */
  fall: { peony: 6, willow: 24, ring: 2 } as Record<Kind, number>,
  /** Shells go up from the water in front of the street. */
  fromY: 172,
  /** Where the sky is open along the river street: beyond the bridge, and over the trees past the bookshop. */
  sky: [[16, 100], [510, 770]] as const,
  heights: [18, 62] as const,
  /** How long the water stays lit after a burst, and how much. */
  glowMs: 700,
  glow: 0.35,
  /** With less motion asked for, the water glows steadily while a shell is out, and nothing flies. */
  calmGlow: 0.2,
  willowColour: 0xffc861,
  trailColour: 0xffe9b0,
  /** A round from the dock: so many shells, one after another, over the sky above the dock. */
  round: { size: 4, gapMs: 650, dockX: 724, sky: [620, 770] as const },
} as const;

export type Launch = { at: number; fromX: number; x: number; y: number; kind: Kind; colour: number; seed: number };
export type Dot = { x: number; y: number; alpha: number; colour: number };
export type Shell = { phase: 'rise' | 'burst'; trail: Dot[]; sparks: Dot[]; glow: number };

export function fireworksOn(holiday: Holiday | null, period: Period): boolean {
  return holiday === 'new_year' && period === 'night';
}

/** A small seeded generator (mulberry32): the same seed, the same numbers. */
function rand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A place in the open sky, `u` along all of it. */
function skyX(u: number): number {
  const total = FIREWORKS.sky.reduce((n, [a, b]) => n + b - a, 0);
  let along = u * total;
  for (const [a, b] of FIREWORKS.sky) {
    if (along <= b - a) return Math.round(a + along);
    along -= b - a;
  }
  return FIREWORKS.sky[FIREWORKS.sky.length - 1][1];
}

function slot(k: number): Launch[] {
  const r = rand(Math.imul(k, 0x9e3779b1) ^ 0x45f1e2);
  const count = 1 + (r() < 0.35 ? 1 : 0) + (r() < 0.15 ? 1 : 0);
  const start = k * FIREWORKS.slotMs + Math.floor(r() * (FIREWORKS.slotMs - 1600));
  return Array.from({ length: count }, (_, i) => {
    const x = skyX(r());
    return {
      at: start + i * 400,
      x,
      fromX: Math.round(x + (r() - 0.5) * 16),
      y: Math.round(FIREWORKS.heights[0] + r() * (FIREWORKS.heights[1] - FIREWORKS.heights[0])),
      kind: KINDS[Math.floor(r() * KINDS.length)],
      colour: Math.floor(r() * COLOURS.length),
      seed: Math.floor(r() * 1e9),
    };
  });
}

/** The town's shells that go up from `from` up to `to` (ms by the wall clock), in order. */
export function scheduled(from: number, to: number): Launch[] {
  const out: Launch[] = [];
  for (let k = Math.floor(from / FIREWORKS.slotMs); k <= Math.floor((to - 1) / FIREWORKS.slotMs); k++) {
    for (const l of slot(k)) if (l.at >= from && l.at < to) out.push(l);
  }
  return out;
}

/** A round set off from the dock at `at`: `roll` picks the shapes, colours and where each bursts. */
export function round(at: number, roll: () => number, size: number = FIREWORKS.round.size): Launch[] {
  const first = Math.floor(roll() * KINDS.length);
  const [a, b] = FIREWORKS.round.sky;
  return Array.from({ length: size }, (_, i) => ({
    at: at + i * FIREWORKS.round.gapMs,
    fromX: FIREWORKS.round.dockX,
    x: Math.round(a + roll() * (b - a)),
    y: Math.round(FIREWORKS.heights[0] + roll() * (FIREWORKS.heights[1] - FIREWORKS.heights[0])),
    kind: KINDS[(first + i) % KINDS.length],
    colour: Math.floor(roll() * COLOURS.length),
    seed: Math.floor(roll() * 1e9),
  }));
}

/** When a shell has faded away. */
export const endOf = (l: Launch) => l.at + FIREWORKS.riseMs + FIREWORKS.burstMs[l.kind];

/** A shell at `now`: rising as a trail, or burst into sparks; null before it goes up and once it has faded. */
export function shellAt(l: Launch, now: number, calm: boolean): Shell | null {
  const t = now - l.at;
  if (t < 0 || now >= endOf(l)) return null;
  const phase = t < FIREWORKS.riseMs ? 'rise' : 'burst';
  if (calm) return { phase, trail: [], sparks: [], glow: FIREWORKS.calmGlow };
  if (phase === 'rise') {
    const p = t / FIREWORKS.riseMs;
    const trail = [0, 1, 2, 3].map((k) => {
      const q = Math.max(0, p - k * 0.04);
      const e = 1 - (1 - q) * (1 - q);
      return { x: l.fromX + (l.x - l.fromX) * e, y: FIREWORKS.fromY + (l.y - FIREWORKS.fromY) * e, alpha: 1 - k * 0.25, colour: FIREWORKS.trailColour };
    });
    return { phase, trail, sparks: [], glow: 0 };
  }
  const since = t - FIREWORKS.riseMs;
  const u = since / FIREWORKS.burstMs[l.kind];
  const r = rand(l.seed);
  const n = FIREWORKS.sparks[l.kind];
  const colour = l.kind === 'willow' ? FIREWORKS.willowColour : COLOURS[l.colour];
  const at = (angle: number, speed: number, v: number) => {
    const out = FIREWORKS.radius[l.kind] * speed * (1 - (1 - v) ** 3);
    return { x: l.x + Math.cos(angle) * out, y: l.y + Math.sin(angle) * out + FIREWORKS.fall[l.kind] * v * v };
  };
  const sparks: Dot[] = [];
  const trail: Dot[] = [];
  const fade = (1 - u) ** 1.2;
  for (let i = 0; i < n; i++) {
    const jitter = r();
    const pace = r();
    const angle = (i / n) * Math.PI * 2 + (l.kind === 'ring' ? 0 : (jitter - 0.5) * 0.3);
    const speed = l.kind === 'ring' ? 1 : 0.6 + 0.4 * pace;
    // A peony's sparks twinkle out at the end.
    const twinkle = l.kind === 'peony' && u > 0.7 && ((i * 7 + Math.floor(since / 80)) % 3 === 0) ? 0.3 : 1;
    sparks.push({ ...at(angle, speed, u), alpha: fade * twinkle, colour });
    if (l.kind === 'willow') {
      for (const [back, dim] of [[0.06, 0.5], [0.12, 0.25]] as const) {
        if (u - back > 0) trail.push({ ...at(angle, speed, u - back), alpha: fade * dim, colour });
      }
    }
  }
  const glow = Math.max(0, 1 - since / FIREWORKS.glowMs) * FIREWORKS.glow;
  return { phase, trail, sparks, glow };
}
