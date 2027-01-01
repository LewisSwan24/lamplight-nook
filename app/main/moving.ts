import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { localDay } from '../shared/localday';
import type { Memory, MovingFile } from '../shared/types';
import { DATA_VERSION } from './migrate';
import { readZip, type ZipEntries } from './office/unzip';
import { isInside, reallyInside } from './paths';
import { entriesIn } from './versions';
import { zipTo } from './zip';

/**
 * The whole shop as one file (plan-2.1.md K16): to keep a copy, or to go on with it on another computer. In it are the
 * settings, the notebook, the ledger, the schedules, the postcards, the album and the pictures on the wall; if asked,
 * the works in the shop's own folder and their kept versions too. Never in it: any key, connection or paired phone, a
 * round left unfinished, and folders the user lent.
 */
const FILES = ['settings.json', 'memory.json', 'spend.json', 'schedules.json', 'postcards.json', 'answers.json', 'actions.jsonl', 'data-version.json'];
const PICTURES = ['album', 'framed'];
const VERSIONS = 'versions';
/** What else is put aside when a shop moves in: what only the one before it can use. */
const ASIDE = ['memory.last-good.json', 'desk.json', 'pending', 'pending.json'];
const MANIFEST = 'lamplight-nook.json';
/** The zip has no zip64 and is read in one piece, so this is as big as it gets. */
export const MOVING_MAX = 1_500_000_000;
const MOVING_ENTRIES = 60_000;

type Manifest = { app: 'lamplight-nook'; data: number; day: string; name: string; works: number; root: string; files: boolean };
type Place = { dir: string; workRoot: string };

/** The files under `dir`, all the way down, by path with "/"; none when it is not there. */
const filesIn = (dir: string) => (existsSync(dir) ? entriesIn(dir).filter((p) => !p.endsWith('/')) : []);
const top = (path: string) => path.split('/')[0];

/** The works' own folders inside the shop's folder: not the ones lent, and nothing else the user keeps there. */
function workFolders(memory: Memory, workRoot: string): string[] {
  const lent = new Set((memory.projects ?? []).filter((p) => p.lent).map((p) => p.folder));
  const own = memory.commissions.map((c) => c.folder).filter((f) => f && !lent.has(f) && f !== workRoot && isInside(workRoot, f) && existsSync(f) && reallyInside(workRoot, f));
  return [...new Set(own.map((f) => f.slice(workRoot.length).split(/[\\/]/).filter(Boolean)[0]))];
}

/** What would go in: each file's name in the zip and where it is. */
function packing({ dir, workRoot }: Place, works: boolean): { name: string; from: string }[] {
  const list = FILES.filter((f) => existsSync(join(dir, f))).map((f) => ({ name: `shop/${f}`, from: join(dir, f) }));
  for (const d of [...PICTURES, ...(works ? [VERSIONS] : [])]) list.push(...filesIn(join(dir, d)).map((f) => ({ name: `shop/${d}/${f}`, from: join(dir, d, f) })));
  if (works) {
    const memory = JSON.parse(readFileSync(join(dir, 'memory.json'), 'utf8')) as Memory;
    for (const folder of workFolders(memory, workRoot)) list.push(...filesIn(join(workRoot, folder)).map((f) => ({ name: `works/${folder}/${f}`, from: join(workRoot, folder, f) })));
  }
  return list;
}

/** How big the file would be at most, with the works and without. */
export function movingSize(place: Place): { shop: number; works: number; tooBig: boolean } {
  const size = (list: { from: string }[]) => list.reduce((sum, f) => sum + lstatSync(f.from).size, 0);
  const all = existsSync(join(place.dir, 'memory.json')) ? packing(place, true) : packing(place, false);
  const shop = size(packing(place, false));
  const total = size(all);
  return { shop, works: total - shop, tooBig: total > MOVING_MAX || all.length > MOVING_ENTRIES };
}

