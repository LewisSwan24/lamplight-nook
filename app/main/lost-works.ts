import { existsSync } from 'node:fs';
import { access, readdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { CommissionMemo } from '../shared/types';

/** How far down from the folder the user points at, and how many folders at the most. */
const DEPTH = 5;
const FOLDERS = 20_000;

/** The works whose folder or main file is no longer where the shop knows it (plan-2.1.md K241). */
export async function lostWorks(works: readonly CommissionMemo[]): Promise<CommissionMemo[]> {
  const gone = await Promise.all(works.map((w) => (w.folder && w.main ? access(join(w.folder, w.main)).then(() => false, () => true) : false)));
  return works.filter((_w, i) => gone[i]);
}

/**
 * Where each lost work is now, under the folder pointed at: a folder of the same name with the work's main file in it. Two of the
 * same name are left for the user to say, as is anything found by the file's name alone.
 */
export async function findLost(lost: readonly CommissionMemo[], under: string): Promise<Map<string, string>> {
  const named = new Map<string, CommissionMemo[]>();
  for (const w of lost) named.set(basename(w.folder), [...(named.get(basename(w.folder)) ?? []), w]);
  const seen = new Map<string, string[]>();
  let left = FOLDERS;
  let level = [under];
  for (let depth = 0; level.length && depth <= DEPTH; depth++) {
    const next: string[] = [];
    for (const dir of level) {
      if (!left--) return only(seen);
      for (const w of named.get(basename(dir)) ?? []) if (existsSync(join(dir, w.main!))) seen.set(w.id, [...(seen.get(w.id) ?? []), dir]);
      for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) if (e.isDirectory() && !e.name.startsWith('.') && e.name !== 'node_modules') next.push(join(dir, e.name));
    }
    level = next;
  }
  return only(seen);
}
const only = (seen: Map<string, string[]>) => new Map([...seen].flatMap(([id, at]): [string, string][] => (at.length === 1 ? [[id, at[0]]] : [])));
