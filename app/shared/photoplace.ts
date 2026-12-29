/** Where a photo was taken, which a phone writes into the file itself (plan-2.1.md K337), and the photo without it. JPEG only. Pure. */
type Said = { place: string | null; /** How it is to be turned, 1 for not at all. */ turn: number };
const EXIF = [0x45, 0x78, 0x69, 0x66, 0, 0];

/** The pieces before the picture itself: where each begins, how long it is, and its marker. */
function pieces(b: Uint8Array): { at: number; len: number; marker: number }[] {
  const out: { at: number; len: number; marker: number }[] = [];
  if (b[0] !== 0xff || b[1] !== 0xd8) return out;
  for (let at = 2; at + 4 <= b.length && !(b[at] === 0xff && b[at + 1] === 0xda);) {
    // A camera may fill up with more of the same byte before a piece; anything else between two of them is read over, as whoever shows the photo does.
    if (b[at] !== 0xff || b[at + 1] === 0xff || b[at + 1] === 0) { at++; continue; }
    const len = 2 + b[at + 2] * 256 + b[at + 3];
    if (len < 4 || at + len > b.length) break;
    out.push({ at, len, marker: b[at + 1] });
    at += len;
  }
  return out;
}
/** Where the picture itself ends: what a phone hangs on behind it, a second picture or a short film, says where it was taken too. */
function endOf(b: Uint8Array, from: number): number {
  for (let at = from; at >= 0 && at + 1 < b.length;) {
    const next = b[at + 1];
    if (b[at] !== 0xff || next === 0xff) at = b.indexOf(0xff, at + 1);
    else if (next === 0xd9) return at + 2;
    else if (next === 0 || (next >= 0xd0 && next <= 0xd7)) at = b.indexOf(0xff, at + 2);
    else at += 2 + b[at + 2] * 256 + b[at + 3];
  }
  return b.length;
}
const isExif = (b: Uint8Array, p: { at: number; marker: number }) => p.marker === 0xe1 && EXIF.every((x, i) => b[p.at + 4 + i] === x);

function said(b: Uint8Array, from: number, len: number): Said {
  const v = new DataView(b.buffer, b.byteOffset + from, len);
  const little = v.getUint16(0) === 0x4949;
  const [u16, u32] = [(i: number) => v.getUint16(i, little), (i: number) => v.getUint32(i, little)];
  const tags = (at: number) => new Map(Array.from({ length: u16(at) }, (_, i) => [u16(at + 2 + i * 12), at + 2 + i * 12] as const));
  const first = tags(u32(4));
  const turn = first.has(0x0112) ? u16(first.get(0x0112)! + 8) : 1;
  const gps = first.has(0x8825) ? tags(u32(first.get(0x8825)! + 8)) : null;
  const [lat, lon] = [gps?.get(2), gps?.get(4)];
  if (!gps || lat === undefined || lon === undefined) return { place: null, turn };
  const degrees = (entry: number, ref: number | undefined, back: string) => {
    const at = u32(entry + 8);
    const n = [0, 1, 2].reduce((sum, i) => sum + u32(at + i * 8) / (u32(at + i * 8 + 4) || 1) / 60 ** i, 0);
    return (ref !== undefined && String.fromCharCode(v.getUint8(ref + 8)) === back ? -n : n).toFixed(3);
  };
  return { place: `${degrees(lat, gps.get(1), 'S')}, ${degrees(lon, gps.get(3), 'W')}`, turn };
}
const read = (b: Uint8Array): Said => {
  const p = pieces(b).find((x) => isExif(b, x));
  // A camera that wrote it wrongly has not said where it was.
  try { return p ? said(b, p.at + 10, p.len - 10) : { place: null, turn: 1 }; } catch { return { place: null, turn: 1 }; }
};
/** The place in the file, as latitude and longitude; null for none. */
export const placeIn = (b: Uint8Array): string | null => read(b).place;

/** How the pixels are to be turned to be seen the right way up, 1 to 8 as a phone writes it; 1 for not at all. */
export const turnIn = (b: Uint8Array): number => { const { turn } = read(b); return turn > 1 && turn < 9 ? turn : 1; };

/** Exif, XMP, the photo agencies' own notes, and the list of the pictures hung on behind. */
const isNote = (b: Uint8Array, p: { at: number; marker: number }) => p.marker === 0xe1 || p.marker === 0xed || (p.marker === 0xe2 && [0x4d, 0x50, 0x46, 0].every((x, i) => b[p.at + 4 + i] === x));
/** A photo as it may go out: with nothing the phone wrote about it, readable or not. One with none, and anything that is no JPEG, is the same buffer. */
export function unmarked(b: Buffer): Buffer {
  const out = pieces(b).length ? withoutPlace(b) : b;
  return out.length === b.length ? b : Buffer.from(out);
}

/** The same photo without what the phone wrote about it, only which way up it goes. */
export function withoutPlace(b: Uint8Array): Uint8Array {
  const { turn } = read(b);
  const parts: Uint8Array[] = [b.subarray(0, 2)];
  if (turn > 1 && turn < 9) parts.push(new Uint8Array([0xff, 0xe1, 0, 34, ...EXIF, 0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0]));
  let at = 2;
  for (const p of pieces(b)) {
    // The colours of the picture are elsewhere and stay.
    if (!isNote(b, p)) parts.push(b.subarray(p.at, p.at + p.len));
    at = p.at + p.len;
  }
  while (at + 1 < b.length && !(b[at] === 0xff && b[at + 1] === 0xda)) at++;
  parts.push(b.subarray(at, endOf(b, at)));
  const out = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
  parts.reduce((n, x) => (out.set(x, n), n + x.length), 0);
  return out;
}
