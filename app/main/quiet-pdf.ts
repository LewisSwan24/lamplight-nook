import { pathToFileURL } from 'node:url';
import { unmarked } from '../shared/photoplace';
import { KEYS } from './share';

const PHOTO = /\/Filter \/DCTDecode\b[^>]{0,200}?\/Length (\d+)>> ?stream\r?\n/g;
const LINK = /\/URI \(((?:\\[\s\S]|[^\\()])*)\)/gi;

/**
 * A PDF as it may go out. Chromium puts a photo in as it is, with what the phone wrote about where it was taken, and
 * writes a link to a page beside the work as its whole address on this computer, the user's name in it. Both are taken
 * out where they stand: every other byte stays in its place, because the file lists where each part of it begins.
 */
export function quietPdf(pdf: Buffer, folder: string): Buffer {
  const text = pdf.toString('latin1');
  let out: Buffer | undefined;
  const put = (at: number, long: number, now: Buffer, fill: number) => {
    out ??= Buffer.from(pdf);
    out.fill(fill, at, at + long);
    now.copy(out, at);
  };
  for (const m of text.matchAll(PHOTO)) {
    const at = m.index + m[0].length;
    const photo = pdf.subarray(at, at + Number(m[1]));
    const now = unmarked(photo);
    if (now.length < photo.length) put(at, photo.length, now, 0);
  }
  const here = `${pathToFileURL(folder).href.replace(/\/$/, '')}/`.toLowerCase();
  for (const m of text.matchAll(LINK)) {
    const inside = m[1].toLowerCase().startsWith(here) ? m[1].slice(here.length) : /^file:/i.test(m[1]) ? m[1].slice(m[1].replace(/[?#].*$/s, '').lastIndexOf('/') + 1) : m[1].replace(KEYS, '');
    if (inside !== m[1]) put(m.index, m[0].length, Buffer.from(`/URI (${inside})`, 'latin1'), 0x20);
  }
  return out ?? pdf;
}
