import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

/**
 * Copies of the shop made by itself (plan-2.1.md K64): where to, how often, and which ones it has made. Kept in a file of
 * its own beside the save, and not taken along when the shop moves: another computer has other folders. Only a file this
 * list says the shop made is ever cleared, and only once there are more than are kept.
 */
export const BACKUP_DAYS = [0, 1, 7] as const;
export const BACKUPS_KEPT = 5;
export type Backups = { dir: string; every: (typeof BACKUP_DAYS)[number]; last: string; made: string[]; /** Why the last try came to nothing. */ failed?: boolean };
const NONE: Backups = { dir: '', every: 0, last: '', made: [] };
const DAY_MS = 86_400_000;

export class BackupStore {
  private data: Backups;
  constructor(private file: string) {
    this.data = { ...NONE };
    if (!existsSync(file)) return;
    try {
      const d = JSON.parse(readFileSync(file, 'utf8')) as Partial<Backups>;
      this.data = {
        dir: typeof d.dir === 'string' ? d.dir : '', every: BACKUP_DAYS.find((n) => n === d.every) ?? 0, last: typeof d.last === 'string' ? d.last : '',
        // Names only, never a path: what is cleared is always in the folder chosen.
        made: (Array.isArray(d.made) ? d.made : []).filter((n): n is string => typeof n === 'string' && n === basename(n) && n.endsWith('.zip')),
        ...(d.failed === true ? { failed: true } : {}),
      };
    } catch { /* not readable: as if none was set up */ }
  }
  get(): Backups {
    return { ...this.data, made: [...this.data.made] };
  }
  set(patch: Partial<Pick<Backups, 'dir' | 'every'>>) {
    // Another folder: what was made in the old one stays there, and is the user's from now on.
    this.data = { ...this.data, ...patch, ...(patch.dir !== undefined && patch.dir !== this.data.dir ? { made: [], last: '' } : {}) };
    this.save();
    return this.get();
  }
  due(today: string): boolean {
    const { dir, every, last } = this.data;
    return !!dir && every > 0 && (!last || Date.parse(today) - Date.parse(last) >= every * DAY_MS);
  }
  /** Make one with `pack`, beside a file of that name that is the user's own and not over it (plan-2.1.md K459), then clear the oldest of its own past the number kept. */
  async make(wanted: string, today: string, pack: (to: string) => Promise<void>): Promise<boolean> {
    const { dir } = this.data;
    if (!dir) return false;
    let name = wanted;
    for (let n = 2; !this.data.made.includes(name) && existsSync(join(dir, name)); n++) name = wanted.replace(/\.zip$/, ` (${n}).zip`);
    try {
      mkdirSync(dir, { recursive: true });
      await pack(join(dir, name));
    } catch (err) {
      this.data = { ...this.data, failed: true };
      this.save();
      throw err;
    }
    const made = [...this.data.made.filter((n) => n !== name), name];
    for (const old of made.splice(0, Math.max(0, made.length - BACKUPS_KEPT))) rmSync(join(dir, old), { force: true });
    const { failed: _, ...rest } = this.data;
    this.data = { ...rest, last: today, made };
    this.save();
    return true;
  }
  private save() {
    writeFileSync(this.file, JSON.stringify(this.data, null, 1));
  }
}
