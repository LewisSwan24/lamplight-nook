import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, relative, resolve } from 'node:path';
import type { BarePicture } from '../shared/types';
import { overwrite } from './own-write';
import { asPath, isInside, reallyInside } from './paths';
import { upright, uprightFile } from './upright';

/** Pictures on a page with nothing said about them (plan-2.1.md K304), and what the user writes put there: read out to those who cannot see them. */
const IMG = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>|<img\b[^>]*>/gi;
const MOST = 40;
const LOOK = 160;
const bare = (tag: string) => /^<img/i.test(tag) && !/\salt\s*=/i.test(tag);
export const isPage = (file: string) => /^\.html?$/i.test(extname(file));

function lookOf(folder: string, file: string, tag: string): string | undefined {
  const src = /\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tag);
  const at = (src?.[1] ?? src?.[2] ?? '').replace(/&amp;/g, '&');
  const kept = /^data:image\/[a-z+]+;base64,(.+)$/i.exec(at)?.[1];
  const path = !at || /^[a-z]+:|^\/\//i.test(at) ? null : resolve(dirname(file), asPath(at));
  const image = kept ? upright(Buffer.from(kept, 'base64')) : path && isInside(folder, path) && existsSync(path) && reallyInside(folder, path) ? uprightFile(path) : null;
  if (!image || image.isEmpty()) return undefined;
  return image.resize({ width: Math.min(LOOK, image.getSize().width) }).toDataURL();
}
export const barePictures = (folder: string, file: string): BarePicture[] =>
  [...readFileSync(file, 'utf8').matchAll(IMG)].map((m) => m[0]).filter(bare).slice(0, MOST).map((tag, i) => ({ i, look: lookOf(folder, file, tag) }));

/** By their places among the ones with nothing said; an empty one is marked as being there for its looks only. */
export function writeAlts(file: string, words: ReadonlyMap<number, string>): boolean {
  let i = 0;
  const was = readFileSync(file, 'utf8');
  const now = was.replace(IMG, (tag) => {
    if (!bare(tag)) return tag;
    const say = words.get(i++);
    return say === undefined ? tag : tag.replace(/^<img/i, (t) => `${t} alt="${say.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`);
  });
  if (now !== was) overwrite(file, now);
  return now !== was;
}
