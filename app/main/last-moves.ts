import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { localDay } from '../shared/localday';
import type { MovedLast } from '../shared/types';

/**
 * What was last done to the user's own files, on disk, so that it can still be put back after the shop has been closed (plan-2.1.md K451).
 * Written before the first file is moved: a computer that goes off half way leaves a list of where everything was.
 */
export type Moves = { day: string; pairs: { from: string; to: string }[]; /** Folders made for it. */ made: string[] };
export class LastMoves {
  private now: Moves | null = null;
  /** `file`: '' keeps it in memory only. */
  constructor(private file = '') {
    if (!file) return;
    try {
      const m = JSON.parse(readFileSync(file, 'utf8')) as Partial<Moves>;
      const pairs = (Array.isArray(m.pairs) ? m.pairs : []).filter((p) => typeof p?.from === 'string' && typeof p.to === 'string');
      if (pairs.length && typeof m.day === 'string') this.now = { day: m.day, pairs, made: (Array.isArray(m.made) ? m.made : []).filter((d) => typeof d === 'string') };
    } catch { /* none, or not readable: there is nothing to put back */ }
  }
  get(): Moves | null { return this.now; }
  keep(pairs: Moves['pairs'], made: string[] = []) {
    this.now = pairs.length ? { day: this.now?.day ?? localDay(new Date()), pairs, made } : null;
    if (!this.file) return;
    if (this.now) writeFileSync(this.file, JSON.stringify(this.now)); else rmSync(this.file, { force: true });
  }
  start(pairs: Moves['pairs'], made: string[] = []) { this.now = null; this.keep(pairs, made); }
  said(): MovedLast | null { return this.now && { day: this.now.day, n: this.now.pairs.length, folder: basename(dirname(this.now.pairs[0].from)) }; }
}
