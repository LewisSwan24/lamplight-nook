/**
 * The wires of a radio (plan-2.1.md K67): a square of tiles with a piece of wire on each, turned a quarter at a time
 * until the current runs from the battery on the left to the speaker on the right. Pure. A piece is the sides it touches:
 * 1 up, 2 right, 4 down, 8 left.
 */
export type Radio = { size: number; from: number; to: number; tiles: number[] };
const SIDES = [1, 2, 4, 8] as const;
const opposite = (s: number) => (s < 4 ? s * 4 : s / 4);
export const turned = (piece: number) => ((piece << 1) & 15) | (piece >> 3);
const beside = (at: number, side: number, size: number): number | null => {
  const [x, y] = [at % size, Math.floor(at / size)];
  if (side === 1) return y ? at - size : null;
  if (side === 2) return x < size - 1 ? at + 1 : null;
  if (side === 4) return y < size - 1 ? at + size : null;
  return x ? at - 1 : null;
};

/** The tiles with current in them, in the order it reaches them; none unless the first touches the battery. */
export function live(r: Radio): number[] {
  const start = r.from * r.size;
  if (!(r.tiles[start] & 8)) return [];
  const seen = [start];
  for (const at of seen) for (const side of SIDES) {
    const next = r.tiles[at] & side ? beside(at, side, r.size) : null;
    if (next !== null && r.tiles[next] & opposite(side) && !seen.includes(next)) seen.push(next);
  }
  return seen;
}
export const plays = (r: Radio): boolean => { const end = r.to * r.size + r.size - 1; return (r.tiles[end] & 2) !== 0 && live(r).includes(end); };

/** A radio that can be mended: a way through is laid first, the rest filled with odd pieces, then every tile turned. */
export function broken(size: number, random: () => number = Math.random): Radio {
  const n = size * size;
  const pick = (k: number) => Math.floor(random() * k);
  const from = pick(size);
  const to = pick(size);
  const end = to * size + size - 1;
  let way: number[] = [];
  // A walk that never crosses itself; one that gets stuck is begun again.
  while (way.at(-1) !== end) {
    way = [from * size];
    for (;;) {
      const open = SIDES.map((s) => beside(way.at(-1)!, s, size)).filter((p): p is number => p !== null && !way.includes(p));
      if (way.at(-1) === end || !open.length) break;
      way.push(open[pick(open.length)]);
    }
  }
  const tiles = Array.from({ length: n }, () => [5, 3, 3, 7][pick(4)]);
  way.forEach((at, i) => {
    let piece = (i === 0 ? 8 : 0) | (at === end ? 2 : 0);
    for (const side of SIDES) { const b = beside(at, side, size); if (b !== null && (b === way[i - 1] || b === way[i + 1])) piece |= side; }
    // Now and then a three-way piece, so the shape alone does not show the way.
    tiles[at] = piece === 5 || piece === 10 || random() > 0.25 ? piece : piece | SIDES[pick(4)];
  });
  const radio = { size, from, to, tiles };
  do radio.tiles = radio.tiles.map((p) => { for (let i = pick(4); i > 0; i--) p = turned(p); return p; }); while (plays(radio));
  return radio;
}
