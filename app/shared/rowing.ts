/** Rowing the ferry over oneself (plan-2.1.md K322). Pure: how the boat answers the oars and the stream. */
export type Boat = { /** How far over, 0 to 1. */ p: number; /** How fast, a second. */ v: number; /** Beside its course, -1 to 1: the stream pulls to the right. */ d: number; turn: number; last: 'left' | 'right' | null; strokes: number };
export const launch = (): Boat => ({ p: 0, v: 0, d: 0, turn: 0, last: null, strokes: 0 });
const FASTEST = 0.055;

/** An oar pulled: one and then the other goes straight, the same again turns her to the other side. */
export function stroke(b: Boat, side: 'left' | 'right'): Boat {
  const same = b.last === side;
  return { ...b, v: Math.min(FASTEST, b.v + (same ? 0.008 : 0.016)), turn: b.turn + (side === 'left' ? 1 : -1) * (same ? 0.32 : 0.12), last: side, strokes: b.strokes + 1 };
}
export function drift(b: Boat, dt: number, t: number): Boat {
  const stream = 0.05 + 0.045 * Math.sin(t * 0.7) + 0.03 * Math.sin(t * 1.9);
  const d = Math.max(-1, Math.min(1, b.d + (stream + b.turn) * dt));
  // Off her course she is slower, and the way she has on dies down between the strokes.
  return { ...b, p: Math.min(1, b.p + b.v * dt * (1 - 0.65 * Math.abs(d))), v: b.v * Math.exp(-0.45 * dt), d, turn: b.turn * Math.exp(-1.6 * dt) };
}
/** Times over, and the quickest in seconds. */
export type Rows = { n: number; best?: number };
export const readRows = (v: unknown): Rows => { const r = (v ?? {}) as Partial<Rows>; return { n: Number.isInteger(r.n) && r.n! > 0 ? r.n! : 0, ...(typeof r.best === 'number' && r.best > 5 && r.best < 3600 ? { best: Math.round(r.best) } : {}) }; };
export const rowed = (r: Rows, seconds: number): Rows => readRows({ n: r.n + 1, best: Math.min(r.best ?? Infinity, seconds) });
/** So many times in the boat, and the oars are yours. */
export const OARS_AFTER = 10;
