import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { strings } from '../shared/i18n';
import { cannotOpen, needsPng } from '../shared/pictures';
import type { HandOver, Material } from '../shared/types';
import { oldOffice } from './office/old';
import { inUtf8 } from './own-write';

/** How much can be handed over with one commission (plan.md S2). */
export const MAX_MATERIALS = 10;
export const MAX_MATERIAL_BYTES = 20 * 1024 * 1024;
export const MAX_MATERIALS_TOTAL = 50 * 1024 * 1024;

/** The folder inside the commission folder where copies of what was handed over go. */
export const materialsDir = () => strings.ui.files.materials;

/** A folder with a handful of files straight in it, and no more folders, stands for those files (plan-2.1.md K233); anything else is itself. */
function filesOf(path: string, room: number): string[] {
  try {
    if (!statSync(path).isDirectory()) return [path];
    // Windows and macOS leave files of their own in a folder.
    const inside = readdirSync(path, { withFileTypes: true }).filter((e) => !e.name.startsWith('.') && !/^(desktop\.ini|thumbs\.db)$/i.test(e.name));
    return inside.length && inside.length <= room && inside.every((e) => e.isFile()) ? inside.map((e) => join(path, e.name)) : [path];
  } catch {
    return [path];
  }
}

/**
 * Sort what the user dropped or picked into what can be handed over and what can't, and why.
 * `already` is what the form holds so far, so the limits count the whole pile.
 */
export function sortHandOver(paths: string[], already: Material[] = []): HandOver {
  const items: Material[] = [];
  const refused: HandOver['refused'] = [];
  let count = already.length;
  let total = already.reduce((n, m) => n + m.size, 0);
  const seen = new Set(already.map((m) => m.path));
  for (const path of paths.flatMap((p) => filesOf(p, MAX_MATERIALS - already.length))) {
    const name = basename(path);
    if (seen.has(path)) continue;
    let st;
    try { st = statSync(path); } catch { refused.push({ name, why: 'missing' }); continue; }
    if (st.isDirectory()) { refused.push({ name, why: 'folder' }); continue; }
    if (!st.isFile()) { refused.push({ name, why: 'missing' }); continue; }
    if (cannotOpen(name)) { refused.push({ name, why: 'picture' }); continue; }
    // A chat's file that was never fetched, or one still on its way from a cloud drive: the round would be paid for to find it empty.
    if (!st.size) { refused.push({ name, why: 'empty' }); continue; }
    if (oldOffice(path)) { refused.push({ name, why: 'old' }); continue; }
    if (st.size > MAX_MATERIAL_BYTES) { refused.push({ name, why: 'too-big' }); continue; }
    if (count >= MAX_MATERIALS) { refused.push({ name, why: 'too-many' }); continue; }
    if (total + st.size > MAX_MATERIALS_TOTAL) { refused.push({ name, why: 'too-big' }); continue; }
    seen.add(path);
    count++;
    total += st.size;
    items.push({ path, name, size: st.size });
  }
  return { items, refused };
}

/** File names the copies get: the original names, with "name (2).ext" when two are called the same. */
export function materialNames(paths: string[]): string[] {
  const used = new Set<string>();
  return paths.map((p) => {
    const name = basename(p);
    const ext = extname(name);
    const stem = name.slice(0, name.length - ext.length);
    let candidate = name;
    for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = `${stem} (${n})${ext}`;
    used.add(candidate.toLowerCase());
    return candidate;
  });
}

/**
 * The PNG copies pictures Claude can't look at get (road-to-1.3.md C2): "<stem>.png" beside the copy, numbered like
 * materialNames when that name is taken. Pairs of [copy, its PNG].
 */
export function pngCopies(names: string[]): [string, string][] {
  const used = new Set(names.map((n) => n.toLowerCase()));
  return names.filter(needsPng).map((name) => {
    const stem = name.slice(0, name.length - extname(name).length);
    let candidate = `${stem}.png`;
    for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = `${stem} (${n}).png`;
    used.add(candidate.toLowerCase());
    return [name, candidate];
  });
}

