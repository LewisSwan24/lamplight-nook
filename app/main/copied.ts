import { nativeImage } from 'electron';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { readCopied, type CopiedSheet } from '../shared/copied';
import { LOCALES, strings } from '../shared/i18n';

const [LIST_BYTES, PICTURE_BYTES, PICTURES_MOST, WIDE] = [4 * 1024 * 1024, 30 * 1024 * 1024, 12, 1600];

/** The list the staff wrote in a commission's folder (docs/copied.md), or null where there is none that can be read. */
export function copiedIn(folder: string): CopiedSheet | null {
  const file = join(folder, strings.ui.files.copied);
  return existsSync(file) && statSync(file).size <= LIST_BYTES ? readCopied(readFileSync(file, 'utf8')) : null;
}
/** The photos it was copied from, small enough to look at beside the lines. The folder may have been named in the other language. */
export function picturesOf(folder: string): { name: string; data: string }[] {
  const dir = Object.values(LOCALES).map((l) => join(folder, l.ui.files.materials)).find((d) => existsSync(d));
  const names = dir ? readdirSync(dir).filter((n) => /\.(?:png|jpe?g|webp|gif)$/i.test(n)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).slice(0, PICTURES_MOST) : [];
  return names.flatMap((name) => {
    const path = join(dir!, name);
    if (statSync(path).size > PICTURE_BYTES) return [];
    const kind = extname(name).toLowerCase();
    if (kind === '.webp' || kind === '.gif') return [{ name, data: `data:image/${kind.slice(1)};base64,${readFileSync(path).toString('base64')}` }];
    const png = nativeImage.createFromPath(path);
    if (png.isEmpty()) return [];
    const small = png.getSize().width > WIDE ? png.resize({ width: WIDE, quality: 'good' }) : png;
    return [{ name, data: `data:image/jpeg;base64,${small.toJPEG(82).toString('base64')}` }];
  });
}
