import { nativeImage, type NativeImage } from 'electron';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import type { WorkPicture } from '../shared/types';
import { repack } from './office/edit';
import { readZip } from './office/unzip';
import { overwrite } from './own-write';
import { asPath, isInside, reallyInside } from './paths';
import { upright, uprightFile } from './upright';

/**
 * The pictures in a work, and one of them changed for another by hand (plan-2.1.md K271): in a page those set in it or kept beside
 * it, in a Word or PowerPoint file those packed inside. The new one is cut to the shape of the old, since its place keeps its shape.
 */
const KEPT = /\.(png|jpe?g)$/i;
const LOOK = 160;
const BIGGEST = 2400;
const DATA = /data:image\/(png|jpe?g);base64,([A-Za-z0-9+/=]+)/gi;
const BESIDE = /(?:src=|url\()\s*(?:"([^"]+?\.(?:png|jpe?g))|'([^']+?\.(?:png|jpe?g))|&quot;([^"&]+?\.(?:png|jpe?g))|([^"')>\s]+\.(?:png|jpe?g)))/gi;
export const canSwapPictures = (file: string) => /\.(html?|docx|pptx)$/i.test(file);

type Slot = { key: string; name: string; data: Buffer };
const besideAt = (file: string, href: string) => resolve(dirname(file), asPath(href));
/** Whether a file is the user's own, handed over with the slip or lying in a folder they lent: that one is never written over. */
export type Theirs = (path: string) => boolean;
/** The new pictures put in: over the shop's own, and beside the page under a name of its own where the old one is the user's (plan-2.1.md K457). */
function put(folder: string, file: string, now: ReadonlyMap<string, Buffer>, theirs: Theirs) {
  if (!/\.html?$/i.test(file)) return overwrite(file, repack(readZip(readFileSync(file)), new Map(now)));
  const was = readFileSync(file, 'utf8');
  let i = 0;
  let page = was.replace(DATA, (all, type: string) => { const data = now.get(`data:${i++}`); return data ? `data:image/${type};base64,${data.toString('base64')}` : all; });
  for (const [key, data] of now) {
    if (!key.startsWith('file:')) continue;
    const path = join(folder, key.slice(5));
    if (!theirs(path)) { overwrite(path, data); continue; }
    const ext = extname(path);
    let name = '';
    for (let n = 2; !name || existsSync(join(dirname(file), name)); n++) name = `${basename(path, ext)}-${n}${ext}`;
    overwrite(join(dirname(file), name), data);
    page = page.replace(BESIDE, (all: string, ...m: (string | undefined)[]) => ((href) => !/^[a-z]+:|^\/\//i.test(href) && besideAt(file, href) === path ? all.replace(href, () => encodeURIComponent(name).replace(/['()]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)) : all)(m[0] ?? m[1] ?? m[2] ?? m[3] ?? ''));
  }
  if (page !== was) overwrite(file, page);
}
function slots(folder: string, file: string): Slot[] {
  if (!/\.html?$/i.test(file)) return [...readZip(readFileSync(file))].filter(([n]) => /\/media\//.test(n) && KEPT.test(n)).map(([n, read]) => ({ key: n, name: basename(n), data: read() }));
  const text = readFileSync(file, 'utf8');
  const beside = new Map<string, Slot>();
  for (const m of text.matchAll(BESIDE)) {
    const href = m[1] ?? m[2] ?? m[3] ?? m[4];
    if (/^[a-z]+:|^\/\//i.test(href)) continue;
    const path = besideAt(file, href);
    // Only what belongs to the work, never a file elsewhere that a page points at.
    if (!isInside(folder, path) || !existsSync(path) || !reallyInside(folder, path)) continue;
    beside.set(path, { key: `file:${relative(folder, path)}`, name: basename(path), data: readFileSync(path) });
  }
  return [...[...text.matchAll(DATA)].map((m, i) => ({ key: `data:${i}`, name: `${i + 1}.${/png/i.test(m[1]) ? 'png' : 'jpg'}`, data: Buffer.from(m[2], 'base64') })), ...beside.values()];
}

export function swappable(folder: string, file: string): WorkPicture[] {
  return slots(folder, file).flatMap(({ key, name, data }) => {
    const image = upright(data);
    if (image.isEmpty()) return [];
    const { width, height } = image.getSize();
    return [{ key, name, width, height, look: image.resize(width > height ? { width: Math.min(width, LOOK) } : { height: Math.min(height, LOOK) }).toDataURL() }];
  });
}

/** Pictures larger than they need to be, made lighter (plan-2.1.md K302): only those worth the trouble, and each stays of its own kind. */
const HEAVY = 150_000;
const LONG_SIDE = 1600;
export type Slimmer = { n: number; was: number; now: number };
function lighter(folder: string, file: string): { slot: Slot; data: Buffer }[] {
  return slots(folder, file).filter((s) => s.data.length > HEAVY).flatMap((slot) => {
    const image = seen(slot);
    if (image.isEmpty()) return [];
    const { width, height } = image.getSize();
    const k = Math.min(1, LONG_SIDE / Math.max(width, height));
    const small = k < 1 ? image.resize({ width: Math.round(width * k), height: Math.round(height * k), quality: 'best' }) : image;
    const data = /\.png$/i.test(slot.name) ? small.toPNG() : small.toJPEG(80);
    return data.length < slot.data.length * 0.85 ? [{ slot, data }] : [];
  });
}
/** In a page a photo is seen the way up its file says; in an office file, as its pixels lie. */
const seen = (s: Slot) => (/^(?:data|file):/.test(s.key) ? upright(s.data) : nativeImage.createFromBuffer(s.data));
const sumOf = (list: readonly { slot: Slot; data: Buffer }[]): Slimmer => ({ n: list.length, was: list.reduce((n, x) => n + x.slot.data.length, 0), now: list.reduce((n, x) => n + x.data.length, 0) });
/** What could be saved; nothing is changed. */
export const slimmer = (folder: string, file: string): Slimmer => sumOf(lighter(folder, file));
export function slim(folder: string, file: string, theirs: Theirs): number {
  const now = new Map(lighter(folder, file).map((x) => [x.slot.key, x.data]));
  if (now.size) put(folder, file, now, theirs);
  return now.size;
}

/** Cut from the middle to the old one's shape, and no smaller than it was. */
function shaped(next: NativeImage, was: { width: number; height: number }): NativeImage {
  const { width, height } = next.getSize();
  const shape = was.width / was.height;
  const [w, h] = width / height > shape ? [Math.round(height * shape), height] : [width, Math.round(width / shape)];
  const cut = next.crop({ x: Math.round((width - w) / 2), y: Math.round((height - h) / 2), width: w, height: h });
  const wide = Math.min(BIGGEST, Math.max(was.width, Math.min(w, was.width * 2)));
  return cut.resize({ width: wide, height: Math.max(1, Math.round(wide / shape)), quality: 'best' });
}

/** False when there is no such picture any more, or the new one cannot be read. */
export function swapPicture(folder: string, file: string, key: string, from: string, theirs: Theirs): boolean {
  const slot = slots(folder, file).find((s) => s.key === key);
  const next = uprightFile(from);
  if (!slot || next.isEmpty()) return false;
  const image = shaped(next, seen(slot).getSize());
  const data = extname(slot.name).toLowerCase() === '.png' ? image.toPNG() : image.toJPEG(88);
  put(folder, file, new Map([[key, data]]), theirs);
  return true;
}
