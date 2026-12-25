/** Skating on the pond behind the bookshop in winter (plan-2.1.md K387): how the skates carry one, and what the line on the ice comes to. Pure. */
export const POND = { w: 240, h: 132, /** Its edge, an oval. */ rx: 108, ry: 56 } as const;
export type Skater = { x: number; y: number; vx: number; vy: number };
const [PUSH, SLIDE, FASTEST] = [150, 0.42, 96] as const;
/** On by `dt` seconds, pushing off towards (px, py), each from -1 to 1; the edge of the ice turns one round softly. */
export function glide(s: Skater, px: number, py: number, dt: number): Skater {
  const keep = Math.exp(-SLIDE * dt);
  let [vx, vy] = [s.vx * keep + px * PUSH * dt, s.vy * keep + py * PUSH * dt];
  const fast = Math.hypot(vx, vy);
  if (fast > FASTEST) [vx, vy] = [(vx / fast) * FASTEST, (vy / fast) * FASTEST];
  let [x, y] = [s.x + vx * dt, s.y + vy * dt];
  const [cx, cy] = [POND.w / 2, POND.h / 2];
  const [ex, ey] = [(x - cx) / (POND.rx - 6), (y - cy) / (POND.ry - 5)];
  const out = Math.hypot(ex, ey);
  if (out > 1) {
    [x, y] = [cx + (ex / out) * (POND.rx - 6), cy + (ey / out) * (POND.ry - 5)];
    // Along the edge rather than into it.
    const [nx, ny] = [ex / (POND.rx - 6), ey / (POND.ry - 5)];
    const n = Math.hypot(nx, ny) || 1;
    const into = (vx * nx + vy * ny) / n;
    if (into > 0) [vx, vy] = [vx - (into * nx) / n, vy - (into * ny) / n];
  }
  return { x, y, vx, vy };
}
export type Drawn = 'short' | 'round' | 'eight' | 'straight' | 'spiral' | 'wander';
/** What a line from one standstill to the next looks like. */
export function drawnAs(line: readonly { x: number; y: number }[]): Drawn {
  // A point every few pixels, so that a wobble does not count as a turn.
  const p = line.reduce<{ x: number; y: number }[]>((out, q) => { const l = out.at(-1); if (!l || Math.hypot(q.x - l.x, q.y - l.y) >= 5) out.push(q); return out; }, []);
  const long = p.slice(1).reduce((n, q, i) => n + Math.hypot(q.x - p[i].x, q.y - p[i].y), 0);
  if (long < 90 || p.length < 8) return 'short';
  let [turned, all] = [0, 0];
  for (let i = 2; i < p.length; i++) {
    let a = Math.atan2(p[i].y - p[i - 1].y, p[i].x - p[i - 1].x) - Math.atan2(p[i - 1].y - p[i - 2].y, p[i - 1].x - p[i - 2].x);
    a = Math.atan2(Math.sin(a), Math.cos(a));
    turned += a;
    all += Math.abs(a);
  }
  const [rounds, home] = [Math.abs(turned) / (Math.PI * 2), Math.hypot(p[0].x - p.at(-1)!.x, p[0].y - p.at(-1)!.y) < Math.max(16, long * 0.08)];
  if (all < 0.9) return 'straight';
  if (rounds >= 2.2) return 'spiral';
  if (home && rounds > 0.75 && rounds < 1.4) return 'round';
  if (home && rounds < 0.4 && all > Math.PI * 2.4) return 'eight';
  return 'wander';
}
export const DRAWN = ['round', 'eight', 'straight', 'spiral', 'wander'] as const;
/** The first day each was drawn, under `desk.skated`. */
export type Skated = Partial<Record<(typeof DRAWN)[number], string>>;
export const readSkated = (v: unknown): Skated => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([k, d]) => (DRAWN as readonly string[]).includes(k) && /^\d{4}-\d{2}-\d{2}$/.test(String(d))));
