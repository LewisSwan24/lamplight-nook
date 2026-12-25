import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { CommissionMemo, WorkFile } from '../shared/types';
import { materialsDir } from './materials';

/** As many as the list shows; a work with more is better looked at in its folder. */
const MOST = 60;
const DEPTH = 3;

/** The files in a finished work (plan-2.1.md K201), the main one first: not what was handed over, nor what was the user's own before. */
export function workFiles(memo: CommissionMemo): WorkFile[] {
  const own = new Set(memo.preexisting ?? []);
  const found: string[] = [];
  const walk = (dir: string, depth: number) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const at = join(dir, e.name);
      if (found.length >= MOST || own.has(at) || e.name.startsWith('.') || e.isSymbolicLink()) continue;
      if (e.isDirectory()) { if (depth < DEPTH && e.name !== 'node_modules' && !(depth === 0 && e.name === materialsDir())) walk(at, depth + 1); } else found.push(relative(memo.folder, at));
    }
  };
  // In a folder the user lent only what the commission changed or made is the work.
  if (memo.form?.inPlace) found.push(...(memo.touched ?? []).filter((rel) => existsSync(join(memo.folder, rel))).slice(0, MOST));
  else walk(memo.folder, 0);
  return found.sort((a, b) => Number(b === memo.main) - Number(a === memo.main) || a.localeCompare(b)).map((name) => ({ name: name.replaceAll('\\', '/'), size: statSync(join(memo.folder, name)).size }));
}
