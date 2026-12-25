import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { open, readdir, stat } from 'node:fs/promises';
import { basename, join, relative } from 'node:path';
import { keepsOne, type SameFound, type SameGroup } from '../shared/folders';
import { localDay } from '../shared/localday';

const FILES_MOST = 50_000;
/** Folders that belong to a program rather than to a person. */
const NOT_THEIRS = /^(node_modules|\.|\$RECYCLE\.BIN$|System Volume Information$)/i;
type File = { path: string; size: number; changed: number };

/** Kept in the cloud only, with nothing of it on the disk: reading it would fetch it (plan-2.1.md K452). A very small one can have no blocks of its own either. */
const CLOUD_FROM = 4096;
async function filesUnder(root: string): Promise<{ files: File[]; cut: boolean; cloud: number }> {
  const files: File[] = [];
  let cloud = 0;
  const dirs = [root];
  while (dirs.length) {
    const dir = dirs.pop()!;
    // A folder that may not be looked into is passed over.
    for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
      if (NOT_THEIRS.test(e.name) || e.isSymbolicLink()) continue;
      const path = join(dir, e.name);
      if (e.isDirectory()) dirs.push(path);
      else if (e.isFile()) {
        const s = await stat(path).catch(() => null);
        if (s && s.size > CLOUD_FROM && s.blocks === 0) cloud++;
        else if (s?.size) files.push({ path, size: s.size, changed: s.mtimeMs });
        if (files.length >= FILES_MOST) return { files, cut: true, cloud };
      }
    }
  }
  return { files, cut: false, cloud };
}
/** The first of it, which tells most files of one size apart without reading them. */
async function head(path: string): Promise<string> {
  const f = await open(path, 'r');
  try { const b = Buffer.alloc(16_384); const { bytesRead } = await f.read(b, 0, b.length, 0); return createHash('sha256').update(b.subarray(0, bytesRead)).digest('hex'); } finally { await f.close(); }
}
const all = (path: string) => new Promise<string>((done, wrong) => { const h = createHash('sha256'); createReadStream(path).on('data', (d) => h.update(d)).on('end', () => done(h.digest('hex'))).on('error', wrong); });
async function apart(files: File[], mark: (path: string) => Promise<string>): Promise<File[][]> {
  const by = new Map<string, File[]>();
  // One that is locked or gone by now is like no other.
  for (const f of files) { const m = await mark(f.path).catch(() => null); if (m) by.set(m, [...(by.get(m) ?? []), f]); }
  return [...by.values()].filter((l) => l.length > 1);
}

/** The files a folder holds more than once (plan-2.1.md K341), byte for byte, and letting go of those picked out. */
export class SameFiles {
  private found: SameGroup[] = [];
  private seen = new Map<string, File>();

  async look(root: string): Promise<SameFound> {
    const { files, cut, cloud } = await filesUnder(root);
    const sizes = new Map<number, File[]>();
    for (const f of files) sizes.set(f.size, [...(sizes.get(f.size) ?? []), f]);
    const same: File[][] = [];
    for (const l of sizes.values()) if (l.length > 1) for (const m of await apart(l, head)) same.push(...(await apart(m, all)));
    this.seen = new Map(same.flat().map((f) => [f.path, f]));
    // What takes the most room first.
    this.found = same.sort((a, b) => b[0].size * (b.length - 1) - a[0].size * (a.length - 1))
      .map((l) => ({ size: l[0].size, files: l.map((f) => ({ path: f.path, name: basename(f.path), where: relative(root, join(f.path, '..')), day: localDay(new Date(f.changed)) })) }));
    return { root, looked: files.length, cut, cloud, groups: this.found };
  }
  /** Into the recycle bin, never the last one of a lot, and none that has changed since it was looked at. */
  async drop(paths: readonly string[], bin: (path: string) => Promise<void>): Promise<string[]> {
    const gone = new Set(paths.filter((p) => this.seen.has(p)));
    if (!keepsOne(this.found, gone)) return [];
    const went: string[] = [];
    const asSeen = async (p: string) => { const [was, now] = [this.seen.get(p)!, await stat(p).catch(() => null)]; return !!now && now.size === was.size && now.mtimeMs === was.changed; };
    // The one that is to stay has to be there still.
    const kept = new Set<string>();
    for (const g of this.found) for (const f of g.files) if (!gone.has(f.path) && await asSeen(f.path)) { g.files.forEach((x) => kept.add(x.path)); break; }
    for (const p of gone) {
      if (!kept.has(p) || !await asSeen(p)) continue;
      if (await bin(p).then(() => true, () => false)) { went.push(p); this.seen.delete(p); }
    }
    this.found = this.found.map((g) => ({ ...g, files: g.files.filter((f) => !went.includes(f.path)) })).filter((g) => g.files.length > 1);
    return went;
  }
}
