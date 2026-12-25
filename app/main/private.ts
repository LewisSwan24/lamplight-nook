import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { decoded } from '../shared/decoded';
import { masked, PRIVATE_KINDS, privateIn, shownAs } from '../shared/private';
import { placeIn, withoutPlace } from '../shared/photoplace';
import type { PrivateBits } from '../shared/types';
import { wordsOfFile } from './compare';
import { changeWords, linesIn } from './own-words';

/** Files that are plain writing all through: what is starred in them is starred where it stands. */
const PLAIN = /\.(txt|md|csv|tsv|json|log|xml|ya?ml|html?|ics|vcf)$/i;
const PHOTO = /\.jpe?g$/i;
const OFFICE = /\.(docx|pptx)$/i;
const linesOf = (file: string) => (PLAIN.test(file) ? decoded(readFileSync(file)).split(/\r?\n/) : OFFICE.test(file) ? linesIn(file, Infinity) : wordsOfFile(file));

/** What a file handed over has in it that is nobody else's business (plan-2.1.md K222); null for none. Read on this computer only. */
export function privateBits(file: string): PrivateBits | null {
  if (PHOTO.test(file)) {
    const place = placeIn(readFileSync(file));
    return place ? { path: file, canMask: true, found: [{ kind: 'place', n: 1, some: [place] }] } : null;
  }
  const bits = linesOf(file).flatMap(privateIn);
  if (!bits.length) return null;
  return {
    path: file, canMask: PLAIN.test(file) || OFFICE.test(file),
    found: PRIVATE_KINDS.flatMap((kind) => { const of = bits.filter((b) => b.kind === kind); return of.length ? [{ kind, n: of.length, some: [...new Set(of.map(shownAs))].slice(0, 3) }] : []; }),
  };
}

/** A copy with all of it starred, under the same name, in `dir`; the user's own file is not touched. */
export function maskedCopy(file: string, dir: string): string {
  mkdirSync(dir, { recursive: true });
  const to = join(mkdtempSync(join(dir, 'p-')), basename(file));
  if (PHOTO.test(file)) {
    writeFileSync(to, withoutPlace(readFileSync(file)));
    return to;
  }
  if (PLAIN.test(extname(file))) {
    writeFileSync(to, decoded(readFileSync(file)).split('\n').map(masked).join('\n'));
    return to;
  }
  copyFileSync(file, to);
  changeWords(to, linesIn(to, Infinity).flatMap((was, i) => { const now = masked(was); return now === was ? [] : [{ i, was, now }]; }));
  return to;
}
