import { existsSync, renameSync, statSync } from 'node:fs';
import { basename, dirname, extname, join } from 'node:path';
import { NAMES_MOST, type NamedFile } from '../shared/newnames';
import { localDay } from '../shared/localday';
import { LastMoves } from './last-moves';

/**
 * Files given new names in their own folders (plan-2.1.md K300). One whose new name another of them has goes by way of a name nobody
 * uses, so that two may change places; if one cannot be moved, those before it get their old names back.
 */
export class RenameFiles {
  private files: string[] = [];
  private last: LastMoves;
  constructor(file = '') { this.last = new LastMoves(file); }

  pick(paths: readonly string[]): NamedFile[] {
    this.files = paths.slice(0, NAMES_MOST);
    return this.files.map((f) => ({ name: basename(f), day: localDay(statSync(f).mtime) }));
  }
  private move(pairs: readonly { from: string; to: string }[]): 'done' | 'taken' | 'trouble' {
    const leaving = new Set(pairs.map((p) => p.from.toLowerCase()));
    if (new Set(pairs.map((p) => p.to.toLowerCase())).size < pairs.length || pairs.some((p) => !leaving.has(p.to.toLowerCase()) && existsSync(p.to))) return 'taken';
    // Only those that stand in each other's way take two steps, so that a computer going off half way leaves few without a name.
    const by = pairs.flatMap((p, i) => (leaving.has(p.to.toLowerCase()) ? [{ ...p, mid: join(dirname(p.from), `~lamplight-${process.pid}-${i}${extname(p.from)}`) }] : []));
    const steps = [...by.map((p) => [p.from, p.mid] as const), ...pairs.filter((p) => !leaving.has(p.to.toLowerCase())).map((p) => [p.from, p.to] as const), ...by.map((p) => [p.mid, p.to] as const)];
    let done = 0;
    try { for (const [a, b] of steps) { renameSync(a, b); done++; } return 'done'; } catch {
      for (const [a, b] of steps.slice(0, done).reverse()) try { renameSync(b, a); } catch { /* It stays under the name it has. */ }
      return 'trouble';
    }
  }
  rename(names: readonly string[]): 'done' | 'taken' | 'trouble' {
    // Only a name: never a way into another folder, and never another kind of file.
    if (names.length !== this.files.length || names.some((n, i) => basename(n) !== n || /[\\/:*?"<>|]/.test(n) || extname(n) !== extname(this.files[i]))) return 'trouble';
    const pairs = this.files.map((from, i) => ({ from, to: join(dirname(from), names[i]) })).filter((p) => p.from !== p.to);
    if (!pairs.length) return 'done';
    const before = this.last.get();
    this.last.start(pairs);
    const r = this.move(pairs);
    if (r !== 'done') this.last.start(before?.pairs ?? []);
    else { this.files = this.files.map((f, i) => join(dirname(f), names[i])); }
    return r;
  }
  back(): 'done' | 'taken' | 'trouble' {
    // One that has gone since, or never went, is left as it is.
    const r = this.move((this.last.get()?.pairs ?? []).filter((p) => existsSync(p.to)).map(({ from, to }) => ({ from: to, to: from })));
    if (r === 'done') { this.last.keep([]); this.files = []; }
    return r;
  }
  said() { return this.last.said(); }
  forget() { this.last.keep([]); }
}
