import { readdirSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { materialsDir } from './materials';

/** What can be shown before it is done, the kind most worth seeing first. */
const ORDER = [['.html', '.htm'], ['.docx', '.xlsx', '.pptx'], ['.png', '.jpg', '.jpeg', '.webp'], ['.md', '.txt', '.csv']];
const DEPTH = 2;

/** The latest file made or changed since a round began (plan-2.1.md K251), or null while there is only talk so far. */
export function halfDone(dir: string, since: number): string | null {
  const found: { path: string; at: number; rank: number }[] = [];
  const walk = (at: string, depth: number) => {
    for (const e of readdirSync(at, { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name.startsWith('~$') || e.name === 'node_modules' || e.isSymbolicLink() || (depth === 0 && e.name === materialsDir())) continue;
      const path = join(at, e.name);
      if (e.isDirectory()) { if (depth < DEPTH) walk(path, depth + 1); continue; }
      const rank = ORDER.findIndex((o) => o.includes(extname(e.name).toLowerCase()));
      const { mtimeMs, size } = statSync(path);
      if (rank >= 0 && size && mtimeMs >= since) found.push({ path, at: mtimeMs, rank });
    }
  };
  walk(dir, 0);
  return found.sort((a, b) => a.rank - b.rank || b.at - a.at)[0]?.path ?? null;
}
