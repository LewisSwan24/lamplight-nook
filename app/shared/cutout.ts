/** A picture without what is behind it (plan-2.1.md K360): the plain colour round the edge, or where it is clicked, or everything but the ink. Pure. */
export type Pixels = { width: number; height: number; data: Uint8ClampedArray };
/** How far two colours are from each other, 0 to about 255; green counts most, as it does to the eye. */
const far = (d: Uint8ClampedArray, i: number, r: number, g: number, b: number) => Math.sqrt(0.3 * (d[i] - r) ** 2 + 0.59 * (d[i + 1] - g) ** 2 + 0.11 * (d[i + 2] - b) ** 2);

/** The colour most of the edge has: the middle one of each part. */
export function edgeColour({ width: w, height: h, data: d }: Pixels): [number, number, number] {
  const parts: number[][] = [[], [], []];
  const take = (x: number, y: number) => { const i = (y * w + x) * 4; for (let c = 0; c < 3; c++) parts[c].push(d[i + c]); };
  const step = Math.max(1, Math.floor((w + h) / 800));
  for (let x = 0; x < w; x += step) { take(x, 0); take(x, h - 1); }
  for (let y = 0; y < h; y += step) { take(0, y); take(w - 1, y); }
  return parts.map((p) => p.sort((a, b) => a - b)[p.length >> 1]) as [number, number, number];
}
/** Marks in `gone` everything joined to the starting points that is within `most` of the colour. */
function flood({ width: w, height: h, data: d }: Pixels, from: number[], [r, g, b]: readonly [number, number, number], most: number, gone: Uint8Array): void {
  const stack = new Int32Array(w * h);
  let n = 0;
  const visit = (p: number) => { if (!gone[p] && far(d, p * 4, r, g, b) <= most) { gone[p] = 1; stack[n++] = p; } };
  from.forEach(visit);
  while (n) {
    const p = stack[--n];
    const x = p % w;
    if (x > 0) visit(p - 1);
    if (x < w - 1) visit(p + 1);
    if (p >= w) visit(p - w);
    if (p < w * (h - 1)) visit(p + w);
  }
}
export type Spot = { x: number; y: number };
/** Clears the ground: from the edge when `edge`, and from each spot, by the colour that is there. `most` is how unlike the colour may be. */
export function withoutGround(img: Pixels, { edge, spots, most }: { edge: boolean; spots: readonly Spot[]; most: number }): Pixels {
  const { width: w, height: h, data: d } = img;
  const gone = new Uint8Array(w * h);
  const grounds: [number, number, number][] = [];
  if (edge) {
    const c = edgeColour(img);
    const from: number[] = [];
    for (let x = 0; x < w; x++) from.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) from.push(y * w, y * w + w - 1);
    grounds.push(c);
    flood(img, from, c, most, gone);
  }
  for (const s of spots) {
    const p = Math.min(h - 1, Math.max(0, Math.round(s.y))) * w + Math.min(w - 1, Math.max(0, Math.round(s.x)));
    const c: [number, number, number] = [d[p * 4], d[p * 4 + 1], d[p * 4 + 2]];
    grounds.push(c);
    // A spot already cleared is clicked for what is round it, so it starts again from there.
    if (!gone[p]) flood(img, [p], c, most, gone);
  }
  const out = new Uint8ClampedArray(d);
  for (let p = 0; p < w * h; p++) {
    if (gone[p]) { out[p * 4 + 3] = 0; continue; }
    const x = p % w;
    const beside = (x > 0 && gone[p - 1]) || (x < w - 1 && gone[p + 1]) || (p >= w && gone[p - w]) || (p < w * (h - 1) && gone[p + w]);
    if (!beside) continue;
    // The rim is part ground: as see-through as it is like the ground, and its own colour without that part.
    const [r, g, b] = grounds.reduce((best, c) => (far(d, p * 4, ...c) < far(d, p * 4, ...best) ? c : best));
    const a = Math.min(1, Math.max(0.15, (far(d, p * 4, r, g, b) - most * 0.5) / Math.max(20, most * 2)));
    out[p * 4 + 3] = Math.round(d[p * 4 + 3] * a);
    [r, g, b].forEach((v, c) => { out[p * 4 + c] = (d[p * 4 + c] - v * (1 - a)) / a; });
  }
  return { width: w, height: h, data: out };
}
/** Only the ink on a sheet of paper, for a signature or a sketch: how dark it is against the paper round it becomes how solid. `ink` null keeps its own colour. */
export function onlyInk({ width: w, height: h, data: d }: Pixels, most: number, ink: readonly [number, number, number] | null): Pixels {
  const grey = new Float32Array(w * h);
  for (let p = 0; p < w * h; p++) grey[p] = 0.3 * d[p * 4] + 0.59 * d[p * 4 + 1] + 0.11 * d[p * 4 + 2];
  // The paper round each place is the brightest fifth in a square of it, so a shadow over the sheet is not taken for ink.
  const cell = Math.max(16, Math.round(Math.max(w, h) / 24));
  const [cw, ch] = [Math.ceil(w / cell), Math.ceil(h / cell)];
  const paper = new Float32Array(cw * ch);
  for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
    const some: number[] = [];
    for (let y = cy * cell; y < Math.min(h, (cy + 1) * cell); y += 3) for (let x = cx * cell; x < Math.min(w, (cx + 1) * cell); x += 3) some.push(grey[y * w + x]);
    some.sort((a, b) => a - b);
    paper[cy * cw + cx] = some[Math.floor(some.length * 0.8)] ?? 255;
  }
  const at = (cx: number, cy: number) => paper[Math.min(ch - 1, Math.max(0, cy)) * cw + Math.min(cw - 1, Math.max(0, cx))];
  const out = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    const [fx, fy] = [(p % w) / cell - 0.5, Math.floor(p / w) / cell - 0.5];
    const [x0, y0] = [Math.floor(fx), Math.floor(fy)];
    const [kx, ky] = [fx - x0, fy - y0];
    const ground = (at(x0, y0) * (1 - kx) + at(x0 + 1, y0) * kx) * (1 - ky) + (at(x0, y0 + 1) * (1 - kx) + at(x0 + 1, y0 + 1) * kx) * ky;
    const a = Math.min(1, Math.max(0, (ground - grey[p] - most * 0.6) / Math.max(24, ground * 0.45)));
    if (!a) continue;
    for (let c = 0; c < 3; c++) out[p * 4 + c] = ink ? ink[c] : (d[p * 4 + c] - ground * (1 - a)) / a;
    out[p * 4 + 3] = Math.round(255 * a);
  }
  return { width: w, height: h, data: out };
}
/** Where there is anything left, with a little room round it; null when nothing is. */
export function leftIn({ width: w, height: h, data: d }: Pixels, room = 4): { x: number; y: number; w: number; h: number } | null {
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  if (x1 < 0) return null;
  [x0, y0, x1, y1] = [Math.max(0, x0 - room), Math.max(0, y0 - room), Math.min(w - 1, x1 + room), Math.min(h - 1, y1 + room)];
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
