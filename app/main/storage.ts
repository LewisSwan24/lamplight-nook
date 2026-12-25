import { existsSync, lstatSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Room } from '../shared/types';

/**
 * How much room the shop takes on this computer (plan-2.1.md K26): the works, the versions kept of them, and what piles up
 * by itself. Only what the shop can do without is ever cleared, and only when the user says so: recordings of rounds,
 * preview pages, logs, and all but the latest two backups.
 */
const KEEP_BACKUPS = 2;
const PARTS = { versions: ['versions'], pictures: ['album', 'framed'], recordings: ['recordings'], previews: ['previews'], logs: ['logs'], backups: ['backup'] } as const;
export const CLEARED = ['recordings', 'previews', 'logs', 'backups'] as const;
export type Cleared = (typeof CLEARED)[number];

async function sizeOf(path: string): Promise<number> {
  let sum = 0;
  let seen = 0;
  const todo = [path];
  while (todo.length) {
    const at = todo.pop()!;
    try {
      const st = lstatSync(at);
      if (st.isFile()) sum += st.size;
      else if (st.isDirectory()) todo.push(...readdirSync(at).map((n) => join(at, n)));
    } catch { /* gone meanwhile, or not to be read: it counts for nothing */ }
    if (++seen % 500 === 0) await new Promise((r) => setImmediate(r));
  }
  return sum;
}
/** The backups by age, the latest first. */
const backupsIn = (dir: string) => {
  const at = join(dir, 'backup');
  return existsSync(at) ? readdirSync(at).map((n) => join(at, n)).sort((a, b) => lstatSync(b).mtimeMs - lstatSync(a).mtimeMs) : [];
};

export async function roomTaken(dir: string, workFolders: string[]): Promise<Room> {
  const sum = async (paths: string[]) => (await Promise.all(paths.map(sizeOf))).reduce((a, b) => a + b, 0);
  const parts = Object.fromEntries(await Promise.all(Object.entries(PARTS).map(async ([k, names]) => [k, await sum(names.map((n) => join(dir, n)))])));
  return { ...(parts as Omit<Room, 'works' | 'oldBackups'>), works: await sum(workFolders), oldBackups: await sum(backupsIn(dir).slice(KEEP_BACKUPS)) };
}

/** Clear one of them. What is in use at the moment stays for the next time. */
export function clearRoom(dir: string, what: Cleared) {
  const gone = what === 'backups' ? backupsIn(dir).slice(KEEP_BACKUPS) : existsSync(join(dir, PARTS[what][0])) ? readdirSync(join(dir, PARTS[what][0])).map((n) => join(dir, PARTS[what][0], n)) : [];
  for (const path of gone) try { rmSync(path, { recursive: true, force: true }); } catch { /* held open */ }
}
