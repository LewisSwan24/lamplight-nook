/** A picture cut into pieces (plan-2.1.md K330). Pure: where to cut. */
export type Piece = { x: number; y: number; w: number; h: number };
export const GRIDS_OF = [[3, 3], [2, 2], [1, 3], [3, 1], [1, 2], [2, 1]] as const;

/** Rows and columns of the same size; the last ones take what is left over. */
export function gridPieces(w: number, h: number, cols: number, rows: number): Piece[] {
  const [cw, ch] = [Math.floor(w / cols), Math.floor(h / rows)];
  return Array.from({ length: rows * cols }, (_, i) => {
    const [c, r] = [i % cols, Math.floor(i / cols)];
    return { x: c * cw, y: r * ch, w: c === cols - 1 ? w - c * cw : cw, h: r === rows - 1 ? h - r * ch : ch };
  });
}

/** How much goes on in each row of points: the steps from one point to the next, added up. A blank row, whatever its colour, is 0. */
export function rowsBusy(data: ArrayLike<number>, w: number, h: number): Float32Array {
  const out = new Float32Array(h);
  for (let y = 0; y < h; y++) {
    let n = 0;
    for (let x = 1; x < w; x++) { const i = (y * w + x) * 4; n += Math.abs(data[i] - data[i - 4]) + Math.abs(data[i + 1] - data[i - 3]) + Math.abs(data[i + 2] - data[i - 2]); }
    out[y] = n / w;
  }
  return out;
}

/**
 * A tall picture in pages `page` high at most. Each cut is looked for from the full height upwards, a third of a page at the most, in the
 * middle of the widest quiet stretch, so that no line of writing is cut through.
 */
export function pageCuts(busy: ArrayLike<number>, page: number): number[] {
  const cuts = [0];
  while (busy.length - cuts.at(-1)! > page) {
    const from = cuts.at(-1)!;
    const low = Math.floor(from + page * (2 / 3));
    const high = Math.min(busy.length - 1, Math.floor(from + page));
    let best = { at: high, long: 0 };
    let calmest = Infinity;
    for (let y = low; y <= high; y++) calmest = Math.min(calmest, busy[y]);
    for (let y = low; y <= high; y++) {
      if (busy[y] > calmest + 1.5) continue;
      let to = y;
      while (to < high && busy[to + 1] <= calmest + 1.5) to++;
      if (to - y + 1 >= best.long) best = { at: Math.floor((y + to) / 2), long: to - y + 1 };
      y = to;
    }
    cuts.push(Math.max(from + 1, best.at));
  }
  // A last page of a few points is no page.
  return [...cuts, busy.length];
}
