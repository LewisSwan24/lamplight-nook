import { crc32 } from 'node:zlib';
import { extname } from 'node:path';
import { turnIn, unmarked } from '../shared/photoplace';
import { readZip } from './office/unzip';
import { zip } from './zip';

/** A photo's note with nothing in it but which way up the photo goes. */
const turned = (turn: number) => Buffer.from([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0]);
const TIFF_LEAD = Buffer.from('Exif\0\0', 'latin1');
/** Which way up, out of the note itself: read as if it stood in a JPEG, where the reader looks for it. */
function turnOf(note: Buffer): number {
  const body = note.subarray(0, 6).equals(TIFF_LEAD) ? note.subarray(6) : note;
  if (body.length > 65_000) return 1;
  const size = Buffer.alloc(2);
  size.writeUInt16BE(body.length + 8);
  return turnIn(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe1]), size, TIFF_LEAD, body, Buffer.from([0xff, 0xda])]));
}
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
/** Without its notes, and without anything behind its end. One that is cut short loses them just the same. */
function png(b: Buffer): Buffer {
  const parts = [b.subarray(0, 8)];
  const whole = () => { const out = Buffer.concat(parts); return out.equals(b) ? b : out; };
  let at = 8;
  while (at + 12 <= b.length) {
    const len = b.readUInt32BE(at);
    const end = at + 12 + len;
    const type = b.toString('latin1', at + 4, at + 8);
    if (end > b.length) { if (!/^(?:eXIf|[tiz]TXt)$/.test(type)) parts.push(b.subarray(at)); return whole(); }
    if (type === 'eXIf') {
      const turn = turnOf(b.subarray(at + 8, at + 8 + len));
      if (turn > 1) {
        const [head, note] = [Buffer.alloc(4), Buffer.concat([Buffer.from('eXIf'), turned(turn)])];
        head.writeUInt32BE(note.length - 4);
        const sum = Buffer.alloc(4);
        sum.writeUInt32BE(crc32(note));
        parts.push(head, note, sum);
      }
    } else if (!/^[tiz]TXt$/.test(type)) parts.push(b.subarray(at, end));
    at = end;
    if (type === 'IEND') return whole();
  }
  parts.push(b.subarray(at));
  return whole();
}
function webp(b: Buffer): Buffer {
  const parts = [Buffer.from(b.subarray(0, 12))];
  let had = false;
  for (let at = 12; at + 8 <= b.length;) {
    const len = b.readUInt32LE(at + 4);
    const end = Math.min(b.length, at + 8 + len + (len % 2));
    const type = b.toString('latin1', at, at + 4);
    if (type === 'EXIF' || type === 'XMP ') {
      had = true;
      const turn = type === 'EXIF' ? turnOf(b.subarray(at + 8, at + 8 + len)) : 1;
      if (turn > 1) { const head = Buffer.from(b.subarray(at, at + 8)); head.writeUInt32LE(turned(turn).length, 4); parts.push(head, turned(turn)); }
    } else parts.push(Buffer.from(b.subarray(at, end)));
    at = end;
  }
  if (!had) return b;
  const out = Buffer.concat(parts);
  out.writeUInt32LE(out.length - 8, 4);
  // The first piece says which others there are.
  if (out.toString('latin1', 12, 16) === 'VP8X') { const kept = parts.some((p) => p.toString('latin1', 0, 4) === 'EXIF'); out[20] &= kept ? ~0x04 : ~0x0c; }
  return out;
}
/** "+37.7749-122.4194+010.000/": how a film, or a recording, says where it was made. Blanked where it stands: every other byte stays in its place. */
const FILMED = /[+-]\d{2}(?:\d{2}){0,2}\.\d{2,}[+-]\d{3}(?:\d{2}){0,2}\.\d{2,}(?:[+-]\d+(?:\.\d+)?)?(?=\/|CRS|\0)/g;
function film(b: Buffer): Buffer {
  const out = Buffer.from(b);
  const text = b.toString('latin1');
  for (const m of text.matchAll(FILMED)) out.fill(m[0].replace(/\d/g, '0'), m.index, m.index + m[0].length, 'latin1');
  // The pictures of a newer phone (HEIC, AVIF) are kept in the same boxes, with the notes of any photo.
  for (const m of text.matchAll(/II\*\0|MM\0\*/g)) blankPlace(out, m.index);
  for (const m of text.matchAll(/<x:xmpmeta[\s\S]{0,200000}?<\/x:xmpmeta>/g)) out.fill(0x20, m.index, m.index + m[0].length);
  return out.equals(b) ? b : out;
}
/** How many bytes a value of each kind takes. */
const WIDE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
/** The part of a photo's note that says where it was, made nothing where it stands. `at`: where the note begins. */
function blankPlace(b: Buffer, at: number): void {
  const little = b[at] === 0x49;
  const [u16, u32] = [(i: number) => (little ? b.readUInt16LE(at + i) : b.readUInt16BE(at + i)), (i: number) => (little ? b.readUInt32LE(at + i) : b.readUInt32BE(at + i))];
  try {
    const first = u32(4);
    for (let i = 0, n = Math.min(u16(first), 500); i < n; i++) {
      const entry = first + 2 + i * 12;
      if (u16(entry) !== 0x8825 || u16(entry + 2) !== 4) continue;
      const gps = u32(entry + 8);
      const count = Math.min(u16(gps), 64);
      for (let k = 0; k < count && at + gps + 14 + k * 12 <= b.length; k++) {
        const one = gps + 2 + k * 12;
        const size = Math.min(4096, (WIDE[u16(one + 2)] ?? 0) * u32(one + 4));
        // One that leads out of the file does not keep the others.
        const from = at + u32(one + 8);
        if (size > 4 && from < b.length) b.fill(0, from, Math.min(b.length, from + size));
      }
      b.fill(0, at + gps, Math.min(b.length, at + gps + 2 + count * 12));
    }
  } catch { /* Four bytes that only looked like the beginning of a note. */ }
}
const OFFICE = /\.(?:docx|pptx|xlsx)$/i;
/** The photos in a Word file, slides or a workbook of the user's own. One with a password, or that is no such file at all, cannot be taken apart and goes as it is. */
function office(b: Buffer): Buffer {
  try {
    let any = false;
    const all = [...readZip(b, { entries: 20_000, bytes: 1024 * 1024 * 1024 })].map(([name, read]) => {
      const was = read();
      const data = /(?:^|\/)media\//i.test(name) ? quietMedia(was, name) : was;
      any ||= data !== was;
      return { name, data };
    });
    return any ? zip(all) : b;
  } catch { return b; }
}