/** Pack the shop into `to`. A file that vanishes or is locked meanwhile fails the whole thing: half a shop is no copy. */
export async function packShop(place: Place, to: string, works: boolean, now: Date): Promise<void> {
  const read = (f: string) => JSON.parse(readFileSync(join(place.dir, f), 'utf8'));
  const memory: Memory | null = existsSync(join(place.dir, 'memory.json')) ? read('memory.json') : null;
  const manifest: Manifest = {
    app: 'lamplight-nook', data: DATA_VERSION, day: localDay(now), name: existsSync(join(place.dir, 'settings.json')) ? String(read('settings.json').name ?? '') : '',
    works: memory?.commissions.filter((c) => c.result === 'done').length ?? 0, root: place.workRoot, files: works,
  };
  const half = `${to}.part`;
  try {
    await zipTo(half, [{ name: MANIFEST, read: () => Buffer.from(JSON.stringify(manifest, null, 1)) },
      ...packing(place, works && memory !== null).map(({ name, from }) => ({ name, read: () => readFileSync(from) }))], now);
    renameSync(half, to);
  } catch (err) {
    rmSync(half, { force: true });
    throw err;
  }
}

/** A name in the zip that may be written: a known file of the shop's, or one in a known folder; nothing that climbs out. */
function mayWrite(name: string): boolean {
  const parts = name.split('/');
  if (parts.some((p) => !p || p === '.' || p === '..' || /[\\:*?"<>|\p{Cc}]/u.test(p) || /[. ]$/.test(p))) return false;
  if (parts[0] === 'works') return parts.length > 2;
  return parts[0] === 'shop' && (parts.length === 2 ? FILES.includes(parts[1]) : [...PICTURES, VERSIONS].includes(parts[1]));
}

type Opened = { manifest: Manifest; entries: ZipEntries };

/** Look into a file the user picked: whose shop it is and from when, or why it can't move in. */
export async function openMoving(path: string): Promise<{ ok: true; opened: Opened; file: MovingFile } | { ok: false; why: 'notShop' | 'newer' }> {
  try {
    if (statSync(path).size > MOVING_MAX * 1.1) return { ok: false, why: 'notShop' };
    const entries = readZip(await readFile(path), { entries: MOVING_ENTRIES + 10, bytes: MOVING_MAX * 1.1 });
    const manifest = JSON.parse(entries.get(MANIFEST)!().toString('utf8')) as Manifest;
    if (manifest.app !== 'lamplight-nook' || typeof manifest.root !== 'string' || !entries.has('shop/memory.json')) return { ok: false, why: 'notShop' };
    if (!(manifest.data <= DATA_VERSION)) return { ok: false, why: 'newer' };
    return { ok: true, opened: { manifest, entries }, file: { file: basename(path), day: String(manifest.day), name: String(manifest.name), works: Number(manifest.works) || 0, files: manifest.files === true } };
  } catch {
    return { ok: false, why: 'notShop' };
  }
}

/** Every text in `value` that is a path under `from`, put under `to` instead; `folders` renames the first folder on the way. */
function rebase(value: unknown, from: string, to: string, folders: Map<string, string>): unknown {
  if (typeof value === 'string') {
    if (value !== from && !(value.startsWith(from) && /[\\/]/.test(value[from.length]))) return value;
    const [first, ...rest] = value.slice(from.length).split(/[\\/]/).filter(Boolean);
    if (first === undefined) return to;
    // The ledger's keys are a folder, "|" and a session.
    const [folder, ...session] = first.split('|');
    return join(to, [folders.get(folder) ?? folder, ...session].join('|'), ...rest);
  }
  if (Array.isArray(value)) return value.map((v) => rebase(v, from, to, folders));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rebase(v, from, to, folders)]));
  return value;
}

/** What stays as this computer has it: its folder, its network and start-up, and who the work goes to (the key for that is here). */
const HERE = ['workRoot', 'lan', 'lanPort', 'openAtLogin', 'closeToTray', 'connectionsPaused', 'updates', 'provider'] as const;

/**
 * The shop in the file moves in. It is laid out in full beside the data first; only then is the shop that was here put
 * aside whole, in backup/, and the new one put in its place. Its schedules come paused, so that two computers don't both
 * do them. Works go into this computer's folder: where the same one is there already, only its missing files are added,
 * and on another computer a name that is taken gets a number. The app must start afresh afterwards.
 */
