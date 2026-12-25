/**
 * Small pictures drawn square by square (plan-2.1.md K115), kept under `desk.drawings`: a side of 16, 24 or 32 squares and
 * a letter for each, `.` where nothing is painted. Pure.
 */
export const SIDES = [16, 24, 32] as const;
export type Side = (typeof SIDES)[number];
export type Drawing = { /** g<time> */ id: string; name: string; side: Side; px: string };
export const DRAWINGS_MAX = 40;
export const DRAWING_CHARS = 30;
/** The paints, a letter to each: greys, browns, reds, yellows, greens, blues and purples. */
export const PAINTS = {
  a: '#1f1a17', b: '#4c443d', c: '#8b8177', d: '#c9bfb0', e: '#fffaf0', f: '#5a3420', g: '#8f5a34', h: '#c98f56', i: '#ecc89a', j: '#8c2424', k: '#c8443a', l: '#ec8272',
  m: '#d9762b', n: '#f0a93c', o: '#f8dc72', p: '#2d5a34', q: '#5b9348', r: '#a9cf6d', s: '#1f3f66', t: '#3a78ad', u: '#86c0dd', v: '#50366f', w: '#9067a8', x: '#e2a6c4',
} as const;
export type Paint = keyof typeof PAINTS;
export const blank = (side: Side) => '.'.repeat(side * side);
export function readDrawing(v: unknown): Omit<Drawing, 'id'> | null {
  const d = (v && typeof v === 'object' ? v : {}) as Partial<Drawing>;
  const side = SIDES.find((s) => s === d.side);
  if (!side || typeof d.px !== 'string' || d.px.length !== side * side || !/^[.a-x]*$/.test(d.px)) return null;
  return { name: typeof d.name === 'string' ? [...d.name.trim()].slice(0, DRAWING_CHARS).join('') : '', side, px: d.px };
}
export const readDrawings = (v: unknown): Drawing[] => (Array.isArray(v) ? v : []).flatMap((x) => { const d = readDrawing(x); return d && /^g\d{1,16}$/.test(x.id) ? [{ id: x.id as string, ...d }] : []; }).slice(0, DRAWINGS_MAX);

export const dab = (px: string, at: readonly number[], paint: string) => { const a = [...px]; for (const i of at) a[i] = paint; return a.join(''); };
/** Every square of one colour that touches this one, side by side. */
export function patch(px: string, side: number, at: number): number[] {
  const seen = new Set([at]);
  for (const i of seen) for (const n of [i % side ? i - 1 : -1, (i + 1) % side ? i + 1 : -1, i - side, i + side]) if (n >= 0 && n < px.length && px[n] === px[at]) seen.add(n);
  return [...seen];
}
/** The squares a line passes over, so that a quick stroke leaves no gaps. */
export function stroke(side: number, from: number, to: number): number[] {
  const [x0, y0, x1, y1] = [from % side, Math.floor(from / side), to % side, Math.floor(to / side)];
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  return Array.from({ length: n + 1 }, (_, i) => { const t = n ? i / n : 0; return Math.round(y0 + (y1 - y0) * t) * side + Math.round(x0 + (x1 - x0) * t); });
}
export const mirrored = (side: number, at: number) => Math.floor(at / side) * side + (side - 1 - (at % side));