/**
 * A picture, a film or an Office file as it may go out: with nothing in it that says where a photo or a film was taken, or who or what took it.
 * One with nothing of the kind is the same buffer.
 */
export function quietMedia(b: Buffer, name: string): Buffer {
  if (b[0] === 0xff && b[1] === 0xd8) return unmarked(b);
  if (b.subarray(0, 8).equals(PNG)) return png(b);
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return webp(b);
  if (b.toString('latin1', 4, 8) === 'ftyp' || /\.(?:mov|mp4|m4a|m4v)$/i.test(extname(name))) return film(b);
  return OFFICE.test(name) ? office(b) : b;
}
/** As a page may write one: with more said before the comma, over several lines, or with its signs as codes. */
const INSIDE = /(data:image\/[a-z0-9.+-]+(?:;[^;,"'()\s]*)*;base64,)((?:[A-Za-z0-9+/=]|%2B|%2F|%3D|%0[AD]|\\\/|\s*[\r\n]\s*(?=[A-Za-z0-9+/=]))+)/gi;
/** The photos a page carries in itself. */
export const quietInside = (text: string): string => text.replace(INSIDE, (whole, head: string, body: string) => { const was = Buffer.from(body.replace(/%[0-9a-f]{2}/gi, (c) => String.fromCharCode(parseInt(c.slice(1), 16))).replace(/[\s\\]/g, ''), 'base64'); const now = quietMedia(was, ''); return now === was ? whole : head + now.toString('base64'); });