export async function unpackShop(opened: Opened, place: Place, now: Date): Promise<string> {
  // The folders of works this makes, to go again if it comes to nothing.
  const made = new Set<string>();
  try {
    return await layOut(opened, place, now, made);
  } catch (err) {
    for (const folder of made) rmSync(join(place.workRoot, folder), { recursive: true, force: true });
    rmSync(join(place.dir, 'moving-in'), { recursive: true, force: true });
    throw err;
  }
}
async function layOut({ manifest, entries }: Opened, { dir, workRoot }: Place, now: Date, made: Set<string>): Promise<string> {
  const staging = join(dir, 'moving-in');
  rmSync(staging, { recursive: true, force: true });
  const names = [...entries.keys()].filter(mayWrite);
  const same = manifest.root === workRoot;
  const folders = new Map<string, string>();
  for (const folder of new Set(names.filter((n) => n.startsWith('works/')).map((n) => top(n.slice(6))))) {
    let to = folder;
    for (let n = 2; !same && (existsSync(join(workRoot, to)) || [...folders.values()].includes(to)); n++) to = `${folder} (${n})`;
    folders.set(folder, to);
    if (!existsSync(join(workRoot, to))) made.add(to);
  }
  let since = 0;
  for (const name of names) {
    const [, first, ...rest] = name.split('/');
    const to = name.startsWith('shop/') ? join(staging, name.slice(5)) : join(workRoot, folders.get(first)!, ...rest);
    if (name.startsWith('works/') && existsSync(to)) continue;
    const data = entries.get(name)!();
    mkdirSync(dirname(to), { recursive: true });
    if (name.startsWith('works/') && !reallyInside(workRoot, to)) continue;
    writeFileSync(to, data);
    // The window stays alive through a big one.
    since += data.length;
    if (since > 8_000_000) { since = 0; await new Promise((r) => setImmediate(r)); }
  }
  const revise = (file: string, change: (v: unknown) => unknown) => {
    const at = join(staging, file);
    if (existsSync(at)) writeFileSync(at, JSON.stringify(change(JSON.parse(readFileSync(at, 'utf8'))), null, 2));
  };
  for (const file of ['memory.json', 'spend.json', 'schedules.json']) revise(file, (v) => rebase(v, manifest.root, workRoot, folders));
  // Nothing in a file from elsewhere says which file of this computer, or of another, is opened here.
  revise('memory.json', (v) => { const m = v as { desk?: { manuscripts?: unknown } }; return Array.isArray(m?.desk?.manuscripts) ? { ...m, desk: { ...m.desk, manuscripts: m.desk.manuscripts.map((x) => ({ ...x, file: '' })) } } : v; });
  const here = existsSync(join(dir, 'settings.json')) ? JSON.parse(readFileSync(join(dir, 'settings.json'), 'utf8')) : {};
  revise('settings.json', (v) => ({ ...(v as object), ...Object.fromEntries(HERE.map((k) => [k, here[k]])), workRoot, onboarded: true, schedulesPaused: true }));

  let aside = join(dir, 'backup', `${localDay(now)}-before-moving`);
  for (let n = 2; existsSync(aside); n++) aside = join(dir, 'backup', `${localDay(now)}-before-moving-${n}`);
  mkdirSync(aside, { recursive: true });
  // The versions here stay where they are when the file brought none: they are this computer's works'.
  const replaced = [...FILES, ...PICTURES, ...ASIDE, ...(existsSync(join(staging, VERSIONS)) ? [VERSIONS] : [])];
  // Only moved, never copied, so a full disk is no trouble; and if one will not move, all of it goes back (plan-2.1.md K459).
  const [away, inPlace]: [string[], string[]] = [[], []];
  try {
    for (const f of replaced) if (existsSync(join(dir, f))) { renameSync(join(dir, f), join(aside, f)); away.push(f); }
    for (const f of [...FILES, ...PICTURES, VERSIONS]) if (existsSync(join(staging, f))) { renameSync(join(staging, f), join(dir, f)); inPlace.push(f); }
  } catch (err) {
    for (const f of inPlace) renameSync(join(dir, f), join(staging, f));
    for (const f of away) renameSync(join(aside, f), join(dir, f));
    rmSync(aside, { recursive: true, force: true });
    throw err;
  }
  // The shop is in: what is left of the staging goes now or the next time, and is no reason to call it off.
  try { rmSync(staging, { recursive: true, force: true }); } catch { /* the next time */ }
  return aside;
}
