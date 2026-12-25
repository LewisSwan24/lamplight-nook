/**
 * A sheet of paper photographed at an angle, laid flat (plan-2.1.md K294). Pure: the sums behind it. Corners go round from the top
 * left: top left, top right, bottom right, bottom left.
 */
export type Point = { x: number; y: number };

/** The eight numbers that take a point of the flat sheet (0 to 1 both ways) to where it is in the photograph. */
export function towards([a, b, c, d]: readonly Point[]): number[] {
  const [dx1, dx2, sx] = [b.x - c.x, d.x - c.x, a.x - b.x + c.x - d.x];
  const [dy1, dy2, sy] = [b.y - c.y, d.y - c.y, a.y - b.y + c.y - d.y];
  const den = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (sx * dy2 - dx2 * sy) / den;
  const h = (dx1 * sy - sx * dy1) / den;
  return [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y, g, h];
}

const far = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);
/** How large the flat sheet is: its longer sides as they were photographed, no more than `most` on the long side. */
export function flatSize([a, b, c, d]: readonly Point[], most: number): { w: number; h: number } {
  const [w, h] = [Math.max(far(a, b), far(d, c)), Math.max(far(a, d), far(b, c))];
  const k = Math.min(1, most / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

type Pixels = { data: Uint8ClampedArray; width: number; height: number };
/** Every point of the flat sheet fetched from the photograph, between its four neighbours. */
export function flatten(from: Pixels, corners: readonly Point[], to: Pixels) {
  const [a, b, c, d, e, f, g, h] = towards(corners);
  const { width: W, height: H, data: src } = from;
  for (let y = 0, o = 0; y < to.height; y++) {
    const v = (y + 0.5) / to.height;
    for (let x = 0; x < to.width; x++, o += 4) {
      const u = (x + 0.5) / to.width;
      const z = g * u + h * v + 1;
      const px = Math.min(W - 1.001, Math.max(0, (a * u + b * v + c) / z));
      const py = Math.min(H - 1.001, Math.max(0, (d * u + e * v + f) / z));
      const [ix, iy] = [px | 0, py | 0];
      const [fx, fy] = [px - ix, py - iy];
      const i = (iy * W + ix) * 4;
      for (let k = 0; k < 3; k++) to.data[o + k] = (src[i + k] * (1 - fx) + src[i + 4 + k] * fx) * (1 - fy) + (src[i + W * 4 + k] * (1 - fx) + src[i + W * 4 + 4 + k] * fx) * fy;
      to.data[o + 3] = 255;
    }
  }
}

/** The paper made white and the writing dark: each point against the brightest there is round about, so that a shadow goes too. */
export function whiten(p: Pixels) {
  const cell = Math.max(8, Math.round(Math.max(p.width, p.height) / 48));
  const [cw, ch] = [Math.ceil(p.width / cell) + 1, Math.ceil(p.height / cell) + 1];
  const bright = new Float32Array(cw * ch).fill(1);
  for (let y = 0; y < p.height; y += 2) for (let x = 0; x < p.width; x += 2) {
    const i = (y * p.width + x) * 4;
    const l = 0.3 * p.data[i] + 0.59 * p.data[i + 1] + 0.11 * p.data[i + 2];
    const at = Math.floor(y / cell) * cw + Math.floor(x / cell);
    if (l > bright[at]) bright[at] = l;
  }
  // The last row and column lie outside the picture: as their neighbours.
  for (let y = 0; y < ch; y++) bright[y * cw + cw - 1] = bright[y * cw + cw - 2];
  for (let x = 0; x < cw; x++) bright[(ch - 1) * cw + x] = bright[(ch - 2) * cw + x];
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
    const [gx, gy] = [Math.max(0, x / cell - 0.5), Math.max(0, y / cell - 0.5)];
    const [ix, iy] = [gx | 0, gy | 0];
    const [fx, fy] = [gx - ix, gy - iy];
    const at = iy * cw + ix;
    const paper = Math.max(40, (bright[at] * (1 - fx) + bright[at + 1] * fx) * (1 - fy) + (bright[at + cw] * (1 - fx) + bright[at + cw + 1] * fx) * fy);
    const i = (y * p.width + x) * 4;
    for (let k = 0; k < 3; k++) {
      const v = Math.min(1, p.data[i + k] / paper);
      // Nearly paper is paper; the rest a little darker than it was.
      p.data[i + k] = v > 0.86 ? 255 : Math.round((v / 0.86) ** 1.4 * 255);
    }
  }
}
