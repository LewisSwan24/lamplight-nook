/** Pictures one after the other in one file that moves by itself (plan-2.1.md K347). The colours are chosen by halving, the pixels packed by LZW. Pure. */
type Box = { from: number; to: number };

/** Up to `most` colours for all the pictures together, from a sample of their pixels: the box with the widest spread is cut in the middle, again and again. */
export function coloursOf(frames: readonly Uint8ClampedArray[], most = 256): number[] {
  const all = frames.reduce((n, f) => n + f.length / 4, 0);
  const step = Math.max(1, Math.floor(all / 60_000));
  const px: number[] = [];
  for (const f of frames) for (let i = 0; i < f.length / 4; i += step) px.push((f[i * 4] << 16) | (f[i * 4 + 1] << 8) | f[i * 4 + 2]);
  const part = (c: number, k: number) => (c >> (16 - 8 * k)) & 255;
  const spread = (b: Box) => [0, 1, 2].map((k) => { let [lo, hi] = [255, 0]; for (let j = b.from; j < b.to; j++) { const v = part(px[j], k); if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo; });
  const boxes: (Box & { k: number; wide: number })[] = [];
  const add = (b: Box) => { const s = spread(b); const k = s.indexOf(Math.max(...s)); boxes.push({ ...b, k, wide: b.to - b.from > 1 ? s[k] : 0 }); };
  if (px.length) add({ from: 0, to: px.length });
  while (boxes.length < most) {
    const at = boxes.reduce((best, b, j) => (b.wide * Math.sqrt(b.to - b.from) > boxes[best].wide * Math.sqrt(boxes[best].to - boxes[best].from) ? j : best), 0);
    const b = boxes[at];
    if (!b?.wide) break;
    const cut = px.slice(b.from, b.to).sort((x, y) => part(x, b.k) - part(y, b.k));
    cut.forEach((c, j) => { px[b.from + j] = c; });
    // Not between two of the same shade, so that each box is really apart.
    let mid = cut.length >> 1;
    while (mid < cut.length - 1 && part(cut[mid], b.k) === part(cut[mid - 1], b.k)) mid++;
    if (part(cut[mid], b.k) === part(cut[mid - 1], b.k)) { mid = cut.length >> 1; while (mid > 1 && part(cut[mid], b.k) === part(cut[mid - 1], b.k)) mid--; }
    boxes.splice(at, 1);
    add({ from: b.from, to: b.from + mid });
    add({ from: b.from + mid, to: b.to });
  }
  return boxes.map((b) => { const sum = [0, 0, 0]; for (let j = b.from; j < b.to; j++) for (let k = 0; k < 3; k++) sum[k] += part(px[j], k); const n = b.to - b.from; return (Math.round(sum[0] / n) << 16) | (Math.round(sum[1] / n) << 8) | Math.round(sum[2] / n); });
}
/** Which of the colours each pixel is nearest to. */
export function indexed(frame: Uint8ClampedArray, colours: readonly number[], known: Map<number, number>): Uint8Array {
  const out = new Uint8Array(frame.length / 4);
  for (let i = 0; i < out.length; i++) {
    const [r, g, b] = [frame[i * 4], frame[i * 4 + 1], frame[i * 4 + 2]];
    const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
    let at = known.get(key);
    if (at === undefined) {
      let best = Infinity;
      at = 0;
      for (let j = 0; j < colours.length; j++) {
        const [x, y, z] = [r - (colours[j] >> 16), g - ((colours[j] >> 8) & 255), b - (colours[j] & 255)];
        const d = 3 * x * x + 6 * y * y + z * z;
        if (d < best) { best = d; at = j; }
      }
      known.set(key, at);
    }
    out[i] = at;
  }
  return out;
}
/** The pixels packed the way the format has it, in blocks of up to 255 bytes. */
export function packed(pixels: Uint8Array, bits: number): number[] {
  const [clear, end] = [1 << bits, (1 << bits) + 1];
  const bytes: number[] = [];
  let [held, have] = [0, 0];
  let size = bits + 1;
  const put = (code: number) => { held |= code << have; have += size; while (have >= 8) { bytes.push(held & 255); held >>>= 8; have -= 8; } };
  let table = new Map<number, number>();
  let next = end + 1;
  put(clear);
  let run = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const key = run * 256 + pixels[i];
    const longer = table.get(key);
    if (longer !== undefined) { run = longer; continue; }
    put(run);
    if (next < 4096) {
      table.set(key, next++);
      if (next > 1 << size && size < 12) size++;
    } else { put(clear); table = new Map(); next = end + 1; size = bits + 1; }
    run = pixels[i];
  }
  put(run);
  put(end);
  if (have) bytes.push(held & 255);
  const out: number[] = [bits];
  for (let i = 0; i < bytes.length; i += 255) { const b = bytes.slice(i, i + 255); out.push(b.length, ...b); }
  return [...out, 0];
}

/** The whole file: every picture `w` by `h`, each up for so many hundredths of a second, over and over. */
export function gifOf(w: number, h: number, frames: readonly { data: Uint8ClampedArray; hold: number }[]): Uint8Array {
  const colours = coloursOf(frames.map((f) => f.data));
  const bits = Math.max(2, Math.ceil(Math.log2(Math.max(2, colours.length))));
  const two = (n: number) => [n & 255, n >> 8];
  const parts: Uint8Array[] = [];
  const add = (b: readonly number[]) => parts.push(Uint8Array.from(b));
  add([...'GIF89a'].map((c) => c.charCodeAt(0)));
  add([...two(w), ...two(h), 0x80 | (7 << 4) | (bits - 1), 0, 0]);
  add(Array.from({ length: 1 << bits }, (_, i) => colours[i] ?? 0).flatMap((c) => [c >> 16, (c >> 8) & 255, c & 255]));
  add([0x21, 0xff, 11, ...[...'NETSCAPE2.0'].map((c) => c.charCodeAt(0)), 3, 1, 0, 0, 0]);
  const known = new Map<number, number>();
  for (const f of frames) {
    add([0x21, 0xf9, 4, 4, ...two(f.hold), 0, 0, 0x2c, 0, 0, 0, 0, ...two(w), ...two(h), 0]);
    parts.push(Uint8Array.from(packed(indexed(f.data, colours, known), bits)));
  }
  add([0x3b]);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((n, p) => (out.set(p, n), n + p.length), 0);
  return out;
}
