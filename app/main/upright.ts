import { nativeImage, type NativeImage } from 'electron';
import { readFileSync, writeFileSync } from 'node:fs';
import { turnIn } from '../shared/photoplace';

/** The place in the file of the pixel to be seen at x, y; `w` and `h` are the sides as they lie there. */
const FROM: Record<number, (x: number, y: number, w: number, h: number) => number> = {
  2: (x, y, w) => y * w + w - 1 - x, 3: (x, y, w, h) => (h - 1 - y) * w + w - 1 - x, 4: (x, y, w, h) => (h - 1 - y) * w + x,
  5: (x, y, w) => x * w + y, 6: (x, y, w, h) => (h - 1 - x) * w + y, 7: (x, y, w, h) => (h - 1 - x) * w + w - 1 - y, 8: (x, y, w) => x * w + w - 1 - y,
};
/** Turned the way `turn` says, as a phone writes it (plan-2.1.md K473). Pure. */
export function turnedPixels(from: Uint32Array, w: number, h: number, turn: number): { pixels: Uint32Array; width: number; height: number } {
  const at = FROM[turn];
  if (!at) return { pixels: from, width: w, height: h };
  const [width, height] = turn > 4 ? [h, w] : [w, h];
  const pixels = new Uint32Array(from.length);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++) pixels[i++] = from[at(x, y, w, h)];
  return { pixels, width, height };
}

/** A picture the way up it is seen: a phone leaves the pixels lying and writes beside them how to turn them, which the picture library does not mind. */
export function upright(data: Buffer): NativeImage {
  const image = nativeImage.createFromBuffer(data);
  const turn = turnIn(data);
  if (image.isEmpty() || turn < 2) return image;
  const { width: w, height: h } = image.getSize();
  const lying = image.toBitmap();
  const { pixels, width, height } = turnedPixels(new Uint32Array(lying.buffer.slice(lying.byteOffset, lying.byteOffset + lying.length)), w, h, turn);
  return nativeImage.createFromBitmap(Buffer.from(pixels.buffer), { width, height });
}
/** A photo on the disk that lies on its side, written anew the right way up; any other is left as it is. */
export function standUp(file: string) {
  if (!/\.jpe?g$/i.test(file)) return;
  try {
    const data = readFileSync(file);
    const image = turnIn(data) > 1 ? upright(data) : null;
    if (image && !image.isEmpty()) writeFileSync(file, image.toJPEG(92));
  } catch { /* Too large to be turned: it goes along as it came. */ }
}
export const uprightFile = (file: string): NativeImage => { try { return upright(readFileSync(file)); } catch { return nativeImage.createEmpty(); } };
