import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, relative } from 'node:path';
import { folderName } from './commission';

/**
 * A second copy of every finished work (plan-2.1.md K112), in a folder of the user's own choosing: one that syncs, say.
 * Which folder is kept in a file of its own and stays behind when the shop moves to another computer. Nothing there is
 * ever written over: a change to a work is a new copy beside the old one.
 */
export class ExtraCopies {
  private data: { dir: string; on: boolean; failed?: true } = { dir: '', on: false };
  constructor(private file: string) {
    if (!existsSync(file)) return;
    try {
      const d = JSON.parse(readFileSync(file, 'utf8')) as Partial<typeof this.data>;
      this.data = { dir: typeof d.dir === 'string' ? d.dir : '', on: d.on === true, ...(d.failed === true ? { failed: true as const } : {}) };
    } catch { /* not readable: as if none was chosen */ }
  }
  get() { return { ...this.data }; }
  set(patch: Partial<{ dir: string; on: boolean }>) {
    const { failed: _, ...rest } = this.data;
    this.data = { ...rest, ...patch };
    this.save();
    return this.get();
  }
  /** The files of a work, from its folder `from`: one goes in under the work's name, more go in a folder of that name. */
  keep(title: string, from: string, files: readonly string[]): string | null {
    const { dir, on } = this.data;
    if (!on || !dir || !files.length) return null;
    const one = files.length === 1;
    const ext = one ? extname(files[0]) : '';
    const name = folderName(title);
    let to = join(dir, name + ext);
    for (let i = 2; existsSync(to); i++) to = join(dir, `${name} ${i}${ext}`);
    try {
      for (const f of files) {
        const at = one ? to : join(to, relative(from, f));
        mkdirSync(dirname(at), { recursive: true });
        copyFileSync(f, at);
      }
    } catch (err) {
      this.data = { ...this.data, failed: true };
      this.save();
      throw err;
    }
    if (this.data.failed) this.set({});
    return basename(to);
  }
  private save() { writeFileSync(this.file, JSON.stringify(this.data, null, 1)); }
}