/** A copy the staff can read (plan-2.1.md K470): a text in an older encoding, as a wallet's list of payments is, goes in as UTF-8. */
const take = (from: string, to: string) => { copyFileSync(from, to); inUtf8(to); };

/** Turns one picture into a PNG at `to` (print.ts pictureToPng in the app). */
export type ToPng = (from: string, to: string) => Promise<void>;

/**
 * Copy what was handed over into the commission folder; the originals are never touched. A picture Claude can't look at
 * also gets a PNG copy beside it, and `stand` puts a photo that lies on its side upright (plan-2.1.md K473). Returns the copies' names.
 */
export async function copyMaterials(workDir: string, paths: string[], toPng?: ToPng, stand?: (copy: string) => void): Promise<string[]> {
  if (!paths.length) return [];
  const dir = join(workDir, materialsDir());
  mkdirSync(dir, { recursive: true });
  const names = materialNames(paths);
  paths.forEach((p, i) => { take(p, join(dir, names[i])); stand?.(join(dir, names[i])); });
  if (!toPng) return names;
  for (const [from, to] of pngCopies(names)) {
    // A picture Chromium can't decode after all gets no copy; the prompt has the staff say so.
    try {
      await toPng(join(dir, from), join(dir, to));
    } catch {
      continue;
    }
  }
  return names;
}

/**
 * More handed over with a round of changes (plan-2.1.md K197): copied beside the first ones, under names not used yet.
 * Returns where they are, from the work's folder; a picture Claude can't look at is given by its PNG copy.
 */
export async function addMaterials(workDir: string, paths: string[], toPng: ToPng, stand?: (copy: string) => void): Promise<string[]> {
  const dir = join(workDir, materialsDir());
  mkdirSync(dir, { recursive: true });
  const free = (name: string) => {
    const ext = extname(name);
    const stem = name.slice(0, name.length - ext.length);
    let candidate = name;
    for (let n = 2; existsSync(join(dir, candidate)); n++) candidate = `${stem} (${n})${ext}`;
    return candidate;
  };
  const out: string[] = [];
  for (const p of paths) {
    let name = free(basename(p));
    take(p, join(dir, name));
    stand?.(join(dir, name));
    if (needsPng(name)) {
      const png = free(`${name.slice(0, name.length - extname(name).length)}.png`);
      // One Chromium can't decode either goes by its own name; the staff say so.
      if (await toPng(join(dir, name), join(dir, png)).then(() => true, () => false)) name = png;
    }
    out.push(`${materialsDir()}/${name}`);
  }
  return out;
}

/** The most said about one of them. */
const NOTE_CHARS = 200;

/** What the prompt says about the materials. */
export function materialsSteps(paths: string[] | undefined, notes?: string[]): string[] {
  if (!paths?.length) return [];
  const all = materialNames(paths);
  const names = all.map((n) => `"${n}"`).join(', ');
  const copies = pngCopies(all).map(([from, to]) => `"${from}" is in "${to}"`).join(', ');
  const said = all.flatMap((n, i) => (typeof notes?.[i] === 'string' && notes[i].trim() ? [`- "${n}": ${[...notes[i].replace(/\s+/g, ' ').trim()].slice(0, NOTE_CHARS).join('')}`] : []));
  return [
    `The user handed over some material for this. Copies are in the folder "${materialsDir()}": ${names}.`,
    'Look at them before you start (images too) and use them for what the user asked.',
    // What each one is, in the user's words (plan-2.1.md K192).
    ...(said.length ? ['What the user says about them:', ...said] : []),
    ...(copies ? [`Some pictures are in a format you can't look at, so each has a PNG copy beside it; look at that instead: ${copies}. If one of those copies is missing, that picture could not be opened: say so in your reply.`] : []),
    `Do not change, move or delete anything in "${materialsDir()}"; put what you make next to that folder, not inside it.`,
  ];
}
